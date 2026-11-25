# Step 2 — Choose seams

Seams follow the documented architecture (`lat.md/architecture.md:11`: catalog → engine → tools/runner → providers/season) rather than arbitrary line cuts. Shared primitives go to dependency-free leaves named in `lat.md/design-decisions.md:59`.

## 2.1 Rules a split must obey

1. **Public API identity.** `src/farmbench/public/ops-runner.ts:51-63` re-exports nine `dispatcher.ts` names; `src/farmbench/api-manifest.json` pins 1,007 runtime exports; `bun run api:barrels` compares root/engine/ops sets. Moved symbols must stay reachable through their original module path.
2. **Cycle-free graph.** `scripts/check-import-cycles.ts` rejects runtime cycles (type-only edges allowed). A leaf may import a hub only if that direction already exists; otherwise use a context parameter or a dependency-free leaf (`lat.md/design-decisions.md:59`).
3. **Architecture direction.** `scripts/check-architecture.ts` forbids engine → tools/runner/observe/persistence. New engine leaves must import only engine/core/catalog.
4. **No orphan modules.** `scripts/check-orphan-modules.ts:60-79` requires a non-barrel consumer for every engine/tools/runner/providers/season file. Every new leaf must be imported by its hub.
5. **Function cap.** `scripts/check-function-length.ts:5` allows 800 lines per function with no exception. Moving code must not fold a large helper into an already-large function.
6. **Backlinks.** `// @lat:` comments must be placed next to the symbol they document; `lat check` enforces spec coverage.

## 2.2 Seams by file

### Engine (catalog → engine direction preserved)

| File | Seam | Destination |
|---|---|---|
| `observe-views.ts` | Constants (`:3-12`) | `engine/observe-views-constants.ts` (dependency-free) |
| | Sales slices `SALES_SLICE_PRUNE_ORDER`, `boundSalesSlices`, `grainStorageView`, `buildSalesObservationSlices` (`:216-828`) | `engine/observe-views-sales.ts` |
| | Freeze helper + `buildObservationContext` (`:831-1666`) | `engine/observe-views-context.ts` |
| | `buildObservationTail` (`:1668-2088`) | `engine/observe-views-tail.ts` (imports sales leaf; `import type` context result) |
| `scheduler/index.ts` | Cert/skill constants + `slipForOperator`, `operatorQualifiedForOperation`, `isHaulOperation`, `boundTruckSlots`, `observedConditionsForOrder` (`:137-333`) | `engine/scheduler/qualification.ts` |
| | `runScheduler` + `failCropSettlement` (`:99-122, :343-839`) | keep in hub (core coordinator per `scheduler/README.md:7`) |
| | `preemptQueuedOrder`, `resumeWeatherPausedOrders`, `applyResumeDecisionPlan` (`:858-894, :897-1107, :1205-1249`) | `engine/scheduler/resume-policy.ts` |
| | `postWorkOrderCosts` (`:1155-1197`) | `engine/scheduler/cost-posting.ts` |
| | `createSchedulerSystem` (`:1259-1632`) + `SchedulerSystemOptions` | keep in hub (tick wiring) |
| `weather.ts` | Daily/wet chain (`:56-404`) | `engine/weather-daily.ts` |
| | Humidity + validation + forecast (`:413-581`) | `engine/weather-forecast.ts` |
| | Field weather + climate regimes (`:584-1072`) | `engine/weather-climate.ts` |
| | Frost/hail/drift (`:1067-1271`) | `engine/weather-hazards.ts` |
| | Forecast intervals + coverage (`:1279-1395`) | `engine/weather-intervals.ts` |
| | `applyClimateRegimeState`, `weatherForRunDay`, solar anchor (`:1373-1526`) | keep in hub |
| `crop-completion.ts` | Variety/establishment helpers (`:114-423`) | `engine/crop-establishment.ts` |
| | `applyPlantCompletion` (`:435-737`) | `engine/crop-plant-completion.ts` |
| | `applyHarvestCompletion` (`:740-1341`) | `engine/crop-harvest-completion.ts` |
| | Dispatcher + `advanceFieldCrop` (`:1344-1507`) | keep in hub |

### Tools (per-group registry pattern; no engine→tools inversion)

| File | Seam | Destination |
|---|---|---|
| `finance.ts` | 20 tools grouped lending/upkeep/cash-outlook/co-op/income (exact names in step 3) | `finance-lending.ts`, `finance-upkeep.ts`, `finance-outlook.ts`, `finance-coop.ts`, `finance-income.ts` |
| `advanced-systems.ts` | negotiation, options, forward contracts, ecosystem, read-outs | `advanced-systems-options.ts`, `-forward.ts`, `-ecosystem.ts`, `-readouts.ts` (negotiation leaf already exists) |
| `registry-livestock.ts` | feed / collect / water / sell handlers | `registry-livestock-{feed,collect,water,sell}.ts` + `registry-livestock-collect-helpers.ts` |
| `registry-work-orders.ts` | fertilizer, spray, irrigation/winterise | `registry-work-order-{fertilizer,spray,irrigation}.ts`; keep both hub builders (documented direction constraint at `:69-70`) |
| `machinery.ts` | Split the 8-tool array by acquisition / maintenance+lease / contractor | `registry-machinery-acquisition.ts`, `-maintenance.ts`, `-contractor.ts` |

### Runner, validity, catalog

| File | Seam | Destination |
|---|---|---|
| `dispatcher.ts` | Types (`:221-352`), envelope guards (`:334-352`), session lifecycle (`:355-578`), invocation (`:584-1648`) | `dispatcher-types.ts` (leaf), `dispatcher-envelope.ts`, `dispatcher-session.ts`, `dispatcher-invoke.ts`; hub re-exports all |
| `calibration.ts` | Band taxonomy+rows, band ops, deviations, evidence, revenue sweep | `calibration-bands-core.ts`, `calibration-band-ops.ts`, `calibration-deviations.ts`, `calibration-evidence.ts`, `calibration-revenue.ts` |
| `source-register.ts` | Types, `SOURCE_REGISTER` data by `owner`, required IDs, validators | `source-register-types.ts`, `source-register-data-*.ts`, `source-register-required.ts` |

## 2.3 Established leaves to reuse (do not duplicate)

- `engine/lease-shared.ts`, `engine/livestock-constants.ts`, `engine/labour-ramp.ts`, `engine/compliance-constants.ts`, `engine/system-seed.ts`, `tools/registry/info-common.ts` (`lat.md/design-decisions.md:59`).
- Partial splits already in place and to preserve: `tools/registry/finance-{tax,filings,credit}.ts`, `tools/registry/advanced-systems-negotiation.ts`, `tools/registry/machinery-{configure,repair,logistics,auction}.ts`, `tools/registry-work-order-{planting,harvest,lime,forage,activation,zones}.ts`, `validity/calibration-bands-late.ts`, `validity/calibration-coverage.ts`, `engine/observe-alerts.ts`, `engine/scheduler/{capacity,carry-over,work-orders,zone-commit}.ts`.

## 2.4 Why one naive seam is forbidden

`tools/registry-work-orders.ts:69-70` states `createZonedTerminateWorkOrder` is hub-owned because the split leaf imports hub primitives; `lat.md/tool-plumbing.md:35` repeats it. Extracting that builder (or `createOperationWorkOrder`, imported by five leaves) would invert the import direction and fail `bun run cycles`. This is the one file where the largest responsibility is intentionally **not** extractable.
