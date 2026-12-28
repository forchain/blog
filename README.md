# blog

> Connect yourself to the world

一个直接基于 GitHub 维护的 Markdown 技术博客，无需构建工具即可在 GitHub 网页端流畅阅读。

## 文章目录

| 日期 | 标题 | 标签 |
| --- | --- | --- |
| 2026-12-28 | [在 Command Code 中配置 OpenAI API Key（以 `gpt-6.3-astra` 为例）](posts/2026-12-28-command-code-openai-api-key-byok.md) | `Command Code` `OpenAI` `BYOK` |

## 目录结构

```text
.
├── README.md          # 博客首页与文章目录索引
├── posts/             # 文章正文（按 YYYY-MM-DD-slug.md 命名）
├── assets/            # 图片与静态资源
├── LICENSE
└── .gitignore
```

## 写作约定

- 新文章统一放在 `posts/` 目录下，文件名格式：`YYYY-MM-DD-英文短标题.md`。
- 文中引用的图片放在 `assets/` 下，使用相对路径引用（例如 `../assets/xxx.png`），确保在 GitHub 页面正常渲染。
- 每篇新文章发布后，在上方「文章目录」表格顶部追加一行记录。
