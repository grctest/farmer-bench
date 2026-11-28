# Step 2 — Check grouping

Evidence: **[SRC]**.

Groupings match the documented contract in `lat.md/api-barrels.md`:
- Engine facets (`engine-core.ts`, `engine-finance.ts`, `engine-livestock.ts`, `engine-markets.ts`, `engine-operations.ts`, `engine-production.ts`, `engine-misc.ts`) are re-exported through `public/engine.ts` and the root. [SRC]
- Ops facets (`ops-config.ts`, `ops-runner.ts`, `ops-season.ts`, `ops-tools.ts`, `ops-validity.ts`) are re-exported through `ops-surface.ts`; `public/ops.ts` is a one-line aggregate, not an eighth root facet. [SRC]
- `index.ts` re-exports only `public/*`; no internal module is directly re-exported. [SRC]

Stale prose: `lat.md/api-barrels.md:13` and `:31` still say **fourteen** root re-exports, but `index.ts:4-14` lists **eleven**. `lat.md/public-api.md:15` already states eleven (that part of the earlier finding was fixed). [SRC]

**Fix (docs-only)**: set both `api-barrels.md` passages to eleven, keep all `[[...]]` links, and re-run `node_modules/.bin/lat check` (currently green [RT]). No export is moved; grouping itself is correct.
