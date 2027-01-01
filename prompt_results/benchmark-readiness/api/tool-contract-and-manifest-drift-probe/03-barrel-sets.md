# 3. Barrel sets

## Contract
`src/farmbench/index.ts` and `src/farmbench/ops-surface.ts` expose only the documented `public/*` and `ops-*` facets; `scripts/check-api-barrels.ts` catches reciprocal drift (root vs engine-only vs operations) (`lat.md/api-barrels.md`).

## Evidence
- Code: `src/farmbench/index.ts` re-exports 11 `public/*` facets; `src/farmbench/ops-surface.ts` re-exports 5 `ops-*` facets.
- Code: `scripts/check-api-barrels.ts` compares `public-engine.ts` vs `public/engine.ts`, ops exports vs root, and ops-facing facet exports vs `ops-surface.ts`.
- Command run: `bun run api:barrels` → pass (1122 root, 717 engine, 205 ops).

## What works
- Engine-only and engine facet export sets match exactly.
- Ops-only exports are rejected if missing from root.

## Gaps
- By design (documented in `lat.md/api-barrels.md`), the gate checks the aggregate ops surface against the root and does not check each individual `ops-*` facet: a symbol exported from an ops facet but omitted from `ops-surface.ts` and root is not caught.
- Deep imports into `src/farmbench/engine/**` bypass the gate (documented).

## Fix
- Optionally extend `check-api-barrels.ts` to compare each facet's export set against the union of root/ops so per-facet omission is caught.

