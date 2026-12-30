import type { MetadataRoute } from "next";

const paths = [
  "/",
  "/games",
  "/play/tai-chi-flow/index.html",
  "/play/garden-harvest/index.html",
  "/play/rhythm-pong/index.html",
  "/games/bubble-realm",
  "/games/vegas-run",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((path) => ({ url: `https://playrealm.com${path}` }));
}
