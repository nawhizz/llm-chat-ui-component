/** @type {import('next').NextConfig} */
const nextConfig = {
  // 라이브러리 dist 경로를 Next.js 트랜스파일 대상에서 제외
  transpilePackages: ['@your-org/claude-chat'],
};

module.exports = nextConfig;
