// @ts-check
// `@type` JSDoc annotations allow editor autocompletion and type checking
// (when paired with `@ts-check`).
// There are various equivalent ways to declare your Docusaurus config.
// See: https://docusaurus.io/docs/api/docusaurus-config

import {themes as prismThemes} from 'prism-react-renderer';
import booksGlobalDataPlugin from './plugins/books-global-data-plugin.js';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const siteBaseUrl = '/codeslam_web/';

/**
 * 带 baseUrl 时，指向 `/` 的 NavLink 默认会把「当前路径是否以其为前缀」当作 active，
 * 导致 /codeslam_web/books/... 下「首页」也一直高亮。仅匹配站点根路径。
 */
function homeNavbarActiveRegex(baseUrl) {
  const path = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  if (path === '') return '^/?$';
  const escaped = path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return `^${escaped}/?$`;
}

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'CodeSLAM',
  tagline: '码上 SLAM · 工程文档与专栏',
  favicon: 'img/codeslam-logo.png',

  // Future flags, see https://docusaurus.io/docs/api/docusaurus-config#future
  future: {
    v4: true, // Improve compatibility with the upcoming Docusaurus v4
  },

  // Set the production url of your site here
  url: 'https://TomatoChewgum.github.io',
  baseUrl: siteBaseUrl,

  // GitHub pages deployment config.
  // If you aren't using GitHub pages, you don't need these.
  organizationName: 'TomatoChewgum',
  projectName: 'codeslam_web',

  onBrokenLinks: 'throw',

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'zh-Hans',
    locales: ['zh-Hans'],
  },

  plugins: [booksGlobalDataPlugin],

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          path: 'books',
          routeBasePath: 'books',
          sidebarPath: './sidebars.js',
          editUrl:
            'https://github.com/TomatoChewgum/codeslam_web/tree/master/site/',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      image: 'img/docusaurus-social-card.jpg',
      colorMode: {
        defaultMode: 'light',
        disableSwitch: true,
        respectPrefersColorScheme: false,
      },
      navbar: {
        title: 'CodeSLAM',
        logo: {
          alt: 'CodeSLAM',
          src: 'img/codeslam-logo.png',
        },
        items: [
          {
            to: '/',
            label: '首页',
            position: 'left',
            activeBaseRegex: homeNavbarActiveRegex(siteBaseUrl),
          },
          {
            type: 'docSidebar',
            sidebarId: 'booksSidebar',
            position: 'left',
            label: '文档',
          },
          {to: '/manage', label: '管理台', position: 'left'},
          {to: '/reports/implementation-report', label: '实施报告', position: 'left'},
          {
            href: 'https://github.com/TomatoChewgum/codeslam_web',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'light',
        links: [],
        copyright: `© ${new Date().getFullYear()} CodeSLAM / TomatoChewgum · GitHub Pages`,
      },
      // 代码块：https://docusaurus.io/zh-CN/docs/markdown-features/code-blocks
      prism: {
        /** 浅色模式正文也使用深色代码主题（本站关闭暗色切换时与 darkTheme 一致即可） */
        theme: prismThemes.vsDark,
        darkTheme: prismThemes.vsDark,
        /**
         * 官方说明：Java、C#、PHP 等默认未打包进 Prism，需在此声明组件名（见 node_modules/prismjs/components）。
         * 修改后需重启 dev 服务器。
         */
        additionalLanguages: ['java', 'csharp', 'php', 'powershell', 'kotlin', 'rust'],
      },
    }),
};

export default config;
