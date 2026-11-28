/** @type {import('next').NextConfig} */
const nextConfig = {
  // Redesign preview ("Medina · one world"): the new site is plain static HTML/CSS/JS in public/medina/.
  // Serve it at "/" so this branch's preview shows it; the existing React page stays in app/ untouched.
  async rewrites() {
    return {
      beforeFiles: [{ source: '/', destination: '/medina/index.html' }],
    }
  },
}

module.exports = nextConfig
