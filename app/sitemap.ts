import type { MetadataRoute } from "next";

const paths = [
  "/",
  "/games",
  "/play/garden-harvest/index.html",
  "/games/bubble-realm",
  "/games/vegas-run",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((path) => ({ url: `https://playrealm.com${path}` }));
}
