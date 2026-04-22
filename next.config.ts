import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/curlcraft",
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
};

export default nextConfig;
