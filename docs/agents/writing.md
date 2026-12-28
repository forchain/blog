# Writing & Publishing Guide

Reference for agents drafting, revising, or publishing posts in this repo.

## Repo positioning

**问题终结者** by **一匹老码** is a collection of **field notes** written *in the moment* while solving real work/life technical problems. The tutorial is a byproduct of fixing the live issue, distinct from generic documentation. Record what actually ran, what actually worked, and the real errors hit along the way.

## Author voice

Keep each rule short and actionable; merge duplicates as new patterns emerge:

- **Direct and pragmatic**: open with the real task, why it mattered and what got in the way, then show the fix. Ask for missing context instead of inventing personal history.
- **Short, decisive replies**: prefer concise checklists and concrete commands over long explanations.
- **Acceptance-first**: verify the reader’s actual goal end to end in the documented environment. Limit claims to what the evidence demonstrates.

- **Learn from each conversation**: use the author’s own account of this problem for phrasing, rhythm and judgment. Keep natural turns like “我本来以为” and concrete observations, trim repeated fillers, and never invent quotes or credit the author with Agent actions.
- **Reader first**: lead with a recognizable symptom before naming an unfamiliar tool. Explain why the author chose it and distinguish personal experience from general product claims.

## Blog preferences

- **Current tooling & models**: use mainstream, current models and versions as of the writing date (e.g. `gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-6-luna`), never legacy IDs (`gpt-4o`, `gpt-4o-mini`, `o3-mini`).
- **Zero friction for readers**: include every required command, flag (e.g. `--scope user`), file path, and expected output so a reader can reproduce it end-to-end without getting stuck.
- **Simple main flow, gotchas in FAQ**: keep the body as the shortest path that succeeds once; explain decisive failures and fixes where they affect the next step. Reserve the FAQ for secondary issues.
- **GitHub-friendly + VitePress**: keep `posts/YYYY-MM-DD-<slug>.md` and `README.md` directly readable on GitHub, with `public/CNAME` and `base: '/'` for `blog.outlier.name`. Default branch is `main`.

## Post workflow

1. **Record as you go**: capture versions, inputs, actual outputs, errors, fixes and final checks during the run. Use screenshots or video for visual steps and distinguish examples from observations.
   - **Private work**: extract the general problem and constraints, then have the agent rerun it with synthetic data in an isolated test environment. Publish only safe evidence from that run and explain relevant differences.
   - **Existing posts**: for editorial revisions, use recorded evidence without rerunning the tutorial. Preserve corrected tool names and narrow unsupported claims. Never reconstruct missing observations.
2. **Redact secrets**: replace every API key, token, or credential with a placeholder (`sk-proj-xxxxxxxxxxxxxxxxxxxx`) before writing any file; for screenshots, mask/blur only the sensitive fields on the real capture instead of using AI-synthesized images, preserving the field-note authenticity.
3. **Create the post** at `posts/YYYY-MM-DD-<english-slug>.md`:
   - Title, real-world motivation, one-line goal, and security note if credentials are involved.
   - Prerequisites with version check commands and expected output.
   - Numbered, copy-pasteable steps ending in a live verification step.
   - Keep instructive failed attempts, condense repetitive trials and use FAQ for secondary gotchas.
   - Sign as 一匹老码 and state what the Agent actually did.
4. **Update `README.md`**: prepend one row to the article index table using a relative link (`posts/YYYY-MM-DD-<slug>.md`).
5. **Check GitHub friendliness**: place images in `assets/` and link them with relative paths (`../assets/...`).

## Editorial scope

- 「问题终结者」以问号和完成勾为站点标识。「一匹老码」只用于作者身份，避免用马作为网站主题。

- Cover reproducible technical problems from work or life. Keep incomplete reproductions as private drafts until verified.
- Treat the site and GitHub README as two reader-facing home pages. Keep 问题终结者, 一匹老码, visual identity and problem-led article links consistent across both. Prepare a draft PR for author review before publication.

## Completion criteria

- Every command and config snippet matches the verified live setup.
- Zero plaintext secrets in the repo (`git diff` checked).
- Post lives under `posts/YYYY-MM-DD-<slug>.md` and is linked from `README.md`.
- Pushing to the default branch triggers the GitHub publishing workflow (when configured under `.github/workflows/`).
- Add a problem-led `description` in post frontmatter for the automatic home list. Keep the first H1 as the title.
