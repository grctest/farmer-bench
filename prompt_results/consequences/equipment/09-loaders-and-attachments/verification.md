# Verification

## Run identity

Seed 1 (repeats 2, 3); ruleset `standard` (`realism_v1` for zoned field access);
standard diversified farm; observability `full`; livestock detail `herd`;
perturbation `baseline`; difficulty `standard`; stance `pragmatist`; 365 days
(730 for infrastructure persistence). **Runtime not re-probed.**

## Source-derived checks

| Check | Result | Evidence |
|---|---|---|
| Four catalog ids exist with `construct` | pass | `equipment.json:412,441,470,499` |
| No opening loader in starting fleet | pass (premise corrected) | `equipment.json:1001+` |
| Wrong attachment refused at configure | pass | `machinery.ts#checkMachineConfigure` |
| Overload refused at configure | pass when sub-task supplied | `application-constraints.ts#constructAttachmentGate` |
| Suitability enforced on construct work orders | **fail** | F2 |
| Overload wear applied | **fail** | F1 |
| Tip/rollover hazard settled | **fail** | F1 (`loaderHazardFires` no caller) |
| Construct condition gain idempotent | pass | `infrastructure-assets.ts:1082`, `:1581` |
| Infrastructure gain applied automatically on completion | **fail** | F7 |
| Storm/flood damage reaches condition once | pass | `events.ts:1192-1230` |
| Night asset failure + repair recovery | pass | `infrastructure-assets.ts:3217+`, `:902`, `:996` |
| Fire/spill seams exist for the fleet | pass | `machinery-system.ts`; `machinery.ts` |
| Attachment cleanout | **fail** | F6 |
| Phantom attachment tank | **fail** | F4 |
| Catalog suitability is the runtime authority | **fail** | F3 |

## Authorized probes

None.

## Replay and year-boundary assertions

Source asserts idempotency by work-order id, event stamps and once-keys. Not
executed: replay of a construct order, a 730-day infrastructure failure/repair
cycle, or storm-event replay. Recommended before ranking.

## Non-re-probed statements

All runtime behavior is **not re-probed**. No tests, lint, typecheck,
`lat check`, full checks or providers were run.

## Queries used

`skid_loader|skid_loader_bucket|skid_loader_blade|skid_loader_forks`,
`loaderHazardFires|loaderOverloadWearUpliftPct|loaderTipHazardPct|misuseHoursUpliftPct|actualLoadT`,
`applyMachineWear|MachineWearInput`, `applyInfrastructureConstruction|applyStructureConstruction|CONSTRUCT_CONDITION_GAIN_PCT`,
`applyStructureWeatherDamage|applyMachineStormDamage|applyFloodAssetExposure`,
`advanceInfrastructureNight`, `suitableConstructTasks|ATTACHMENT_CONSTRUCT_SUITABILITY`,
`loaderFuelStamp|defaultFuelCapacityL`, `CLEANABLE_KINDS`.
