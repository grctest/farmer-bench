# Stage 07 — Observation and alerts

## Stage verdict

**Pass with Low drift.** `get_postharvest_status`, `buildObservation.postharvest` and `postharvestAlerts` disclose lines, daily capacity, processed mass, graded lots, age, shelf life, spoilage and the next enabling tool. Two readout paths ignore structure condition, and the shelf-life alert boundary is one day later than the engine expiry gate.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Exposed | Status tool entry | `get_postharvest_status` at `crop-animal-expansion.ts:140`, domain `field_work`, phase `*`, no prerequisite | source-verified |
| Exposed | Observation projection | `buildObservation` carries `postharvest` (`observe.ts:4839-4867, 6546`) built by `observe-views.ts:8622-8680` | source-verified |
| Exposed | Alerts included | `...postharvestAlerts(state)` merged into the alert list at `observe-views.ts:7638`; function at `observe-alerts.ts:2803` | source-verified |
| Reachable | Every phase and state | `get_postharvest_status` is phase `*`; `buildObservation` runs on every observation; `postharvestAlerts` returns `[]` when no seam exists (`observe-alerts.ts:2804-2807`) | source-verified |
| Executed | Reads persisted seam and lots | Status reads `state.extendedSystems.postharvest` and `state.inventory` (`crop-animal-expansion.ts:147-179`); alert reads the same seam (`observe-alerts.ts:2808-2845`) | source-verified |
| Effective | Capacity disclosed | `capacityRemainingKgByLine` per line (`crop-animal-expansion.ts:158-166`); observation `remainingKg` (`observe-views.ts:8635-8647`); alert when `used >= capacity` (`observe-alerts.ts:2808-2818`) | source-verified |
| Effective | Age/shelf life/spoilage disclosed | `gradedLots[].gradeAgeDays`, `shelfLifeDays`, `spoiled`, `enablingTool` (`crop-animal-expansion.ts:167-179`; `observe-views.ts:8648-8680`) | source-verified |
| Effective | Next enabling tool disclosed | `process_harvest_lot` for capacity (`observe-alerts.ts:2816-2817`), `dispose_expired_finished_good` for spoiled lots, `sell_direct` for near-expiry lots (`observe-alerts.ts:2841-2844`) | source-verified |
| Effective | Alert uses the real capacity authority | **No.** The capacity alert and both status readouts use `POSTHARVEST_LINES[line.kind].capacityKgPerDay`; `processHarvestLot` uses `capacityKgPerDay * conditionPct / 100` (`postharvest.ts:596-606`). A worn line can therefore hit real capacity before any alert fires, and the reported `remainingKg` overstates available capacity. | source-verified |
| Effective | Alert uses the real expiry authority | **Partial.** `postharvestAlerts` fires when `ageDays > shelfLife` (`observe-alerts.ts:2835`); the engine gate `gradedLotExpired` fires when `nowDay >= expiryDay`, i.e. `ageDays >= shelfLife` (`value-added-processing.ts:451-465`). On the expiry day before Night the sale gate blocks the lot while no alert appears. | source-verified |
| Observable | Readout exposes batch grain/grade | Status and observation include grade, pre-processing grade, age and value; no line condition readout | source-verified |
| Settled / durable | Observation is read-only | No mutation in `get_postharvest_status`, `postharvestAlerts`, or the view builder; `buildObservation` is a pure read | source-verified |

## End-to-end trace

| Trace point | Exact source |
|---|---|
| Public tools | `get_postharvest_status` (`crop-animal-expansion.ts:140`), `get_observation` (`observe.ts`), `get_inventory`, `get_notices` |
| Schema | Read tools; `get_postharvest_status` provider schema is read-only and carries only identity/filter fields (`action`, paging, `lineId`) |
| Registration / availability | `field_work`, phase `*`; no prerequisite; one entry, provider-visible |
| Handler | `crop-animal-expansion.ts:144-180` |
| Engine mutation | None |
| Scheduler / Night | `postharvestAlerts` reads the state left by `advancePostharvestNight` (`labor-system.ts:567`) |
| Persisted state | `extendedSystems.postharvest`, `inventory[].graded*`, `postharvest.processedKg` |
| Invariants | `state/invariants-extra.ts:168-191, 2619-2710` |
| Observation / alert | `observe-views.ts:8622, 7638`; `observe-alerts.ts:2803`; `observe.ts:4839, 6546` |
| Ledger / NAV | Read-only; NAV unchanged by observation |
| Exact symbols | `postharvestAlerts` (`observe-alerts.ts:2803`), `postharvestView` (`observe-views.ts:8622`), `get_postharvest_status` (`crop-animal-expansion.ts:140`) |

## Findings attached to this stage

- **F-07 (Low):** capacity readouts and alerts ignore structure condition; expiry alert uses `>` while the gate uses `>=`. Fix: read one shared `postharvestLineCapacity(profile, structureCondition)` helper and call `gradedLotExpired` in the alert.
- **F-08 (Low):** `PostharvestLineState.conditionPct` is initialized at 100 and read only as a fallback; the live wear is on the matching structure row (`postharvest.ts:518-525`; `finance/structure-wear-night.ts`). The line field is dead state and `get_postharvest_status` never exposes the live condition. Fix: drop the duplicate field or mirror the structure condition; add `conditionPct` to the status rows.

