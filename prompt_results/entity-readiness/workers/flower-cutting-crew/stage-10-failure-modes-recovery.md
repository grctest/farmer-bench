# Stage 10 — Failure modes and recovery

**Status: Partially functional** (source-verified only).

Most guards are specific, non-destructive and disclose an enabling tool. One
failure path is wrongly refused (owner operator), and one recovery path
silently completes without a booking (owner-crew fallback).

## Evidence matrix

| Guard | Code | Enabling tool | State after | Evidence |
|---|---|---|---|---|
| No employed worker | `WORKER_NOT_EMPLOYED` | `hire_worker` | unchanged; notice; stand intact | source-verified |
| Missing cut gloves | `PPE_REQUIRED` | `buy_ppe` | unchanged; stand intact | source-verified |
| Over-shift hours | `OPERATOR_EXHAUSTED` | `hire_worker` | refused, stand intact | source-verified |
| No published rate | `PREREQUISITE` | — | refused, stand intact | source-verified |
| No cooler | `COOLING_REQUIRED` | `build_structure` / `repair_structure` | order requeued, stand intact | source-verified |
| No harvest implement | `IMPLEMENT_INCOMPATIBLE` | `configure_machine` | refused | source-verified |
| Unqualified hand | specialty refusal | `hire_worker` | refused | source-verified |
| Owner operator | `WORKER_NOT_EMPLOYED` | (wrongly) | refused | source-verified |

## Trace

- `postFlowerCutLabour` returns `{ state, reason, code, enablingTool }` on each
  refusal; `applyFlowerHarvestCompletion` turns it into a `NOTICE-<code>-...`
  notice and returns the state unchanged (no lot minted).
- Cooler refusal returns the order to `queued` with `pausedReason
  COOLING_REQUIRED` and a notice.
- **Owner path bug:** `operatorQualifiedForOperation` accepts `'W-owner'` for
  `harvest` (fatigue < 90), but the completion path passes `workerId =
  order.operatorId` (`'W-owner'`) into `postFlowerCutLabour`, which finds no
  `WorkerState` and refuses `WORKER_NOT_EMPLOYED`. `ownerCrewFallback` only
  fires when `order.operatorId` is null/undefined, so a bound owner is refused
  after the scheduler has already accepted them.
- **Owner-crew fallback hole:** when `order.operatorId` is null and a hired
  crew exists and cut gloves are stocked, `ownerCrewFallback` lets the cut
  settle with **no `flowerCutLabour` posting**, i.e. no hours and no wage booked;
  the lot is still minted and `bookedHours` is derived from
  `flowerCutHoursForAcres` for the value factor. This path can harvest without
  any cost/hours record.

## Findings

- FCC-12 (Medium): bound owner operator black-holes a flower cut with
  `WORKER_NOT_EMPLOYED` contrary to `operatorQualifiedForOperation`.
- FCC-13 (High): the `ownerCrewFallback` path settles a cut with zero booked
  hours and zero labour cost (a free cut).

## Fix (exact)

- In `postFlowerCutLabour`, accept the owner id (`ORG_OWNER_ID`) as a valid
  cutter when the owner is the bound operator (record owner hours instead of a
  wage), or have `operatorQualifiedForOperation` refuse `'W-owner'` for
  `harvest` consistently.
- Remove or price the `ownerCrewFallback` branch in
  `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`: if it
  is kept, it must write a `flowerCutLabour` posting (or an owner-hours record)
  and assert `hours > 0`.

## Regression scenarios

- **Positive:** all six refusals return unchanged state + specific code +
  enabling tool; `assertStateInvariants` holds after each.
- **Negative:** a cut with `ownerCrewFallback` must not settle while
  `flowerCutLabour` is still empty; a bound owner must either settle with
  recorded owner hours or be refused before dispatch.
