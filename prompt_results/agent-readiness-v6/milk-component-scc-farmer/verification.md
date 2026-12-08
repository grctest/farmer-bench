# Verification - milk-component/SCC farmer

## What was verified

- MC-01 is **resolved** in current source: the sale path uses `bulkTankObservation` (`registry-livestock-sales.ts:816-820`), not `Math.min(milkTankTempC, TANK_TEMP_SAFE_MAX_C)`; `headWeightedTankTempC` is deliberately unclamped (`dairy-operations.ts:346-369`) and has a live caller at `:379`.
- MC-02 is **resolved**: collection passes `skillFactor: workerSkillFactor(state, boundMilker)` into `milkComponentPricing` (`registry-livestock.ts:1710-1715`).
- Caller `operatorSkill` in diagnostics is ignored and echoed; skill is state-derived (`src/farmbench/tools/registry/herd-health.ts:91-93`).
- SCC diagnostics mutate herd SCC and record a mastitis treatment with withdrawal (`herd-health-programme.ts:289-314`).
- Cold-chain temperature is derived from persisted herd state in both collection and sale, and caller `tankTempC` cannot downgrade it.
- The lot does not carry a collection-time temperature; the sale dump share is computed from the current tank (`MC-05`).
- The gate SCC limit (400) and the pricing rejection (750k) differ (`MC-03`).
- `nextDueDay` is year-blind (`MC-04`).

## What was not verified

- No runtime run, dispatcher probe or model provider; "not re-probed".
- Profitability of any milk-quality strategy for seed 42 is unknown.
- The full `manage_dairy` action schema was traced by source reads, not by executing `exportToolSchemas`.

## Queries and reads

- `grep Math.min(.*milkTankTempC|milkTankTempC|TANK_TEMP_SAFE_MAX_C|headWeightedTankTempC|bulkTankObservation` over `src/farmbench` -> sale path lines 816-820, engine 352-385.
- `grep dairyTankTick|nextTankTempC|tankDumpShare|tankDumpNotice|milkAndBlock` over `src/farmbench` -> Night caller `livestock-tick.ts:1523-1533`, sale `registry-livestock-sales.ts:1112-1130`.
- Read `engine/dairy-operations.ts` 345-389, 700-780; `tools/livestock/registry-livestock-sales.ts` 800-940; `tools/livestock/registry-livestock.ts` 1620-1760; `engine/herd-health-programme.ts` 205-314; `tools/registry/herd-health.ts` 50-129.

## Evidence summary

- Source-verified: MC-03, MC-04, MC-05, and all pass rows.
- Resolved (not re-reported as open): MC-01, MC-02.
- Committed-artifact / historical: none relied on.
- Runtime-probed: none.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", 365-day horizon, `standard` herd detail assumed. Runtime marked **not re-probed**.

## Enhancement pass

Re-verified against current source (no runtime, no dispatcher probe, no `bun test`, no lat CLI):

- MC-01/MC-02 resolved claims re-checked: `registry-livestock-sales.ts:816-820` uses `bulkTankObservation`; `headWeightedTankTempC` has live callers at `dairy-operations.ts:379` and in `observe.ts`/`observe-views.ts`; `registry-livestock.ts:1710-1715` passes `workerSkillFactor(state, boundMilker)`.
- MC-03 confirmed: `sccLimit: 400` at `registry-livestock.ts:1663` and `registry-livestock-sales.ts:900`; `MILK_SCC_THRESHOLDS.limit` exists at `dairy-operations.ts:1029-1033`; rejection at `calibrated-livestock.ts:292-297` with `sccRejectCellsPerMl: 750_000`.
- MC-04 confirmed at `herd-health-programme.ts:257`.
- MC-05 confirmed: sale reads the current tank at `registry-livestock-sales.ts:819-820,1121-1131`; the lot carries no temperature and spoilage age comes from `lastMilkDay` (`:1132-1152`), not lot provenance.
- NEW-01: `settledMilkPricingFromLots` uses `lots.find` (`registry-livestock-sales.ts:309-335`) and feeds both the gate (`:841-842`) and the net multiplier (`:1047-1058`) for the whole sold quantity; lots are minted per collection (`registry-livestock.ts:1947-1994`).
- NEW-02: `bulkTankOccupancyLitres` sums `lot.quantity` without a unit conversion (`dairy-operations.ts:414-439`); kg milk lots are minted at `registry-livestock.ts:1887-1892`.

Queries/reads used: `grep bulkTankObservation|headWeightedTankTempC|TANK_TEMP_SAFE_MAX_C|milkTankTempC`, `grep sccLimit|sccRejectCellsPerMl|milkSccDiscountFactor|sccPriceAdjustmentCentsPerCwt`, `grep nextDueDay|intervalDays.*% 365|Math.min(365`, `grep lastMilkDay|lastMilkYear`, `grep settledMilkPricingFromLots`, and direct reads of `dairy-operations.ts` 330-1169, `registry-livestock.ts` 1520-2042, `registry-livestock-sales.ts` 290-1490, `herd-health-programme.ts` 230-329, `calibrated-livestock.ts` 200-319.

Evidence-class summary: source-verified for all re-checks and new findings; no committed-artifact, runtime-probed or historical claim was added. What could not be re-verified: any runtime behaviour (temperature lineage, sale settlement) without a dispatcher probe.
