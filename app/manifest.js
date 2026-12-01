// تطبيق ويب قابل للتثبيت على الهاتف (PWA خفيف)
export default function manifest() {
  return {
    name: "MAYNARD'S STORE", short_name: "MAYNARD'S", description: 'Exclusive Edition',
    start_url: '/', display: 'standalone', dir: 'rtl', lang: 'ar',
    background_color: '#07070a', theme_color: '#07070a',
    icons: [{ src: '/logo-512.webp', sizes: '192x192', type: 'image/webp' }]
  };
}
