import { defineConfig } from "vitepress";

// The landing page is plain HTML (site/public/index.html); VitePress builds the docs and the
// privacy policy around it. Links back to "/" use target _self so the browser loads that page.
const home = { text: "Home", link: "/", target: "_self" };

export default defineConfig({
  lang: "en",
  title: "Kizuna",
  description: "Docs for Kizuna, the free reader for light novels and manga on Android and Windows.",
  cleanUrls: true,
  lastUpdated: true,
  head: [
    ["link", { rel: "icon", href: "/icon.png" }],
    ["link", { rel: "stylesheet", href: "/font.css" }],
    ["meta", { name: "theme-color", content: "#b8322a" }],
  ],
  themeConfig: {
    logo: "/icon.png",
    logoLink: { link: "/", target: "_self" },
    nav: [
      home,
      { text: "Docs", link: "/docs/getting-started", activeMatch: "^/docs/" },
      { text: "Privacy", link: "/privacy" },
      {
        text: "Download",
        items: [
          { text: "Android", link: "https://github.com/ohimeee/Kizuna/releases/latest" },
          { text: "Windows", link: "https://github.com/ohimeee/Kizuna-Desktop/releases/latest" },
        ],
      },
    ],
    sidebar: {
      "/docs/": [
        {
          text: "Start",
          items: [
            { text: "Getting started", link: "/docs/getting-started" },
            { text: "Coming from Mihon", link: "/docs/guides/backups#coming-from-mihon" },
          ],
        },
        {
          text: "Guides",
          items: [
            { text: "Sources", link: "/docs/guides/sources" },
            { text: "Library and categories", link: "/docs/guides/library" },
            { text: "Reading novels", link: "/docs/guides/novel-reader" },
            { text: "Reading manga", link: "/docs/guides/manga-reader" },
            { text: "Downloads", link: "/docs/guides/downloads" },
            { text: "Updates", link: "/docs/guides/updates" },
            { text: "Sync", link: "/docs/guides/sync" },
            { text: "Backups", link: "/docs/guides/backups" },
            { text: "App lock and privacy", link: "/docs/guides/security" },
            { text: "Website checks", link: "/docs/guides/website-checks" },
          ],
        },
        {
          text: "Frequently asked questions",
          items: [
            { text: "General", link: "/docs/faq/general" },
            { text: "Troubleshooting", link: "/docs/faq/troubleshooting" },
          ],
        },
        {
          text: "More",
          items: [{ text: "Privacy policy", link: "/privacy" }],
        },
      ],
    },
    outline: { level: [2, 3], label: "On this page" },
    search: { provider: "local" },
    socialLinks: [{ icon: "github", link: "https://github.com/ohimeee/Kizuna" }],
    editLink: {
      pattern: "https://github.com/kizunaorg/kizunaorg.github.io/edit/main/site/:path",
      text: "Suggest a change to this page",
    },
    footer: {
      message: "Open source under the Apache 2.0 license. Kizuna hosts no content.",
      copyright: "Kizuna contributors",
    },
  },
});
