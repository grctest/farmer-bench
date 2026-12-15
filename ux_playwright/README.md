# ux_playwright

Playwright specs constructed from [`../gameplay_ux_prompts/`](../gameplay_ux_prompts/)
- one spec per prompt, mirroring the prompt library's folder shape.

Each spec loads its prompt at run time and encodes the prompt's own acceptance
criteria:

- The three criteria almost every prompt repeats ("no JSON or tool names", a
  preview before an expensive action is confirmed, a result in the journal) are
  real, reusable checks in [`support/fixtures.ts`](support/fixtures.ts).
- Every remaining criterion is one `test.fixme` stub whose title is the
  criterion copied verbatim, so it can be grepped back to the prompt and
  implemented when the surface exists.

The specs run against Guided Farm (`/game`) served by the Elysia app, on an
isolated data directory.

## Commands

```bash
# from this folder; @playwright/test is expected in node_modules
bun run generate    # rewrite specs from the prompt library (after it changes)
bun run check       # structural check + typecheck
bun run e2e         # run the suite (not requested yet)

# one parsed prompt, while writing specs by hand
bun run parse-prompt scenario-prompts/01-chicken-farmer.md
```

`scripts/check-specs.ts` proves the mirror without a browser: every prompt has
its spec at the same relative path, no spec exists without a prompt, every spec
imports its prompt and calls `sharedChecks()`, and every stub matches an
acceptance criterion exactly.

## Layout

- `playwright.config.ts` - web server (Elysia on 127.0.0.1:4310), single worker.
- `support/prompts.ts` - parses prompt markdown into title, Guided Farm
  surfaces and acceptance criteria.
- `support/fixtures.ts` - `startFarm`, the plain-language assertion and the
  shared checks.
- `scripts/` - generator, structural checker and a prompt viewer.
- `specs/` - one `.e2e.ts` per prompt.

See [CONVENTIONS.md](CONVENTIONS.md) for the spec shape and stub rules.
