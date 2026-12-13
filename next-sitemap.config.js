/** @type {import('next-sitemap').IConfig} */
const config = {
  siteUrl: process.env.SITE_URL,
  generateRobotsTxt: true,
  exclude: ['/admin/*', '/auth/*', '/api/*', '/server-sitemap.xml', '/zh/blog/*', '/en/blog/*'],
  robotsTxtOptions: {
    additionalSitemaps: [`${process.env.SITE_URL}/server-sitemap.xml`],
    policies: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/admin/*', '/auth/', '/auth/*'],
      },
    ],
  },
}

export default config
