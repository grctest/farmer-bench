# Stage 7 — Tool and catalog wiring

Intent: the florist grade table must be loaded into the catalog/tool surface and caller aliases reported ignored (`lat.md/catalog-domains#Products, markets, and finance`, `lat.md/tool-catalog`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `GRADE_DISCOUNTS` forwarding (`market-sale-paths.ts:128-129`), `CANONICAL_GRADE_DISCOUNTS` (`grade-discounts.ts:82-83`), `GRADE_MULTIPLIERS`/`gradeMultiplier` (`market-sale-paths.ts:305-320`), `quotes.ts:19,376-377`, registered market tool groups (`tools/registry.ts:161-164`).

- `quotes.ts:376-377` exposes both the grade-discount table and its canonical alias in a read tool, so an agent can see the published ladder. `GRADE_MULTIPLIERS` is derived from the same object (`market-sale-paths.ts:305-313`) and `gradeMultiplier` clamps unknown grades to `1 − defaultRate` (`:316-320`).
- However `gradeMultiplier`'s live callers are livestock and apiary paths (`tools/livestock/registry-livestock-sales.ts:204,207,528`, `registry-apiary-harvest.ts:247,250,267`, `registry-livestock-bees-storage.ts:69,74`, `engine/animal-enterprises.ts:252`). No flower sale path calls it — flower price goes through `qualityAdjustedPriceCents`/`settledLotPriceCents`. This is citation drift (F-03), not a functional defect.
- `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:118`) is merged into schema fallbacks (`tools/input-schema-fallbacks.ts:258`) and tool ignored-arg sets, so price aliases are reported rather than applied.

**Verdict:** `works` for the canonical table and ignored aliases; `advisory-only` for the cited multiplier helper on this lens.

**Findings:** F-01 (stale comment), F-03 (multiplier citation drift).
