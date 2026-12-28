import { defineConfig } from 'vitepress'
import fs from 'node:fs'
import path from 'node:path'

function getPostItems() {
  const postsDir = path.resolve(process.cwd(), 'posts')
  if (!fs.existsSync(postsDir)) return []

  return fs
    .readdirSync(postsDir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .reverse()
    .map((file) => {
      const content = fs.readFileSync(path.join(postsDir, file), 'utf-8')
      const heading = content.match(/^#\s+(.+)$/m)?.[1]?.trim()
      const slug = file.replace(/\.md$/, '')
      return {
        text: heading ?? slug,
        link: `/posts/${slug}`,
      }
    })
}

export default defineConfig({
  title: '问题终结者',
  head: [
    ['link', { rel: 'icon', href: '/mark.svg' }],
    ['meta', { property: 'og:site_name', content: '问题终结者' }],
    ['meta', { property: 'og:image', content: 'https://blog.outlier.name/share.png' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
  ],
  description: '一匹老码的实战记录。为什么会遇到这个问题，踩了哪些坑，最后怎么跑通的。',
  base: '/',
  lang: 'zh-CN',
  cleanUrls: true,
  srcExclude: ['AGENTS.md', 'CLAUDE.md', 'docs/agents/**'],
  themeConfig: {
    logo: '/mark.svg',
    nav: [
      { text: '首页', link: '/' },
      { text: '实战记录', link: '/#notes' },
      { text: '关于本站', link: '/about' },
    ],
    sidebar: { '/posts/': [
      {
        text: '实战记录',
        items: getPostItems(),
      },
    ] },
    socialLinks: [{ icon: 'github', link: 'https://github.com/forchain/blog' }],
    search: {
      provider: 'local',
      options: { translations: { button: { buttonText: '搜索', buttonAriaLabel: '搜索文章' } } },
    },
    outline: {
      level: [2, 3],
      label: '本页目录',
    },
  },
})
