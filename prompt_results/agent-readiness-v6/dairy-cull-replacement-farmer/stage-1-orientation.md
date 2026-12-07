# Stage 1 - Orientation

Does the agent see age, production, condition, SCC, cull class/value, empty stalls, replacement due and slot capacity before deciding?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `get_herd_status`, `get_genetics`, `get_observation`, `get_processor_queue` are registered foundation/market reads |
| Reachable | Pass | reads available in the opening state, no phase lock |
| Executed | Pass | handlers are live engine readers, not placeholders |
| Effective | Pass (with caveat) | reads are derived from persisted herd state |
| Observable/recoverable | Pass | status is the observation path itself |
| Settled/durable | n/a | read-only |
| Repeatable | Pass | paginated, deterministic reads |

## Trace

- **Tool/schema:** `get_herd_status` accepts `herdId`, `detail`, `cursor`, `limit`; `get_processor_queue` reads the processor delivery queue and remaining slot capacity.
- **Registration/availability:** `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` maps `PLACEHOLDER_TOOLS` through `invokeE2` to live engine readers; entries are not marked `placeholder: true`. Paginated herd detail is capped at 25 rows per call (`foundation.ts` returns `BATCH_TOO_LARGE` above that).
- **Handler:** `src/farmbench/tools/registry/foundation.ts` `get_herd_status` -> `herdStatus(...)`; `get_processor_queue` -> processor queue reader; `get_livestock_movements` -> `movementReport`/`movementPage`.
- **Engine mutation:** none (read-only).
- **Scheduler/Night caller:** n/a.
- **Persisted state/invariants:** reads `HerdState` (head, health, condition, SCC, dairy lactation), `state.livestock`, movement rows and processor slot ledger; `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` validates the same state.
- **Observation/alert:** `src/farmbench/engine/observe.ts#buildObservation` publishes herd and processor views; `src/farmbench/engine/observe-views.ts` projects them.
- **Ledger/NAV:** `get_herd_status` reports ledger-derived care ages/neglect (`src/farmbench/engine/care.ts#careStatus`); NAV is not mutated.
- **Source symbols:** `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/livestock-movements.ts#movementReport`, `#movementPage`; `src/farmbench/engine/dairy-operations.ts#lactationCurveFraction`, `#dailyMilkKg`.
- **Evidence class:** source-verified.

## Assessment

Orientation is supported: herd status, care ages, movement pages and processor queue are all exposed as derived reads. The only caveat is pagination (25-row herd detail, 50-row movement page), which is an intentional payload bound rather than hidden state.
