# Stage 1 — Orientation

## Stage verdict

Partially functional. `get_observation`, `get_herd_status`, `get_processor_queue`, `get_livestock_movements` and `manage_markets action=weight` are registered and disclose sale-ready head, standstill/withdrawal clocks, processor slots, movements and weight advice; runtime confirmation was not performed (source-verified; runtime not re-probed).

## Scope

Verify the agent can discover sale-ready head, withdrawal/quarantine/standstill clocks, remaining processor capacity, transport welfare and weight-class timing before committing stock.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_observation` (`observe.ts:259`), `get_herd_status` (`foundation.ts#foundationToolEntries`), `get_processor_queue` (`markets.ts:1272-1282`), `get_livestock_movements` (`foundation.ts:106-112`), `manage_markets` (`market-rhythm.ts#marketRhythmToolEntries`), all phase `*` or `M/A/E`, read-only entries. | source-verified |
| Provider schema / fallback / aliases | `manage_markets` fallback admits `action`, `species`, `weightKg`, `crop`; `get_processor_queue` fallback admits `dailyCapacityHead`/`horizonDays` as advisory inputs. | source-verified |
| Dispatcher validation | `validateToolArgs`; bad species/weight action returns `VALIDATION_ERROR` without mutation. | source-verified |
| Handler | `foundation.ts#herdStatus` exposes head, weight, health, standstill, withdrawal and `processorPickupRisk`; `manageProcessorQueue` returns `accepted`/`queued`/`usedToday`. | source-verified |
| Engine mutation | None for reads. | source-verified |
| Scheduler / Night caller | Gate clocks advance in `src/farmbench/engine/labor-system.ts#runNightDomainPasses`; slot usage persists per day. | source-verified |
| Persisted state / invariants | Movement records, treatments, scheduled processing items; `assertStateInvariants` validates scheduled and ledger state. | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` plus `observe-views.ts` projects slots, gate clocks and notices. | source-verified |
| Ledger / NAV / scoring | Read-only; realized routes post through stages 2/3/6. | source-verified |

## Positive path

Before committing stock, an agent reads a herd's standstill/withdrawal clocks, remaining slots and a weight-class recommendation naming the target-weight window.

## Negative / guard path

A blocked herd shows `WITHDRAWAL_ACTIVE`/standstill in status; a full slot calendar returns `overflow` rather than silent acceptance.

## Citations

`src/farmbench/tools/registry/foundation.ts:250-509,106-112`; `src/farmbench/tools/registry/markets.ts:1272-1282`; `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageProcessorQueue` (:72-107).

## Stage findings

- **PA-02 — Medium (stage 2):** `get_processor_queue` reports a projected capacity from a caller value, not the state-derived allocation used by delivery handlers.
