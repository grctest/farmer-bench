# Verification

## Fixed setup

Seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days · runtime **not re-probed**.

## What was verified

- Registered tools: `lease_pasture` (`leases.ts:1196`), `manage_pasture` (`field-work.ts:1481`), `fence_check` (`housing.ts:1015`), `rotate_pasture` (`:1027`), `check_rotation` (`:1040`), `graze_paddock` (`:1119`), `heat_paddock_water` (`:1132`), `assign_pasture` (`:1144`), `get_herd_status` (`foundation.ts:136`), `get_field_status` (`observability.ts:460`), `get_lease_status` (`leases.ts:1751`).
- Engine symbols at current owners: `PADDOCK_REST_DAYS_REQUIRED` (21), `RESIDUAL_MIN_CM` (8), `checkRotation`, `grazePaddock`, `restPaddockGrowth`, `PARASITE_DECAY_PER_REST_DAY` (0.95), `manureHandlingEconomics` (`grazing.ts`), `AU_PER_HEAD_BY_SPECIES`, `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift`, `pastureGrowthKgHa`, `grazingDaysAvailable` (`housing-grazing.ts`), `pastureIntake` (`livestock-tick-helpers.ts:127`), `advanceHerdForTick` (`livestock-tick.ts:729`), `reserveCoverageDays`, `allocateSequentialShares`, `conditionDrift` (`livestock-reserves.ts`), `failedInfrastructureKinds` (`infrastructure-assets.ts:1203`).
- Paddocks can be created by the public `establish_paddock` tool (`tools/registry/housing.ts:1053-1113`), in addition to the opening scenario; `establishPaddockResult` caps at 64 paddocks with `RECORD_CAP_EXCEEDED` (`engine/housing.ts:441-480`). (Corrected during the enhancement pass - the original "no public paddock-creation tool" claim was wrong.)

## What was not verified

- No 365-day run and no rotation/rest cycle execution: technical loop not proven at runtime; economics not established.
- `availableToolsForState` phase admission, dispatcher normalization, and persistence across the year boundary were not probed.
- Prior "still open" items were re-checked in source: **F1 not reproduced** — `pastureIntake` (`livestock-tick-helpers.ts:142-162`) maps over *all* eligible fields, debiting each until demand is met, rather than only the first; **F2 reproduced** (F-81-2); **F3 not reproduced** in the inspected rotation/graze handlers, which guard an undefined destination (`housing.ts:585-591`) rather than throwing.

## Searches used

- `grep "export (function|const) (pastureIntake)" include livestock-tick-helpers.ts`
- `grep "export (function|const) (PADDOCK_REST_DAYS_REQUIRED|RESIDUAL_MIN_CM|checkRotation|grazePaddock|restPaddockGrowth|PARASITE_DECAY_PER_REST_DAY|manureHandlingEconomics)" include grazing.ts`
- `grep "export (function|const) (AU_PER_HEAD_BY_SPECIES|stockingDensityAuHa|...)" include housing-grazing.ts`
- `grep "name: '(assign_pasture|manage_pasture|rotate_pasture|graze_paddock|fence_check|heat_paddock_water|check_rotation)'"` (registry)
- `grep "paddockIndex|paddocks\["` (registry/housing.ts)

## Scope note

`lat.md/` was not modified per the audit contract; no Lat CLI was run.

## Enhancement pass

Re-verified against current source (no runtime probe; seed 42 / current ruleset / standard diversified farm / 365 days remains the fixed setup):

- F-81-1: `GRAZING_ACRES_PER_AUM` is still 1 (`lease-engine.ts:94`), used by the per-AUM band (`:103-106`) and `clampAnimalUnitMonths` (`:141`). Confirmed Medium.
- F-81-2: `leases.ts:1210-1214` still lists honored inputs in `ignoredArgs`; the result at `:1430-1435` returns them. Confirmed Low.
- F-81-3: `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from the current `lat.md/` listing. Confirmed Low.
- F1 (prior report): **not reproduced** - `pastureIntake` maps over every eligible field (`livestock-tick-helpers.ts:142-162`) rather than only the first.
- F2 (prior report): reproduced as F-81-2.
- F3 (prior report): **not reproduced** - the paddock tool path uses `establishPaddockResult`, which returns `RECORD_CAP_EXCEEDED` at 64 paddocks (`engine/housing.ts:441-480`) instead of throwing.
- NEW-01: `establish_paddock` (`tools/registry/housing.ts:1053-1113`) accepts caller forage with no cost/source; grazing credits kg into `feedReserveValueCents` (`engine/housing.ts:533-554`; callers `:640,828`) at 30 c/kg (`livestock-reserves.ts:64`), and NAV sums it (`scoring.ts:570-572`). Critical.
- NEW-02: `lease_pasture` prices `rawAcres`/bounded AUM while recording `boundField.acres` (`leases.ts:1242-1291,1355-1361`). Medium.

Could not be re-verified: paddock rest/rotation behaviour across a full tick and year boundary, rent settlement at days 1/215, and economic viability - runtime not re-probed.

Queries/reads used: `establishPaddock|createPaddock|paddock` in `tools/registry/housing.ts`; `establishPaddock|establishPaddockResult` across `src/farmbench`; `validatePastureAssignment`; `feedReserveValueCents`; `NOMINAL_FEED_VALUE_CENTS_PER_KG`; direct reads of `engine/grazing.ts`, `engine/housing-grazing.ts`, `engine/livestock-tick-helpers.ts`, `engine/lease-engine.ts`, `engine/parcel-transfers.ts`, `tools/registry/leases.ts` and `tools/registry/housing.ts`.

Evidence classes: source-verified only; no committed-artifact or runtime-probed claim was added.
