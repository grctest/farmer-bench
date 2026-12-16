# Findings and fixes - layer hen

Severity: Critical / High / Medium / Low. No Critical or High finding was established at source in this pass.

## L-F1 - HPAI natural draw is low-probability and hard to reach in one year (Medium, historical/resolved partially)

- Evidence: `src/farmbench/engine/livestock-disease.ts#POULTRY_HPAI_ANNUAL_RISK = 0.001`, enabled for layer herds by `poultryHpaiDrawEnabled: true` in `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (source-verified). The operator-ordered `report_disease` path remains the reliable route.
- Impact: a 365-day run has ~0.1% chance of a natural HPAI event; the catastrophe path is technically supported but rarely exercised.
- Fix: `src/farmbench/engine/livestock-disease.ts` - keep the natural draw, and expose the annual risk and the ordered-report path in the poultry health observation so the agent can choose the operator route.
- Regression: positive - force the draw on a fixed seed and assert depopulation, control zone and one indemnity; negative - no draw leaves the flock, cash and notices untouched.

## L-F2 - First-read daily-output row is catalogue-derived (Medium, open)

- Evidence: `src/farmbench/engine/livestock-tick.ts` reads `animal.daily_product_units_per_head` from the catalog row; `src/farmbench/engine/automation-effects.ts:78` derives `EGG_CENTS_PER_DOZEN` from the livestock products catalog with a 320c fallback (source-verified).
- Impact: the published per-head egg rate is an estimate/low-confidence catalog value, not a calibrated measurement.
- Fix: replace the catalog literal with a calibrated per-species band in `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` and read it through one accessor in `src/farmbench/engine/species-husbandry.ts`.
- Regression: positive - a pinned band changes the readout and the winter-risk/egg arithmetic consistently; negative - an absent band falls back to the catalog value without changing state.

## L-F3 - Free-range egg premium applies to the housing table but every outlet is not proven to consume it (Low, not re-probed)

- Evidence: `src/farmbench/engine/housing.ts#eggPremiumMultiplierFor` returns 1.12 for `freerange`; `src/farmbench/engine/grazing.ts#RANGE_EGG_PREMIUM_PCT` derives from the same table (source-verified). Sale-path consumption was not traced.
- Fix: `src/farmbench/engine/market-sale-paths.ts` - assert the egg outlet applies the persisted housing premium, with a unit test per outlet.
- Regression: positive - range eggs earn 1.12x, caged eggs do not; negative - a caged flock cannot claim the premium by a caller label.

## L-F4 - Bedding/health penalties are spread across several authorities (Low, documentation drift)

- Evidence: `src/farmbench/engine/livestock-husbandry.ts#BEDDING_DRY_DAYS` (7) and `src/farmbench/engine/care.ts#careStatus` both penalize stale bedding (source-verified).
- Fix: name both in `lat.md/livestock-systems.md` so an agent can tell which readout is authoritative.
- Regression: positive - stale bedding moves health/welfare in both reads; negative - fresh bedding moves neither.

## L-F5 - No fixed-seed layer year was executed (audit limit, not a source defect)

- Evidence: audit rules forbid `bun test` and live probes; no dispatcher probe was authorised.
- Consequence: every "Effective/Settled/Repeatable" gate is marked unproven rather than passed.
