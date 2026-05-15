import { logger } from "../lib/logger";

const HIBP_BASE = "https://haveibeenpwned.com/api/v3";
const API_KEY = process.env.HIBP_API_KEY ?? "";

export type BreachEntry = {
  name: string;
  domain: string;
  breachDate: string;
  description: string | null;
  dataClasses: string[];
  pwnCount: number | null;
};

export type BreachResult = {
  email: string;
  breached: boolean;
  breachCount: number | null;
  breaches: BreachEntry[];
  error: string | null;
};

export async function checkEmailBreaches(email: string): Promise<BreachResult> {
  if (!API_KEY) {
    return mockBreachResult(email);
  }

  try {
    const res = await fetch(
      `${HIBP_BASE}/breachedaccount/${encodeURIComponent(email)}?truncateResponse=false`,
      {
        headers: {
          "hibp-api-key": API_KEY,
          "User-Agent": "CyberShield-Dashboard",
          Accept: "application/json",
        },
      }
    );

    if (res.status === 404) {
      // No breaches found
      return { email, breached: false, breachCount: 0, breaches: [], error: null };
    }

    if (res.status === 401) {
      return { email, breached: false, breachCount: null, breaches: [], error: "Invalid HIBP API key" };
    }

    if (res.status === 429) {
      return { email, breached: false, breachCount: null, breaches: [], error: "Rate limit reached. Try again later." };
    }

    if (!res.ok) {
      return { email, breached: false, breachCount: null, breaches: [], error: `HIBP API error: ${res.status}` };
    }

    const data = await res.json() as Array<{
      Name: string;
      Domain: string;
      BreachDate: string;
      Description: string;
      DataClasses: string[];
      PwnCount: number;
    }>;

    const breaches: BreachEntry[] = data.map((b) => ({
      name: b.Name,
      domain: b.Domain,
      breachDate: b.BreachDate,
      description: b.Description ?? null,
      dataClasses: b.DataClasses ?? [],
      pwnCount: b.PwnCount ?? null,
    }));

    return { email, breached: true, breachCount: breaches.length, breaches, error: null };
  } catch (err) {
    logger.error({ err, email }, "Breach check error");
    return { email, breached: false, breachCount: null, breaches: [], error: "Failed to check breaches" };
  }
}

/**
 * Mock response when no HIBP key is configured.
 */
function mockBreachResult(email: string): BreachResult {
  const rng = email.length % 2;
  if (rng === 0) {
    return {
      email,
      breached: true,
      breachCount: 3,
      breaches: [
        {
          name: "Adobe",
          domain: "adobe.com",
          breachDate: "2013-10-04",
          description: "In October 2013, 153 million Adobe accounts were breached.",
          dataClasses: ["Email addresses", "Password hints", "Passwords", "Usernames"],
          pwnCount: 152445165,
        },
        {
          name: "LinkedIn",
          domain: "linkedin.com",
          breachDate: "2016-05-05",
          description: "In 2016, LinkedIn had 164 million email addresses and passwords exposed.",
          dataClasses: ["Email addresses", "Passwords"],
          pwnCount: 164611595,
        },
        {
          name: "Dropbox",
          domain: "dropbox.com",
          breachDate: "2012-07-01",
          description: "In mid-2012, Dropbox suffered a data breach which exposed the stored credentials.",
          dataClasses: ["Email addresses", "Passwords"],
          pwnCount: 68648009,
        },
      ],
      error: null,
    };
  } else {
    return { email, breached: false, breachCount: 0, breaches: [], error: null };
  }
}
