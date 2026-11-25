# Stage 1 — Orientation

## Stage verdict

Partially functional. `get_herd_status`, `get_genetics`, `get_observation` and `get_processor_queue` expose age, production, condition, SCC, cull class/value, stall occupancy, replacement due and slot calendars; runtime confirmation was not performed (source-verified; runtime not re-probed).

## Scope

Verify `get_herd_status`, `get_genetics`, `get_observation` and `get_processor_queue`: age, production, condition, SCC, cull class/value, empty stalls, replacement due and slot capacity.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_herd_status` (`foundation.ts#foundationToolEntries`), `get_genetics` (`advanced-systems.ts#geneticsTool`:1665-1676), `get_observation` (`observe.ts:259`), `get_processor_queue` (`markets.ts:1272-1282`), all phase `*` read-only. | source-verified |
| Provider schema / fallback / aliases | `get_herd_status` admits `herdId`/`detail`/`cursor`/`limit`; `get_processor_queue` generated fallback exposes `dailyCapacityHead`/`horizonDays` only as advisory inputs. | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs`; read-only views do not mutate state. | source-verified |
| Handler | `foundation.ts#herdStatus` publishes head, `avgWeightKg`, `weightEstimated`, condition, SCC, lactation, `standstill`, `housing.occupancyHead/capacityHead`, `rebreedingPressure`; `manageProcessorQueue` (:72-107) reports slots/usage. | source-verified |
| Engine mutation | None for reads. | source-verified |
| Scheduler / Night caller | Slot usage persists on `extendedSystems.processorDeliveryUsage`; fertility/turnover fields written Nightly by `livestock-tick.ts`. | source-verified |
| Persisted state / invariants | `HerdState`, `SalesCullObservation` via `src/farmbench/engine/observe.ts#SalesCullObservation`; `assertStateInvariants`. | source-verified |
| Observation | `buildObservation` plus `observe-views.ts`; `get_processor_queue` returns `accepted`/`queued`/`usedToday`/`remainingToday`. | source-verified |
| Ledger / NAV / scoring | Read-only; cull receipts and herd value settle through `scoreFarmRun`. | source-verified |

## Positive path

An agent sees a low-value, late-lactation, high-SCC herd, an open housing slot, a replacement due signal and today's remaining processor slots before committing a cull.

## Negative / guard path

Unknown herd yields empty status; a queue beyond capacity returns `queued` slots with `overflow` rather than silently accepting head.

## Citations

`src/farmbench/tools/registry/foundation.ts:250-509`; `src/farmbench/tools/registry/advanced-systems.ts:1665-1676`; `src/farmbench/tools/registry/markets.ts:1272-1282`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageProcessorQueue` (:72-107).

## Stage findings

- **DC-03 — Medium (stage 5):** `get_processor_queue` accepts caller `dailyCapacityHead` and reports a projection, not the capacity used by delivery handlers.
