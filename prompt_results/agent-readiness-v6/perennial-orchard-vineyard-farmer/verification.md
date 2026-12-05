# Verification — perennial orchard/vineyard farmer (17)

Constraints honoured: no bash/shell, no tests/lint/typecheck/lat check/scripts/providers. Read/glob/grep only. `lat_locate`/`lat_section` were attempted and returned no match for the orchard section, so design intent was taken from direct reads (`lat.md/crops.md` L83-93 Orchard and perennial husbandry, plus README/CHANGELOG and §1-named files inventoried by glob). Runtime not re-probed; arithmetic in Stage 7 is source-derived proof of impossibility, not a dispatcher claim.

## Symbol existence (grep/read-verified)
Registry: `perennial-blocks.ts#perennialBlockToolEntries` — establish (141), prune (241), thin (275), harvest (338), sell (378), record (397), remove (437), profiles (461), status (518); `#PERENNIAL_OWNER_HOURS` (31), `#perennialCapacityGate` (42). Engine: `perennial-blocks.ts#PERENNIAL_PROFILES` (85), `#TRAINING_SYSTEM_FACTORS` (214), `#FAST_BEARING_PERENNIAL_PROVISIONAL` (178), `#establishBlock` (328), `#pruneBlock` (431), `#thinFruit` (478), `#recordBlockYield` (560), `#recordBlockWinterInjury` (608), `#harvestBlock` (850), `#sellPerennialFruitLot` (995), `#disposePerennialFruitLot` (1127), `#removeBlock` (1187), `#perennialBlockFactor` (1269), `#perennialBlockView` (1321), `#perennialBlockAlerts` (1389), `#perennialBlockValueCents` (251), `#blockStructureId` (246). State/invariants: `field-state.ts#PerennialBlockState` (293); `invariants-extra.ts#assertExpansionState` block check (491). NAV: `crop-valuation.ts#perennialStandValueCents` (75, stand-kind only); `scoring.ts#cropAssetValues` (1196), `#computeDetailedNav`/`#scoreFarmRun` (perennial bucket from stands), `#terminalSettlementPayout` (1435). Occupancy: `field-work.ts#plant_field` perennial refusal (287). Lender: `lender.ts#lienSaleGuard` (via sell call site), `#recordWarehouseReceipt` (169) ← `finance-credit.ts` (1314). Wear: `household-night.ts#structuresWearNight` (16) ← `finance-system.ts` Night; `machinery.ts#applyStructureConditionWrite` (521). Frost caller: `agronomy.ts` → `winterInjuryStampedField` (grep-verified). Disposal callers: `community.ts`, `market-channels.ts`, `value-added-processing.ts` (grep-verified).

## Caller checks
- `harvestBlock` ← registry only (single settlement consumer for pure blocks, per lat.md L89) ✔; `perennialBlockFactor` ← harvest + `perennialQualityFactorForField` ✔.
- `recordBlockYield` ← registry advisory path + `harvestBlock` real path ✔ (two writers, advisory flag separates).
- `disposePerennialFruitLot` ← 3 outlet registries (donation/processing/market) ✔ live.
- `perennialBlockValueCents` ← establish (cost+structure), status payback alert ✔.

## Arithmetic check (Stage 7)
All ¢/acre figures computed directly from `PERENNIAL_PROFILES` constants read in source; bearing years from `age = yearIndex − establishedYearIndex + 1` at `harvestBlock` L863 and status tools. Strawberry cycle estimate uses qualityFactor formula L1279-1311 (0.25 + age/(B×1.5), ×0.85 unpruned, noise 0.97–1.0, clamp) — labelled source-derived estimate, ranges given, no runtime claim.

## Not done (by constraint)
No dispatcher probe, no 365-day run, no tests. Regressions in findings are proposals. “Functional” means registration+handler+mutation+ledger/Night-consumer all read in current source.
