import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // lets phones and other devices on the same Wi-Fi load the dev server
  allowedDevOrigins: ["192.168.100.204", "192.168.*.*", "10.*.*.*", "*.local"],
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
