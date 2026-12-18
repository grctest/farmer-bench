# Stage 2 — Establishment and block creation

**Result: fully functional.** All gates pass. Evidence class: **source-verified** (no runtime probe).

Gate summary: Exposed pass · Reachable pass · Executed pass · Effective pass · Observable pass · Settled pass (single ledger posting) · Repeatable pass (guards fail safely).

## Evidence matrix

| Dimension | Current source / exact symbol | Evidence class | Notes |
|---|---|---|---|
| Public tool / action + schema | `establish_perennial_block` (`tools/registry/perennial-blocks.ts:139-238`), order 146.6, domain `field_work`, phase `M/A/E`; closed schema with `anyOf` requiring one of `fieldId`/`field_id`, one of `cropId`/`crop`/`crop_id`, one of `trainingSystem`/`training_system`, plus `dry_run` | source-verified | All handler aliases admitted; `crop_id` alias resolved by `TOOL_ARG_ALIASES` |
| Registration / availability | `tools/registry.ts:89,159`; no `available`/`prerequisite` predicate; `availableToolsForSession` admits in `M/A/E` | source-verified | Single registration |
| Handler | `perennialBlockToolEntries[0].invoke` validates `isPerennialCropId(cropId) && isTrainingSystem(trainingSystem)`, applies `perennialCapacityGate(state,'establish')`, calls `establishBlock(state, fieldId, cropId, trainingSystem, state.clock)`, then charges owner hours on success | source-verified | Rejection returns original `state` |
| Engine mutation | `engine/perennial-blocks.ts#establishBlock` (`:398-509`) | source-verified | Pure function; returns new state on success |
| Scheduler / Night caller | None; synchronous action; owner-hour cap from `PERENNIAL_OWNER_HOURS.establish = 4` against `OWNER_OPERATOR_BANDS.maxHoursPerDay` via `perennialCapacityGate` | source-verified | No work order created; no queued activation needed |
| Persisted state / invariants | Block `{ cropId, trainingSystem, establishedYearIndex, establishedDay, cropLoadPct: targetCropLoadPct, yieldHistory: [] }`; structure `PERENNIAL-<fieldId>` condition 100, resale `perennialBlockValueCents`; `assertCropAnimalCareState` validates | source-verified | `establishedYearIndex`/`establishedDay` are clock-derived |
| Observation / alert | `get_perennial_status` reports block + structure salvage; `perennialBlockView` reports `ageYears`, `yearsToBearing` | source-verified | — |
| Ledger / NAV settlement | `postLedgerEntry` once: debit `equipment`, credit `cash`, amount `perennialBlockValueCents`; `finance.cashCents = accountBalanceCents(ledger,'cash')` | source-verified | One posting; no double count (equipment ledger account is not a NAV bucket) |
| Exact source symbols | `engine/perennial-blocks.ts#establishBlock`, `#perennialBlockValueCents`, `#blockStructureId`, `tools/registry/perennial-blocks.ts#PERENNIAL_OWNER_HOURS`, `#perennialCapacityGate`, `#chargePerennialHours` | source-verified | — |

## Complete trace and gate checks

Correct agent path: on an empty field in morning/afternoon/evening, `establish_perennial_block` with `fieldId`, `cropId: 'apple'`, `trainingSystem` (e.g. `open_center`). Handler validates ids, caps owner hours, then `establishBlock`:

1. Field exists (`UNKNOWN_FIELD` otherwise); profile exists and training system valid (`UNKNOWN_PRODUCT`).
2. `field.perennialBlock === undefined` (`PRECONDITION_FAILED` otherwise).
3. `lastPerennialHarvestYearIndex !== clock.yearIndex` and `lastPerennialRemovalYearIndex !== clock.yearIndex` (`PRECONDITION_FAILED`) — a block cannot be re-established and harvested twice in a year.
4. Field is not occupied by fish pond, annual `cropStand`, `enterpriseUse` or `energyUse` (`FIELD_OCCUPIED`).
5. `costCents = perennialBlockValueCents(field, cropId, trainingSystem) = max(1, round(acres × 1,800,000 × costFactor))`; cash ≥ cost (`INSUFFICIENT_FUNDS`).
6. Writes `establishedYearIndex = clock.yearIndex`, `establishedDay = clock.day`, `cropLoadPct = profile.targetCropLoadPct (65)`, `yieldHistory: []`; optionally an orchard-replant disease stamp from `orchardReplantSuccessorPressure`.
7. Posts one `equipment`/`cash` ledger entry and appends structure `{ id: 'PERENNIAL-<fieldId>', condition: 100, resaleValueCents: perennialBlockValueCents(...) }`.
8. Returns `data.fieldId`, `data.costCents`, `data.navAssetId`.

For apple: `PERENNIAL_RUN_HORIZON_YEARS = 1`; the block is a capital/NAV play and no in-year harvest follows (see stage 5).

Rollback: the engine is immutable/pure — every failure above returns `{ ok: false, code }` with no state, and the handler returns the original `state`. No ledger entry or structure is written on a failed call. Owner hours are charged only after a successful result.

## Failure modes specific to this stage

`UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED` (block present / same-year harvest or removal), `FIELD_OCCUPIED`, `INSUFFICIENT_FUNDS`, `OWNER_HOURS_EXCEEDED`, `UNKNOWN_TOOL`/`PHASE_NOT_ALLOWED`/`VALIDATION_ERROR` at the dispatcher. All are specific, non-destructive and recoverable by correcting the field, crop, training system, day or cash.
