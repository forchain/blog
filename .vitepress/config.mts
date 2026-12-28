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
  title: 'blog',
  description: 'Real-world technical field notes',
  base: '/blog/',
  lang: 'zh-CN',
  cleanUrls: true,
  srcExclude: ['AGENTS.md', 'CLAUDE.md', 'docs/agents/**'],
  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '文章', link: '/posts/2026-12-28-command-code-openai-api-key-byok' },
    ],
    sidebar: [
      {
        text: '实战记录',
        items: getPostItems(),
      },
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/forchain/blog' }],
    search: {
      provider: 'local',
    },
    outline: {
      level: [2, 3],
      label: '本页目录',
    },
  },
})
