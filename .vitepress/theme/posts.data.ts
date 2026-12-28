import { createContentLoader } from 'vitepress'

export default createContentLoader('posts/*.md', {
  includeSrc: true,
  transform: pages => pages.sort((a, b) => b.url.localeCompare(a.url)).map(page => ({
    url: page.url,
    title: page.src?.match(/^# +(.+)$/m)?.[1] ?? page.url,
    date: page.url.split('/').pop()?.slice(0, 10),
    summary: page.frontmatter.description
  }))
})
