# Stage 6: Failure drills — failed wells, pumps, barns and bins

## Intended behavior

`[[lat.md/land-water#Farm utilities]]` says failed wells/pumps refuse `irrigate_field` and failed fences/gates refuse pasture assignment through `failedInfrastructureKinds`; failed barns remove `FAILED_BARN_CAPACITY_LOSS_HEAD` head of usable housing at move time, and failed grain bins/silos raise nightly grain shrink through `failedStorageSpoilageFactor`. `[[lat.md/land-water#Drainage]]` adds a bounded asset inventory with inspection due days and repair costs. The uptime agent should be able to detect a failed critical asset, see the refusal, and repair it before work stops.

## What works now

- `INFRASTRUCTURE_ASSET_KINDS` includes fence, gate, barn, silo, grain bin, well, pump and generator (`src/farmbench/engine/infrastructure-assets.ts:18-31`). `register_infrastructure_asset` / `inspect_infrastructure_asset` / `repair_infrastructure_asset` / `get_infrastructure_status` are all live tools (`src/farmbench/tools/registry/infrastructure.ts:21-171`).
- Probe: registered six assets at `conditionPct:1, dueDay:1` on F-001; `inspect_infrastructure_asset` rolled failures for all six (returning code `INSPECTION_DEFECT` with the failed asset in data), and `failedInfrastructureKinds(state,'F-001')` then returned `['well','pump','barn','grain_bin','silo','fence']`.
- **Irrigation refusal verified:** `irrigate_field field_id=F-001 mm=6` with failed well/pump returned `IRRIGATION_ASSET_FAILED` with `failedAssets:['well','pump']`; the handler discards the draft work order (`src/farmbench/tools/registry/field-work.ts:209-216`) rather than charging it. After `repair_infrastructure_asset` cleared the flags, the same call was accepted. This is a real state gate, not a notice.
- **Shrink factor verified:** `failedStorageSpoilageFactor` returned `1.5` with one failed bin and one failed silo, matching `FAILED_BIN_SPOILAGE_STEP = 0.25` and the 2x cap (`src/farmbench/engine/infrastructure-assets.ts:277-288`); the factor is consumed on stored lots in `src/farmbench/engine/market-system.ts:217-219`.
- **Housing gate wired:** `src/farmbench/tools/registry/housing.ts:253-259` subtracts `failedBarns * FAILED_BARN_CAPACITY_LOSS_HEAD (20)` from usable `capacityHead` and still reports `HOUSING_FULL` with the reduced figure so the agent sees why a move was refused. (Not probe-exercised because the persona keeps no herd; verified in source.)
- Night failure rolls are seeded and bounded (`advanceInfrastructureNight`, `:417-498`) and emit `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` notices; the night pass is invoked from `runNightAutomations` (`src/farmbench/engine/automation.ts:64-69`). Probe: a low-condition pump added without inspection produced an `inspection due` notice the following night; failure is seeded, so inspection is the reliable detection tool.

## What is broken or missing now

- **RP-15 is FIXED, but detection is push-only.** Failed-asset state is *not* in `get_observation` (stage 1), so the only automatic signal is a notice produced by `advanceInfrastructureNight` when the failure rolls at night or an `INSPECTION_DEFECT` from the inspect tool. There is no "asset overdue for inspection" field in the observation's `deadlines` list, so an agent that never inspects can hit a failed well only through an `IRRIGATION_ASSET_FAILED` rejection.
- **A failed inspection is reported as a tool failure.** `inspect_infrastructure_asset` writes `failed:true` into state but returns code `INSPECTION_DEFECT`, so `invokeTool` reports `ok:false` even though the mutation committed. An agent/system that treats non-OK envelopes as rolled back will misread farm state; this is contrary to the usual dispatch contract in `[[lat.md/tools#Dispatcher sessions]]`.
- `advanceInfrastructureNight` sets `failed:true` only when `seed` is supplied; without a seed it emits due notices but no failure roll. The dispatcher supplies the run seed (`src/farmbench/engine/scheduler/index.ts:982-986`), so this is safe in normal runs but a hidden precondition for direct facade callers.
- A failed `generator` infrastructure asset does not feed `powerAvailable`; only the separate `power` seam and automation-asset condition matter (RP-09).

## Exact fixes

1. Add infrastructure state and overdue-inspection deadlines to `src/farmbench/engine/observe.ts#buildObservation`, with `enablingTool:'inspect_infrastructure_asset'` / `'repair_infrastructure_asset'`.
2. Either return `INSPECTION_DEFECT` as an `ok:true` result with `status:'partial'` in data, or document and test that this specific code commits state, so callers do not assume rollback on `ok:false`.
3. Have `powerAvailable` treat a failed `generator` infrastructure asset or a zero-condition `generator_auto_transfer` asset as unavailable.
4. Keep the well/pump gate in `src/farmbench/tools/registry/field-work.ts#irrigate_field` and add the same gate to the automation-timer proposal path so a failed well stops the timer before it emits `needs_activation` (links RP-01/RP-02).
