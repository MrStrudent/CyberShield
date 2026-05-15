import { logger } from "../lib/logger";

const VT_BASE = "https://www.virustotal.com/api/v3";
const API_KEY = process.env.VIRUSTOTAL_API_KEY ?? "";

function vtHeaders() {
  return {
    "x-apikey": API_KEY,
    "Content-Type": "application/x-www-form-urlencoded",
    Accept: "application/json",
  };
}

export type UrlAnalysis = {
  url: string;
  status: "safe" | "suspicious" | "dangerous" | "pending" | "error";
  riskLevel: "low" | "medium" | "high" | "unknown";
  totalEngines: number | null;
  maliciousCount: number | null;
  harmlessCount: number | null;
  suspiciousCount: number | null;
  detectedEngines: string[];
  analysisId: string | null;
  reputation: number | null;
  error: string | null;
};

export type IpAnalysis = {
  ip: string;
  country: string | null;
  countryCode: string | null;
  city: string | null;
  region: string | null;
  isp: string | null;
  org: string | null;
  asn: string | null;
  abuseScore: number | null;
  isAbusive: boolean | null;
  totalReports: number | null;
  lat: number | null;
  lon: number | null;
  error: string | null;
};

/**
 * Submit a URL for scanning and poll for results.
 */
export async function analyzeUrl(url: string): Promise<UrlAnalysis> {
  if (!API_KEY) {
    return mockUrlAnalysis(url);
  }

  try {
    // Step 1: submit URL
    const submitRes = await fetch(`${VT_BASE}/urls`, {
      method: "POST",
      headers: vtHeaders(),
      body: `url=${encodeURIComponent(url)}`,
    });

    if (!submitRes.ok) {
      const text = await submitRes.text();
      logger.warn({ url, status: submitRes.status, text }, "VT URL submit failed");
      return { ...emptyUrlAnalysis(url), error: `VirusTotal submit failed: ${submitRes.status}` };
    }

    const submitData = await submitRes.json() as { data: { id: string } };
    const analysisId = submitData.data?.id;
    if (!analysisId) {
      return { ...emptyUrlAnalysis(url), error: "No analysis ID returned from VirusTotal" };
    }

    // Step 2: poll for results (up to 3 times)
    for (let i = 0; i < 3; i++) {
      await sleep(2000);
      const analysisRes = await fetch(`${VT_BASE}/analyses/${analysisId}`, {
        headers: { "x-apikey": API_KEY, Accept: "application/json" },
      });

      if (!analysisRes.ok) continue;

      const data = await analysisRes.json() as {
        data: {
          attributes: {
            status: string;
            stats: { malicious: number; harmless: number; suspicious: number; undetected: number };
            results: Record<string, { category: string; engine_name: string; result: string | null }>;
          };
        };
      };

      const attrs = data.data?.attributes;
      if (!attrs || attrs.status === "queued") continue;

      const stats = attrs.stats ?? {};
      const malicious = stats.malicious ?? 0;
      const suspicious = stats.suspicious ?? 0;
      const harmless = stats.harmless ?? 0;
      const total = malicious + suspicious + harmless + (stats.undetected ?? 0);
      const detected = Object.values(attrs.results ?? {})
        .filter((r) => r.category === "malicious" || r.category === "suspicious")
        .map((r) => r.engine_name);

      let status: UrlAnalysis["status"] = "safe";
      let riskLevel: UrlAnalysis["riskLevel"] = "low";
      if (malicious > 5) { status = "dangerous"; riskLevel = "high"; }
      else if (malicious > 0 || suspicious > 3) { status = "suspicious"; riskLevel = "medium"; }

      return {
        url,
        status,
        riskLevel,
        totalEngines: total,
        maliciousCount: malicious,
        harmlessCount: harmless,
        suspiciousCount: suspicious,
        detectedEngines: detected,
        analysisId,
        reputation: null,
        error: null,
      };
    }

    return { ...emptyUrlAnalysis(url), status: "pending", analysisId, error: null };
  } catch (err) {
    logger.error({ err, url }, "URL analysis error");
    return { ...emptyUrlAnalysis(url), error: "Failed to analyze URL" };
  }
}

/**
 * Get IP reputation from VirusTotal.
 */
export async function lookupIpVt(ip: string): Promise<{ reputation: number | null; country: string | null; asn: string | null }> {
  if (!API_KEY) return { reputation: null, country: null, asn: null };
  try {
    const res = await fetch(`${VT_BASE}/ip_addresses/${encodeURIComponent(ip)}`, {
      headers: { "x-apikey": API_KEY, Accept: "application/json" },
    });
    if (!res.ok) return { reputation: null, country: null, asn: null };
    const data = await res.json() as { data: { attributes: { reputation?: number; country?: string; asn?: number } } };
    const attrs = data.data?.attributes ?? {};
    return {
      reputation: attrs.reputation ?? null,
      country: attrs.country ?? null,
      asn: attrs.asn ? `AS${attrs.asn}` : null,
    };
  } catch {
    return { reputation: null, country: null, asn: null };
  }
}

function emptyUrlAnalysis(url: string): UrlAnalysis {
  return {
    url,
    status: "error",
    riskLevel: "unknown",
    totalEngines: null,
    maliciousCount: null,
    harmlessCount: null,
    suspiciousCount: null,
    detectedEngines: [],
    analysisId: null,
    reputation: null,
    error: null,
  };
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Simulated response when no API key is set — for demo/dev purposes.
 */
function mockUrlAnalysis(url: string): UrlAnalysis {
  const rng = url.length % 3;
  if (rng === 0) {
    return {
      url, status: "safe", riskLevel: "low",
      totalEngines: 72, maliciousCount: 0, harmlessCount: 68, suspiciousCount: 1,
      detectedEngines: [], analysisId: "demo-id-safe", reputation: 5, error: null,
    };
  } else if (rng === 1) {
    return {
      url, status: "suspicious", riskLevel: "medium",
      totalEngines: 72, maliciousCount: 3, harmlessCount: 52, suspiciousCount: 5,
      detectedEngines: ["Avira", "BitDefender", "Kaspersky"],
      analysisId: "demo-id-suspicious", reputation: -12, error: null,
    };
  } else {
    return {
      url, status: "dangerous", riskLevel: "high",
      totalEngines: 72, maliciousCount: 18, harmlessCount: 30, suspiciousCount: 8,
      detectedEngines: ["Avira", "BitDefender", "Kaspersky", "ESET", "Sophos", "McAfee", "Trend Micro", "ClamAV"],
      analysisId: "demo-id-dangerous", reputation: -45, error: null,
    };
  }
}
