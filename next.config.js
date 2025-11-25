/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverActions: true,
  },
  api: {
    bodyParser: {
      sizeLimit: '100mb',
    },
  },
  images: {
    domains: ['localhost'],
  },
}

module.exports = nextConfig

