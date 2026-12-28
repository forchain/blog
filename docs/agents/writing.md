# Writing & Publishing Guide

Reference for agents drafting, revising, or publishing posts in this repo.

## Repo positioning

This repo is a collection of **field notes** written *in the moment* while solving real work/life technical problems. The tutorial is a byproduct of fixing the live issue, distinct from generic documentation. Record what actually ran, what actually worked, and the real errors hit along the way.

## Author voice

Keep each rule short and actionable; merge duplicates as new patterns emerge:

- **Direct and pragmatic**: jump straight to the working path; skip fluff and filler.
- **Short, decisive replies**: prefer concise checklists and concrete commands over long explanations.
- **Acceptance-first**: a post counts only when the key command/API call is actually executed and verified in the live environment. Never write unverified steps.

## Blog preferences

- **Current tooling & models**: use mainstream, current models and versions as of the writing date (e.g. `gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-6-luna`), never legacy IDs (`gpt-4o`, `gpt-4o-mini`, `o3-mini`).
- **Zero friction for readers**: include every required command, flag (e.g. `--scope user`), file path, and expected output so a reader can reproduce it end-to-end without getting stuck.
- **Simple main flow, gotchas in FAQ**: keep the body as the shortest path that succeeds once; move errors, edge cases, and "why" explanations (like disabling `taste-learning`) to the FAQ at the end.
- **GitHub-friendly + VitePress**: keep `posts/YYYY-MM-DD-<slug>.md` and `README.md` directly readable on GitHub, with `public/CNAME` and `base: '/'` for `blog.outlier.name`. Default branch is `main`.

## Post workflow

1. **Solve and verify first**: run the actual commands or API calls in the current environment and capture real outputs (HTTP status, model ID, version number).
2. **Redact secrets**: replace every API key, token, or credential with a placeholder (`sk-proj-xxxxxxxxxxxxxxxxxxxx`) before writing any file.
3. **Create the post** at `posts/YYYY-MM-DD-<english-slug>.md`:
   - Title, one-line goal, and security note if credentials are involved.
   - Prerequisites with version check commands and expected output.
   - Numbered, copy-pasteable steps ending in a live verification step.
   - Concise **FAQ** section covering every gotcha encountered and its fix.
4. **Update `README.md`**: prepend one row to the article index table using a relative link (`posts/YYYY-MM-DD-<slug>.md`).
5. **Check GitHub friendliness**: place images in `assets/` and link them with relative paths (`../assets/...`).

## Completion criteria

- Every command and config snippet matches the verified live setup.
- Zero plaintext secrets in the repo (`git diff` checked).
- Post lives under `posts/YYYY-MM-DD-<slug>.md` and is linked from `README.md`.
- Pushing to the default branch triggers the GitHub publishing workflow (when configured under `.github/workflows/`).
