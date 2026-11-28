# Findings and fixes — egg shell quality and guide premiums

Evidence tags: S = source-verified, R = runtime-probed (Node native TS), A = committed-artifact.

## Active findings

### F19-05 (Medium) — module-init TDZ error under Node ESM [R]
Importing `src/farmbench/engine/housing.ts` directly throws `ReferenceError: Cannot access 'HOUSING_GUIDE_MATRIX' before initialization` at `housing.ts:289`, called from `grazing.ts:100` where `RANGE_EGG_PREMIUM_PCT = eggPremiumMultiplierFor('freerange') - 1` is evaluated at module load. Importing `grazing.ts` first succeeds (`0.12`). Fix: declare `HOUSING_GUIDE_MATRIX` before any module-scope derived constant that reads it, or replace the derived constant with a literal guarded by a sync assertion. (Bun is not installed here; the full app uses Bun, so impact under Bun is unverified.)

### F19-02 (Medium) — no pre-sale shell view [S]
`buildObservation` sales slices (`observe-views.ts:602+`) expose no shell/housing multiplier; `shellQualityPct` appears in `registry/poultry.ts:248` and the sale result at `registry-livestock-sales.ts:1249`. Fix: add an egg sale observation slice.

### F19-03 (Low) — stale symbol name [S]
There is no `eggPremiumMultiplier`; the exported helper is `eggPremiumMultiplierFor` (`housing.ts:288`). Fix: correct citations.

### F19-04 (Low) — effective unit price hidden [S]
`sell_product` reports catalog `priceCentsPerUnit` (`registry-livestock-sales.ts:1218`) plus separate multipliers (`:1238-1246`). Fix: add `effectiveUnitPriceCents`.

## Resolved / now-fixed
- **F19-01 (was Medium, two range-premium authorities): FIXED.** `grazing.ts:100` derives `RANGE_EGG_PREMIUM_PCT` from `eggPremiumMultiplierFor('freerange')`; one authority feeds guide and fixture. Runtime probe: `0.12` vs `1.12 - 1`. [S+R]
- **`eggShellQualityMultiplier` is live and reaches cash** — `registry-livestock-sales.ts:213-230,513,975-982,1249`. [S]
- **`gradeMultiplier` consumes lot grades** — `market-sale-paths.ts:316`, `grade-discounts.ts:37,64`. [S+R]
- **Guide premium is live** — `housing.ts:177,185,288`, `registry-livestock-sales.ts:240-254,981`. [S]
- **Caller egg-premium args rejected** — `registry-livestock-sales.ts:365-380`. [S]

## Evidence boundary
No fresh 365-day `--seed 1` probe; published reference lens uses seed 3 (`deltaCents: 55910, pass: true`). The TDZ finding is Node-ESM-specific and was reproduced by direct module import.
