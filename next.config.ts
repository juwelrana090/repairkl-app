import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "www.figma.com" },
      { protocol: "https", hostname: "**.cloudinary.com" },
      { protocol: "https", hostname: "repairkl.com" },
      { protocol: "https", hostname: "**.repairkl.com" },
      { protocol: "http", hostname: "localhost" },
    ],
  },
  reactStrictMode: true,
  // Empty turbopack config to silence Next.js 16 warning
  turbopack: {},
  async redirects() {
    return [
      // Enforce the non-www canonical host with a 301 so search engines
      // never see www/non-www duplicates. Runs in the router, before the
      // static page cache — proxy.ts can't do this because Next 16 bakes
      // the proxy result into the build for prerendered pages. No-op in
      // dev and on preview hosts (Host header never matches there).
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.repairkl.com" }],
        destination: "https://repairkl.com/:path*",
        // 301 (not Next's default 308 for `permanent`) — the conventional
        // permanent redirect every SEO tool and the user's spec expect.
        statusCode: 301,
      },
    ];
  },
};

export default nextConfig;
