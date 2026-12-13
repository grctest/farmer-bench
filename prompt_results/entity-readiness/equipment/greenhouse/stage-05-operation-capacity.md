# Stage 5 - Operation and capacity

Verdict: **Partially functional** (source-verified). Findings G2-03, G2-07.

## Claim under test

Bench space, transplant numbers, energy, water and labour set throughput. Scouting and beneficial releases bind work orders or owner hours and are idempotent; each night advances every active crop without duplicating growth; energy and water consumption are debited through the ledger and `waterSystemStatus`; a rejected action rolls back; capacity limits refuse a transplant count the seam cannot hold.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Energy debit | `chargeGreenhouseEnergy` (`greenhouse-climate.ts` 322-390) posts `utilities`/`cash` once per night per action; cash-short skips the post but the climate still advances | source-verified |
| Scout cost | `scoutGreenhouse` 527-570 charges 1,000c, 3-day cooldown (`PREREQUISITE`), sticky count noisy but bounded 0-40 | source-verified |
| Beneficial cost | Tool path charges `acres * costCentsPerAcre` through `releaseBeneficials` and consumes the input lot when present | source-verified |
| Duplicate release | `beneficialReleasedToday` -> `PRECONDITION_FAILED` `DUPLICATE_RELEASE`; cap `MAX_BENEFICIAL_RELEASES_PER_FIELD` | source-verified |
| Night advancement | One `advanceGreenhouseNight` pass per field per night; writes humidity/degreeHours/beneficials/release records | source-verified |
| Water | **None**: no irrigation action, no water debit, `waterSystemStatus` is not read anywhere in the greenhouse path | source-verified |
| Labour | Scouting/beneficial releases charge cash but no owner hours or work order; enabling and setpoints are free actions | source-verified |
| Rejections | Every refusal branch returns the original `state` | source-verified |
| Bench/transplant capacity | Transplant batch cells are bounded by `transplants.ts`; the greenhouse seam itself has no bench-capacity field | source-verified |

## G2-03 (Medium): the greenhouse consumes no water and has no irrigation, lighting or CO2 control

The prompt and persona require irrigation and lighting/energy settings and water debited through `waterSystemStatus`. The implemented surface has only mode/setpoint/humidity; there is no irrigation action, no water ledger line, and no water-system read. A greenhouse crop therefore never draws water, never pays a water cost and never depends on the well/pump.

Fix: add an irrigation setting/action that draws from the persisted water system through `waterSystemStatus` (refusing on failure/freeze), post the water cost to the ledger, and add lighting/CO2 controls with their energy cost. Positive regression: a frozen water supply refuses irrigation with a specific code. Negative: a climate-only action is unchanged.

## G2-07 (Low): no owner hours or work order for scouting and releases

`manage_greenhouse` scouting and beneficial releases are cash-only tool calls; the scheduler and owner-hours budget are not involved. The prompt expects chores and work orders. Fix: charge bounded owner hours or bind a work order for each scout/release. Positive regression: a scout consumes hours from the daily budget. Negative: a status read consumes none.

## Notes

- Nightly advancement is not duplicated within one tick: the loop runs once per field in the Night pass.
