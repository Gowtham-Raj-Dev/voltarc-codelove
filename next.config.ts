import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") ?? "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: basePath || undefined,
  images: { unoptimized: true },
  allowedDevOrigins: ["192.168.*.*"],
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  ...(Number(process.env.NEXT_BUILD_CPUS) > 0 && { experimental: { cpus: Number(process.env.NEXT_BUILD_CPUS) } }),
};

export default nextConfig;
