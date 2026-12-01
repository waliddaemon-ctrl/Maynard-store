// تطبيق إدارة المتجر (PWA مستقل عن المتجر): يبدأ من /admin ونطاقه /admin فقط
export default function manifest() {
  return {
    id: '/admin', name: "MAYNARD'S — لوحة التحكم", short_name: 'MS Admin', description: 'إدارة متجر MAYNARD\'S STORE',
    start_url: '/admin', scope: '/admin', display: 'standalone', dir: 'rtl', lang: 'ar',
    background_color: '#07070a', theme_color: '#07070a',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }
    ]
  };
}
