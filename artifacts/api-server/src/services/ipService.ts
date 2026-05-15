import { logger } from "../lib/logger";
import { lookupIpVt } from "./virustotalService";

const IPINFO_TOKEN = process.env.IPINFO_TOKEN ?? "";
const ABUSEIPDB_KEY = process.env.ABUSEIPDB_API_KEY ?? "";

export type IpResult = {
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

export async function lookupIp(ip: string): Promise<IpResult> {
  if (!IPINFO_TOKEN && !ABUSEIPDB_KEY) {
    return mockIpResult(ip);
  }

  const result: IpResult = {
    ip,
    country: null,
    countryCode: null,
    city: null,
    region: null,
    isp: null,
    org: null,
    asn: null,
    abuseScore: null,
    isAbusive: null,
    totalReports: null,
    lat: null,
    lon: null,
    error: null,
  };

  // Fetch IPInfo geolocation
  if (IPINFO_TOKEN) {
    try {
      const res = await fetch(`https://ipinfo.io/${encodeURIComponent(ip)}?token=${IPINFO_TOKEN}`, {
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const data = await res.json() as {
          country?: string;
          city?: string;
          region?: string;
          org?: string;
          loc?: string;
        };
        result.countryCode = data.country ?? null;
        result.country = data.country ?? null;
        result.city = data.city ?? null;
        result.region = data.region ?? null;
        result.org = data.org ?? null;

        if (data.org) {
          const match = data.org.match(/^(AS\d+)\s+(.+)$/);
          if (match) {
            result.asn = match[1];
            result.isp = match[2];
          } else {
            result.isp = data.org;
          }
        }

        if (data.loc) {
          const [lat, lon] = data.loc.split(",").map(Number);
          result.lat = lat ?? null;
          result.lon = lon ?? null;
        }
      }
    } catch (err) {
      logger.warn({ err, ip }, "IPInfo lookup failed");
    }
  }

  // Fetch AbuseIPDB reputation
  if (ABUSEIPDB_KEY) {
    try {
      const res = await fetch(
        `https://api.abuseipdb.com/api/v2/check?ipAddress=${encodeURIComponent(ip)}&maxAgeInDays=90`,
        {
          headers: {
            Key: ABUSEIPDB_KEY,
            Accept: "application/json",
          },
        }
      );
      if (res.ok) {
        const data = await res.json() as {
          data: {
            abuseConfidenceScore: number;
            totalReports: number;
            countryCode?: string;
            isp?: string;
          };
        };
        result.abuseScore = data.data?.abuseConfidenceScore ?? null;
        result.totalReports = data.data?.totalReports ?? null;
        result.isAbusive = (result.abuseScore ?? 0) >= 50;
        if (!result.countryCode) result.countryCode = data.data?.countryCode ?? null;
        if (!result.isp) result.isp = data.data?.isp ?? null;
      }
    } catch (err) {
      logger.warn({ err, ip }, "AbuseIPDB lookup failed");
    }
  }

  // Enrich with VirusTotal if available
  const vtData = await lookupIpVt(ip);
  if (!result.country && vtData.country) result.country = vtData.country;
  if (!result.asn && vtData.asn) result.asn = vtData.asn;

  return result;
}

function mockIpResult(ip: string): IpResult {
  const rng = ip.split(".").reduce((a, b) => a + parseInt(b || "0"), 0) % 3;
  const locations = [
    { country: "United States", countryCode: "US", city: "San Francisco", region: "California", lat: 37.7749, lon: -122.4194 },
    { country: "Germany", countryCode: "DE", city: "Frankfurt", region: "Hessen", lat: 50.1109, lon: 8.6821 },
    { country: "China", countryCode: "CN", city: "Beijing", region: "Beijing", lat: 39.9042, lon: 116.4074 },
  ];
  const loc = locations[rng % locations.length];
  const abuse = rng === 2 ? 87 : rng === 1 ? 12 : 0;
  return {
    ip,
    ...loc,
    isp: rng === 0 ? "Cloudflare Inc." : rng === 1 ? "Deutsche Telekom AG" : "China Telecom",
    org: rng === 0 ? "AS13335 Cloudflare" : rng === 1 ? "AS3320 Deutsche Telekom" : "AS4134 Chinanet",
    asn: rng === 0 ? "AS13335" : rng === 1 ? "AS3320" : "AS4134",
    abuseScore: abuse,
    isAbusive: abuse >= 50,
    totalReports: rng === 2 ? 234 : rng === 1 ? 8 : 0,
    error: null,
  };
}
