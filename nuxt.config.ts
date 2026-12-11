// การตั้งค่า Nuxt ของทั้งแอป ถ้าบั๊กเกิดแค่หน้าเดียวให้เริ่มตรวจไฟล์หน้านั้นก่อน
// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  app: {
    head: {
      link: [
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&display=swap',
        },
      ],
    },
  },
    app: {
    head: {
      link: [
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&display=swap',
        },
      ],
    },
  },
  css: [
    '@flaticon/flaticon-uicons/css/regular/rounded.css',
    '~/assets/css/brand.css',
    '~/assets/css/base.css',
  ],
  // ให้ Vite SSR ประมวลผล vue-router (5.4+) เพื่อแทนค่า __VUE_OPTIONS_API__ อัตโนมัติ
  vite: {
    ssr: {
      noExternal: ['vue-router'],
    },
  },
})
