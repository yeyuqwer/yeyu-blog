import type { NextConfig } from 'next'
import { parseServerEnv } from './config/env/parse-server-env'

parseServerEnv()

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
      },
    ],
  },
  reactStrictMode: false,
  reactCompiler: true,
  experimental: {
    optimizePackageImports: ['reicon-react'],
    turbopackRustReactCompiler: true,
  },
}

export default nextConfig
