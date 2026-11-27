# Stage 3 — Best and worst conditions

This stage asks whether dry/level/stone-free upright corn and lodged/wet/rocky/stEEP conditions change what the header actually cuts, and whether the agent is told before committing. Evidence is `source-verified`; runtime **not re-probed**.

## Seven gates

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `harvest_field`, `get_field_status`, `get_observation`, `manage_work_windows` are single registrations. |
| Reachable | Pass | Phase/domain predicates allow field observation and harvest orders. |
| Executed | Pass | `workWindowGate` refuses untrafficable harvest unless `trafficOverride:true`; stone roll posts damage. |
| Effective | Partial | Wet/trafficable state gates the order and mud wear/fuel; lodging reaches yield but **not** header loss. |
| Observable + recoverable | Pass | Trafficability reason and work-window alerts are published; `resume_work_order` is the recovery path. |
| Settled + durable | Pass | Mud wear/fuel and stone damage post to ledger and persist on orders/machines. |
| Repeatable + economical | Not verifiable | No fixed-seed probe; no header-specific condition-response measurement. |

## Evidence matrix

| Claim | Public tool / exact schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Source symbols (file:line) | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Wet ground gates harvest | `harvest_field` `trafficOverride?:boolean` | `fieldWorkToolEntries` | `createOperationWorkOrder` → `workWindowGate` | pauses/refuses order | scheduler honors `trafficOverride` and prices mud wear/fuel | `order.effectData.trafficOverride`, `field.trafficable` | `trafficabilityReason`, work-window alert | mud wear + fuel ledger | `registry-work-orders.ts:214-235`; `weather.ts#workWindowAlerts`; `observe-views.ts:1324,1422`; `scheduler/work-orders.ts#WorkOrderEffectData` | source-verified |
| Stones / rock ingestion | `harvest_field` `rockTrapEngaged?` | same | `rockIngestionOutcome` in crop completion | `applyHarvestDowntime`, repair ledger post | machinery tick wear | `field.stoneLoad`, `machine.readyTick` | notice in harvest report | `repairs`/`cash` post | `harvest.ts#rockIngestionOutcome:343-354`; `crop-completion.ts:1003-1019,1305-1347` | source-verified |
| Lodging / down corn | no header-loss argument | same | `lodgingStressFactor` affects yield only | no header loss term | agronomy tick uses lodging for yield | `stand` quality | no lodging readout in `buildObservation` | none | `yield.ts:167-171,356`; `harvest.ts#combineLossFromSettings:189-239` | source-verified |
| Weather → loss Math | `harvest_field` `groundSpeedKph`, concave, fan | same | `combineLossFromSettings(effectData, price)` | bushels lost from lot | `applyCombineLoss` tick pass | lot `rotorLossPct`, `crackedGrainPct` | `COMBINE_SETTINGS_LOSS` notice | lot value haircut | `crop-completion.ts:995-999,1191-1196`; `machinery-system.ts:736-819` | source-verified |

## Full trace

1. **Public tool / schema.** `harvest_field` declares headerId, combine-setting and `trafficOverride` options in its description (`registry/field-work.ts:380`); generated closed schema via fallback keys; frost override via `frostOverride`/`forecastMinC` (`registry-work-order-harvest.ts:235-273`).
2. **Registration / availability.** Single `harvest_field` entry; phase `*`; no domain prerequisite.
3. **Dispatcher.** `invokeToolCore` validates args and phase (`:1154-1180`).
4. **Handler.** `createHarvestWorkOrder` runs the work-window gate with `field.trafficable || trafficOverride` (`registry-work-orders.ts:214-235`) and frost gate (`registry-work-order-harvest.ts:248-273`).
5. **Engine mutation.** Weather/mud wear context is built in the machinery tick (`machinery-system.ts:168-202`); rock ingestion outcome and stone damage are applied at completion (`crop-completion.ts:1003-1019,1305-1347`); settings loss is priced at completion (`:995-999`).
6. **Scheduler / Night.** `runScheduler` and machinery tick consume the trafficable/override seam (`scheduler/index.ts`, `machinery-system.ts`); `advanceWorkWindowNight` caches flags (`weather.ts#advanceWorkWindowNight`).
7. **Persisted state + invariants.** `field.trafficable`, `stand.cumulativeQuality`, `effectData.trafficOverride`, lot loss stamps; `assertStateInvariants` validates bounds.
8. **Observation / alert.** `buildObservation` exposes `trafficable`, `trafficabilityReason`, work-window statuses and machine breakdown/hold alerts (`observe-views.ts:1282,1324,1422,2068-2099`); no lodging-specific alert.
9. **Ledger / NAV.** Stone/rock repair posts `repairs`/`cash`; mud wear/fuel posted by scheduler; lot value is reduced through inventory → NAV.
10. **Evidence class.** Source-verified; no runtime probe.

## Finding links

F-10 (lodging/wet/stone do not reach header loss; no lodging readout). See `findings-and-fixes.md`.

**Stage verdict: Partially functional.**
