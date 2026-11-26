# Stage 3 — Best and worst conditions

**Verdict:** Partially functional. Wet ground, stone, moisture and weather reach gates/settlement; lodging and "tangled/weedy" condition change yield quality but do not reach the header loss function.

## Persona basis
Seed none executed (runtime not re-probed); `standard`; opening `standard`; 365-day horizon. Evidence: source-verified.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + schema | `harvest_field` (`tools/registry/field-work.ts:375`, handler `tools/registry-work-order-harvest.ts`); schema keys `field_id/fieldId`, `headerId`, `trafficOverride`, `groundSpeedKph`, `cylinderConcaveMm`, `fanRpm`, `forecastMinC`, `frostOverride`, `implementWidthM`, `speedKmh` (`input-schema-fallbacks.json#harvest_field`) | source-verified |
| Registration / availability | `fieldWorkToolEntries` domain `field_work`, phase `M/A/E`; `TOOL_REGISTRY` unique; `availableToolsForState` phase filter (`tools/registry.ts:498-517`) | source-verified |
| Handler | trafficability gate `FIELD_NOT_TRAFFICABLE` (`registry-work-order-harvest.ts:76-90`); work-window gate (`registry-work-orders.ts:214-235`); frost gate (`:232-273`); header scope gate (`:110-140`); settings bounds (`:181-219`) | source-verified |
| Engine mutation | `engine/crop-completion.ts#applyHarvestWorkOrderCompletion`: `combineLossFromSettings` (`:995-999`), stone dockage + `rockIngestionOutcome` (`:1003-1019`), moisture/test-weight/grade (`:1148-1185`), `harvestToInventory` (`:1152-1214`) | source-verified |
| Scheduler / Night caller | `engine/scheduler/index.ts#createSchedulerSystem` runs orders; `engine/machinery-system.ts#applyCombineLoss` tick pass (`:736-810`); weather via `engine/weather.ts#dailyWeather` and `engine/work-windows.ts#assessWorkWindow` | source-verified |
| Persisted state + invariants | lot carries `moisturePct`, `grade`, `testWeight`, `combineLossApplied`, `harvestReport` (`crop-completion.ts:1152-1214`); machine `mudWorkHours`/`weatherWearDeltaPct` (`machinery.ts:189-196`); field `stoneLoad`/`trafficable` | source-verified |
| Observation / alert | `FieldObservation.trafficable`/`trafficabilityReason` (`engine/observe.ts:512,533`); work-window alerts (`engine/work-windows.ts#workWindowAlerts` → `buildObservation`); mud-work alert (`engine/observe-alerts.ts:940-947`); cold/wet notices | source-verified |
| Ledger / NAV settlement | value per unit derived from `crop.base_price * settledValueFactor` (`crop-completion.ts:1182-1184`); rock damage debited via machinery path; graded lot priced at sale (`engine/market-sale-paths.ts`) | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Dry, level, stone-free, standing stand at ≤8 kph cuts with less loss than ruined conditions | settings loss `harvest.ts#combineLossFromSettings:189-239` (speed>7 penalty `:212-218`); stone `rockIngestionOutcome` (`harvest.ts:343-354`, caller `crop-completion.ts:1003-1019`); moisture grade (`harvest.ts:harvestGrade`, `crop-completion.ts:1174-1181`) | source-verified | Effective | PARTIAL — differential exists for speed/stone/moisture, but 8 kph is not an enforced ceiling (2–12 accepted, F-03). |
| Weather/trafficability reaches work-order gate | `workWindowGate` (`registry-work-orders.ts:214-235`), `isTrafficable` soil gate (`engine/soil.ts`), `FIELD_NOT_TRAFFICABLE` (`registry-work-order-harvest.ts:76-90`) | source-verified | Reachable / Executed | PASS |
| Lodging reaches `combineLossFromSettings`/`applyCombineLoss` | lodging only via `yield.ts#lodgingStressFactor:167-171` and `agronomy.ts:1004-1077` (yield quality); `combineLossFromSettings` input has only settings (`harvest.ts:189-190`); no lodging field in `WorkOrderEffectData` harvest branch | source-verified | Effective | **FAIL (F-10)** — no header-specific lodging/tangling loss. |
| `buildObservation` warns too wet / too lodged before committing | `trafficable`/`trafficabilityReason` present (`observe.ts:512,533`); no lodging observation field found (`grep 'lodg' observe.ts` empty) | source-verified | Observable | PARTIAL — wet/trafficability yes, lodged no (F-10). |
| Header performs differently in perfect vs ruined conditions | stone/rock, moisture, speed, mud wear provide some differential | source-verified | Effective | PARTIAL |

## Gate summary
Exposed PASS · Reachable PASS · Executed PASS · Effective PARTIAL (F-03/F-10) · Observable PARTIAL (F-10) · Settled PASS · Repeatable PARTIAL.

## Findings
F-03 (High), F-10 (Medium). See `findings-and-fixes.md`.
