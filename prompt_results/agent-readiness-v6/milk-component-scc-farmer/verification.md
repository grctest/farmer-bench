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
