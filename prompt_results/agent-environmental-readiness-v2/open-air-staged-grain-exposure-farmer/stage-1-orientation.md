# Stage 1 - Orientation

Does the harvest readout expose staged-lot cover, moisture and hours before the Night pass?

**Verdict: Partially functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | Moisture and wet hours are on saleable-lot and storage reads; staged cover is absent. |
| Reachable | Yes | `get_observation` / sales slice and `get_storage_status` are registered read paths. |
| Executed | Read-only | No mutation in this stage. |
| Effective | Partial | The agent can see moisture and wet hours, but not whether a staged lot is covered. |
| Observable/recoverable | Partial | No cover action exists to recover an uncovered staged lot. |
| Settled/durable | N/A | Read-only. |
| Repeatable/economical | Yes | Observation reads are free relative to the Night loss. |

## Per-stage trace

- **Tool/schema:** `get_observation` returns the sales slice; `get_storage_status` returns `StorageObservation`.
- **Registration/availability:** read-only `observe` domain entries, phase `'*'` (`lat.md/tool-catalog.md:15`).
- **Handler:** `buildSalesObservationSlices` in `src/farmbench/engine/observe-views.ts:776`; `grainStorageView` in `src/farmbench/engine/observe-views-slices.ts:94`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** not applicable.
- **Persisted state/invariants:** harvest stamps `moisturePct` and, for wet grain, `wetHoldingHours`/`wetHoldingLimitHours` on the lot (`src/farmbench/engine/crop-completion-harvest.ts:1491`). There is no staged-cover field in `InventoryLotState`.
- **Observation/alert:** saleable lots publish `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, mycotoxin risk and sample-grade suspicion (`src/farmbench/engine/observe.ts:1597-1632`; `src/farmbench/engine/observe-views.ts:834-871`). Storage rows publish only lots with a `storageStructureId` (`src/farmbench/engine/observe-views-slices.ts:159-170`).
- **Ledger/NAV:** none in this stage.
- **Source symbols:** `src/farmbench/engine/observe.ts#SaleableLotObservation`; `src/farmbench/engine/observe-views-slices.ts#grainStorageView`; `src/farmbench/engine/crop-completion-harvest.ts` at line 1491.
- **Evidence class:** source-verified.

## What works

An agent can read harvest moisture and wet-holding hours for every saleable lot, and stored lots get a risk summary. That is enough to decide to bin or dry a wet lot.

## What is broken or missing

The orientation read has no staged-lot cover field, because no such state exists. It also has no rain forecast or exposure-rate readout for staged grain. `get_storage_status` does not list unstored staged lots at all, so the staged lot appears only in the sales slice. See finding `ENV72-L1`.
