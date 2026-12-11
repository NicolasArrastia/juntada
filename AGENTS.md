# AGENTS.md

## Git workflow

- Always commit and push changes when a task is finished.
- Do not leave the working tree with pending changes.
- Use Conventional Commits messages.
- Run `pnpm test` and `pnpm build` before committing.
- Never force push.

## Deployment

- Vercel builds with pnpm 10.34.10, pinned in `package.json#packageManager`.
- Keep `pnpm-lock.yaml` as a single YAML document. A second `---` document
  breaks `pnpm install --frozen-lockfile` on Vercel.
