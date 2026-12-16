import { describe, expect, it, vi } from "vitest";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";

vi.mock("@clerk/nextjs/server", () => ({ clerkMiddleware: (fn: unknown) => fn }));

const { config } = await import("../../proxy");

const runs = (url: string) =>
  unstable_doesMiddlewareMatch({ config, nextConfig: {}, url, headers: { host: new URL(url).host } });

// Every proxy run costs Active CPU on Vercel. In November 2026 running it on public pages
// used the whole free allowance and took every site on the account offline.
describe("proxy matcher", () => {
  it.each(["/", "/property/5", "/market", "/market/2026-08-08", "/city/detroit", "/dashboard", "/sitemap.xml", "/robots.txt", "/property/5/opengraph-image"])(
    "does not run on public page %s",
    (path) => expect(runs(`https://brickwise.pro${path}`)).toBe(false),
  );

  it.each(["/crm", "/crm/leads", "/crm/leads/1/edit", "/crm/access", "/growthos", "/growthos/x", "/api/announce", "/api/crm/access", "/api/email-test", "/api/outreach/send", "/sign-in", "/sign-up"])(
    "runs on %s, which needs the login check",
    (path) => expect(runs(`https://brickwise.pro${path}`)).toBe(true),
  );

  it.each(["/", "/leads", "/access", "/robots.txt", "/sitemap.xml", "/crm", "/api/announce"])(
    "runs on every page of the CRM subdomain: %s",
    (path) => expect(runs(`https://crm.brickwise.pro${path}`)).toBe(true),
  );

  it.each(["/", "/leads", "/crm"])("runs on the local CRM subdomain: %s", (path) =>
    expect(runs(`http://crm.localhost:3000${path}`)).toBe(true),
  );
});
