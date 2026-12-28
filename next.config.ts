import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The home page and the classic games page are static files in public/.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: "/index.html" },
        { source: "/games", destination: "/games.html" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
