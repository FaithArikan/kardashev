import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
output: 'export',
poweredByHeader: false,
devIndicators: false,
typescript: {
ignoreBuildErrors: true
},
productionBrowserSourceMaps: false,
images: {
unoptimized: true
},
experimental: {
optimizePackageImports: ['lucide-react'],
cpus: 1,
workerThreads: false
}
}

export default nextConfig