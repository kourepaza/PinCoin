import type { NextConfig } from 'next';

// T-06: the browser calls /api on this origin and Next forwards it to NestJS, so
// cookies stay first-party. Rewrites are compiled into the build output, so set
// API_ORIGIN when running `next build` (and when starting `next dev`).
const API_ORIGIN = (process.env.API_ORIGIN ?? 'http://localhost:3000').replace(/\/+$/, '');

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      // Keep the /api prefix: NestJS serves everything under /api/v1 (health is excluded).
      { source: '/api/:path*', destination: `${API_ORIGIN}/api/:path*` },
    ];
  },
};

export default nextConfig;
