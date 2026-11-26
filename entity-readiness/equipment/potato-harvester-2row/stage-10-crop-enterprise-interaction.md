# Stage 10 — Interaction with the crop and enterprise served

**Stage verdict:** Partially functional (`PH2-005`, `PH2-010`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `17`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `potatoCureOutcome` grades from persisted soil temperature, delay, blight pressure and cumulative quality | `engine/crop-quality.ts#potatoCureOutcome:89-129`, called by `#harvestQualityOverlay:376-410` (`:389-409`); `engine/crop-completion.ts:905-912` | `source-verified` | Effective | Pass |
| `potatoBlightQuality` consumes growing-field disease pressure | `engine/crop-quality.ts#potatoBlightQuality:75-78`; live at `engine/agronomy.ts:1003` | `source-verified` | Effective | Pass |
| Stone load produces a real grade/quantity haircut and a cash bill | `engine/crop-completion.ts:915-949,1003-1019,1305-1347`; `engine/soil-grading.ts#stoneBruiseDockagePct:179`, `#stoneQualityFactor:162-169` | `source-verified` | Effective | Partial — `PH2-005` (no condition/hazard change) |
| Frost override stamps quality risk; disease timing downgrades to `sample`/`US No. 2` | `tools/registry-work-order-harvest.ts:232-303`; `crop-completion.ts:1059-1069` | `source-verified` | Effective | Pass |
| Lot and `storageQuality` survive `runTick` into sale and decay nightly | `crop-completion.ts:1234-1240` (attaches `storageQuality`), `:1349` (inventory append); `engine/agronomy.ts:1362-1367` calls `engine/crop-quality.ts#advanceStoredCropQuality:465-506` | `source-verified` | Durable | Pass |
| `buildObservation` reports cure status / grade risk and the next enabling tool | `engine/observe-views.ts:1282-1324` exposes `stoneLoad`/trafficability only; no cure or grade-risk field; `potatoCureOutcome.storageLossPctPer30Days` (`crop-quality.ts:85,116,127`) has no consumer (shrink recomputed inline at `:480-483`) | `source-verified` | Observable | **Fail — `PH2-010` (Medium)** |

## Full end-to-end trace

- **Public tool / exact schema:** `harvest_field` (`frostOverride`, `forecastMinC`, `trafficOverride` in generated schema), `store_root_crop`, `sell_spot`, `get_observation` / `get_field_status`.
- **Registration / availability predicate:** `fieldWorkToolEntries`, `storageToolEntries`, `marketsToolEntries`, `observeToolEntries`; all provider-visible; no harvester-specific predicate.
- **Handler:** `createHarvestWorkOrder` sets `effectData.kind='harvest_crop'` with `cropId` from the field stand; scheduler completion calls `applyCropWorkOrderCompletion` (`scheduler/index.ts:1673-1689`).
- **Engine mutation:** field stand cleared and history updated; inventory lot `L-<orderId>` minted with grade, `storageQuality`, `harvestReport`; stone cash bill posted; machine `readyTick` written (ineffective, `PH2-005`).
- **Scheduler / Night caller:** completion on scheduler tick; `advanceStoredCropQuality` on night agronomy tick; score reads lots at terminal.
- **Persisted state + invariants:** lot quantity/value are safe integers (`harvest.ts:434-459`); grade in emitted table; `assertStateInvariants` at tick boundary.
- **Observation / alert:** frost injury, mud-hours and stone-load readouts; **no cure grade-risk alert**; breakdown/queued-order enabling tools are disclosed.
- **Ledger / NAV settlement:** lot value = `base_price × settledValueFactor` where potato factor includes cure storability, soil grading (stone), disease timing and worker skill (`crop-completion.ts:1138-1184`); cash posted for stone damage.
- **Callers / rollback / duplicates / units:** crop catalog required; missing catalog fails settlement closed via `failCropSettlement` (`scheduler/index.ts:1665-1671`); no runtime probe.

## Finding references

- `PH2-005` — stone damage/downtime not persisted to machine state (High).
- `PH2-010` — cure/grade risk not observable and `storageLossPctPer30Days` unused (Medium).
- `PH2-006` — storage capacity bypassed at lot creation (Medium; stage 6).
