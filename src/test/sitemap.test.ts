import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sitemap = readFileSync("public/sitemap.xml", "utf8");
const locations = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);

describe("public sitemap", () => {
  it("uses the requested canonical domain for every public page", () => {
    expect(locations).toContain("https://xiismo.org/");
    expect(locations).toContain("https://xiismo.org/artigo/ghadir-khumm");
    expect(locations).toContain("https://xiismo.org/ehgo");
    expect(locations.every((location) => new URL(location).origin === "https://xiismo.org")).toBe(true);
    expect(new Set(locations).size).toBe(locations.length);
  });

  it("omits modification dates without authoritative significant-content timestamps", () => {
    expect(sitemap).not.toMatch(/<lastmod\b/);
  });

  it("excludes administrative and sign-in pages", () => {
    expect(locations).not.toContain("https://xiismo.org/admin");
    expect(locations).not.toContain("https://xiismo.org/auth");
  });

  it("advertises the requested sitemap URL to crawlers", () => {
    expect(readFileSync("public/robots.txt", "utf8")).toContain("Sitemap: https://xiismo.org/sitemap.xml");
  });
});