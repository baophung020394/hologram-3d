import type { NextConfig } from "next";
import os from "os";
import path from "path";

function lanHosts(): string[] {
  const hosts: string[] = [];
  for (const nets of Object.values(os.networkInterfaces())) {
    for (const net of nets ?? []) {
      if (net.family === "IPv4" && !net.internal) hosts.push(net.address);
    }
  }
  return hosts;
}

const nextConfig: NextConfig = {
  allowedDevOrigins: lanHosts(),
  devIndicators: false,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  turbopack: {
    root: path.resolve(process.cwd()),
  },
};

export default nextConfig;
