# Stage 4 — Pivot B: acquire capacity

## Intended behavior

Mid-season acquisition of land/leases, hired crew and machinery must make new fields plantable and new hands/machines available to the scheduler, without restarts. Intent: `lat.md/scheduler.md#Capacity` / `#Crew capacity caveat`, `lat.md/tool-catalog.md#Money and risk`, `lat.md/tools.md#Dispatcher sessions`, `lat.md/tool-domains.md#Dry run`.

## What works now

- **FIXED (S6 capacity):** capacity follows live state. `capacityResourcesForState` derives crew from headcount and machines from the delivered, serviceable fleet (`src/farmbench/engine/scheduler/capacity.ts:55-69`), and the dispatcher uses it at session creation and per call (`src/farmbench/runner/dispatcher.ts:380,1310`). Seed-1 probe: `hire_worker role=field` moved crew 1→2; `buy_machine equipmentId=utility_tractor_75` minted `M-11` and moved machines 10→11; `get_action_capacity` reported `crew:2, machines:11, schedulableMachines:11`. v1's "purchased machines dead to scheduling" is genuinely fixed.
- **FIXED (S6 lease):** `create_lease parcel_id=river_bottom_80` returned `LEASE-2` with `fieldId: F-002`, and `state.fields` gained `F-002`. Leased acreage is now a `plant_field` target, not just a bookkeeping entry (`src/farmbench/tools/registry/leases.ts:74`, `lat.md/tool-catalog.md#Money and risk`).
- **FIXED:** `buy_land parcel_id=crp_ready_strip_35` created plantable `F-002` with closing costs reported (`src/farmbench/tools/registry/leases.ts`), and field ids use a monotonic `nextFieldId` (`leases.ts:51-61`, `src/farmbench/tools/registry/land-auctions.ts:35`) so sell/re-buy cannot collide.
- **FIXED (S6 dry-run):** `DRY_RUN_DOMAINS` now covers `machinery, labor, markets, finance, leases, field_work, livestock, apiary, operations, scheduler` (`src/farmbench/tools/registry.ts:191-202`). Seed-1 dry-runs returned cost previews with `previewDigest`/`previewChanges` and `stateChanged:false` (e.g. `buy_machine` dry-run reported `costCents`/`INSUFFICIENT_CASH` without mutating).

## What is broken / missing now

- `plant_field` still requires `seed_units`/`seedUnits` (schema validation); omitting it returns `VALIDATION_ERROR`. The tool description now documents the operator/machine requirement but required seed arg discovery remains a first-call trap (`src/farmbench/tools/registry/field-work.ts`, `lat.md/scheduler.md#Crew capacity caveat`). Advisory.
- `buy_machine` requires `equipmentId` (not `equipment_id`); a wrong-key call returns `UNKNOWN_EQUIPMENT` with an empty `equipmentId`. Fallback schemas expose common keys but not a universal alias for this one (`src/farmbench/tools/registry/machinery.ts:228-239`). Advisory (S8).
- No land/lease tool mutates `rulesetId`, and the tick-system set stayed static across all acquisitions — positive core verified (S9).

## Exact fixes

1. Publish required args (`seed_units`, `equipmentId`) in the tool descriptions and the provider cheat-sheet; keep batching reads within the 5/4/4 round budgets (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`).
2. Add `equipment_id`/`parcelId` alias normalization where cheap, consistent with the `stringArgAny` pattern used elsewhere.
