# Stage 7 — Profit

## Intended behavior

The persona's goal is a profitable 365-day root-crop year paying back seed, spray, storage and spoilage. `lat.md/scoring#NAV and outcomes` defines dual-basis NAV (`scoreFarmRun`/`computeNav`/`forcedLiquidationNav`); `lat.md/validity-evidence#Baselines` records the deterministic reference year and states that no profitability floor is enforced because the shipped economics do not clear one. `lat.md/agent-readiness#Post-v2 remediation pass` confirms that profitability/fixed-cost calibration remains open by design.

## What works now

The full root loop is monetarily functional. Seed-1 probes credited real cash: a potato `US No. 2` lot sold for +145,547¢ net through `sell_spot` and +148,920¢ through `sell_direct`; a sugar-beet `t` lot sold for +1,348,751¢ net. Every step posts to the double-entry ledger and updates `finance.cashCents`; storage shrink reduces quantity/value with safe-integer math (`src/farmbench/engine/crop-quality.ts:442-443`), and the grade regrades on decay (`regradedRootGrade`, `application-constraints.ts:1368`). There is no crash or no-op anywhere in the plant → harvest → store → decay → sell chain for either root crop.

The economic ceiling is not the problem: a single well-timed potato lot grossed >$66k in an earlier v2-era probe, and an unblighted seed-1 run produced `yieldPotentialPerAcre ≈ 393.7` cwt/ac. The mechanics can generate revenue.

## What is broken or missing now

**NEW-5 — still-open, High: no profitable, calibrated root season.**

- `docs/reference/scripted-year-baseline.json` records profit `−$5,634,594` (seed 1), `−$5,100,325` (seed 2), `−$4,928,778` (seed 3) cents — all `profitable:false`; opening NAV ~$265,860 → terminal ~$209,514 on seed 1.
- `src/farmbench/runner/scripted.ts:22` sets `SCRIPTED_CROP_ROTATION = ['corn_early','soybean']`; the deterministic driver plants **no root crops**, so there is no committed root-crop 365-day result to point to.
- Root yield/price/storage figures remain provisional (`README.md:7`; `src/farmbench/engine/crop-quality.ts#SPECIALTY_CROP_IDS`, `#specialtyCropEconomicsBand` at `:616`), and `growingCropValueCents` uses a provisional haircut (`src/farmbench/engine/crop-valuation.ts:34`). Fixed household/rent costs are not calibrated against root gross margins.

This is the one finding that requires external economic data or a product decision; arbitrary constants would not be defensible.

## Exact fixes

- Calibrate root-crop yield, price and storage-loss bands against a defensible source, then add a root-crop rotation to a scripted/lifecycle driver and publish a root-crop 365-day baseline artifact (analogous to `docs/reference/scripted-year-baseline.json`).
- Only after a defensible root strategy clears a threshold, add a profitability floor to `scripts/check-reference-year.ts` (currently none, per `lat.md/validity-evidence#Baselines`).
- Until then, surface the caveat in `get_profit_levers` (`src/farmbench/engine/profit-opportunities.ts`) so an agent knows root profitability is not yet guaranteed by the shipped economics.
