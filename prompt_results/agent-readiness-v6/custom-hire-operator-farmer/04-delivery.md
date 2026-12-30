# 04 Delivery

## Context record

- Evidence re-derived: 2026-12-28 (source-only).
- Seed: not re-probed; code default `farmbench`; shipped persona seed `scenario-custom-hire-operator`.
- Ruleset: `realism_v1`.
- Opening scenario: `custom-hire-operator-year` (`runner/scenario-library.ts:93-101`).
- Horizon: 365 days × 4 phases.
- Evidence classes: **source-verified**.

## What executes when a custom job is accepted

`acceptCustomJob` (`engine/custom-job-market.ts:498`) performs its field effect **synchronously inside the tool call**, not through the scheduler or a Night pass.

`customJobFieldEffect` (`:220`) does the following for a field-service offer:

1. Resolves `service = FIELD_SERVICE_CONTRACTOR[offer.service]` (`:227`) — `till`, `combine_harvest`, `spraying`.
2. Looks up `const field = state.fields.find(f => f.id === offer.fieldId)` — **the operator's own field** (`offer.fieldId` came from `targetFieldForService` at `:351`, which reads `state.fields`).
3. Books external capacity with `bookContractor` (`contractor-capacity.ts:382`) against the regional pool using the current week.
4. Builds a `ScheduledItemState` with `kind: 'custom_work'` (`:273`, due today, `amountCents = crewCostCents`) and appends it to `state.scheduled`.
5. Builds the work order via `contractorBookingWorkOrder` (`engine/coop-system.ts:924`, status `'complete'`), then overrides `machineId: null` and `operatorId: null` (`:291-292`).
6. Applies the effect:
   - `combine_harvest` with a crop stand and a catalog: `applyCropWorkOrderCompletion` (`crop-completion.ts:1743`) → `applyHarvestCompletion` (`crop-completion-harvest.ts:666`), which harvests **the operator's own field** and creates the operator's own grain lots in `state.inventory`.
   - `till`: `applyFieldOperationCompletion` (`crop-operations.ts:1645`) → till branch, which compacts/loosens the operator's own field and incorporates lime. There is no guard against tilling a field with a growing crop stand (only `stage === 'failed'` is cleared, `crop-operations.ts:1930+`).
   - `spraying`: **no field effect at all** — neither branch matches; the crew is still booked and charged.

## Qualification, machine, fuel and wear

- No operator's machine is bound (`machineId: null`). `applyMachineWear` (`engine/machinery.ts:252`) and `machineFuelBurnL` (`:1627`) are only called for orders that bind the farm's own machines, so a custom job posts no fuel, wear, or repair cost.
- No employed worker is bound (`operatorId: null`); the only cost is the contractor crew charge posted as `contractor_expense` against `cash` (`custom-job-market.ts:826-849`).
- There is no per-machine qualification gate because no machine is used: an operator with zero machinery can accept and "deliver" custom jobs.

## Timeliness

- Lateness is derived from the offer's persisted deadline (`custom-job-market.ts:530-537`); `acceptCustomJob` applies `customWorkLateLiabilityCents` and `customWorkStandingHit` immediately — there is no separate later "completion" event to be late against.
- `completed` and `daysLate` are caller inputs on `accept_custom_job` (`registry/market-channels.ts:1553-1564`).

## Night and scheduler callers

- **Custom jobs have no Night caller.** The only caller of `acceptCustomJob` is the tool registry (plus `validity/exploits.ts`). Grep across `src/farmbench/runner/` finds no `accept_custom_job` or `quote_custom_job` call.
- `settleDueContractorBookings` (`engine/coop-system.ts:1208`) is called from the Night labour pass (`engine/labor-system.ts:582`) and handles `kind === 'contractor_booking'` only. The `kind: 'custom_work'` scheduled row written by `customJobFieldEffect` is never matched by it, by `assertScheduledItems` (`state/invariants-extra.ts:806-895`, which validates only `contractor_booking`, `grant_payment`, `input_delivery`), or by scoring (`engine/scoring.ts:1686` filters `contractor_booking`).
- `hire_contractor` future bookings do execute: `settleDueContractorBookings` charges the locked cost once, applies the field effect, removes the row, and handles deferral/forfeiture with `CONTRACTOR_BOOKING_DEFERRED`, `CONTRACTOR_CROP_NOT_MATURE`, `CONTRACTOR_BOOKING_EXPIRED`, `CONTRACTOR_BOOKING_WINDOW_MISSED`, `CONTRACTOR_TILLAGE_CONFLICT` notices.

## Crash path: zone-level crop stands

`acceptCustomJob` accepts a `custom_harvest` offer when either `field.cropStand` **or** a zone's `cropStand` is mature (`:587-600`). `customJobFieldEffect` builds `effectData = { kind: 'harvest_crop', cropId: stand.cropId, contractorCombine: true }` from the zone stand if needed (`:246-262`), but `applyHarvestCompletion` begins with

```
if (order.operation !== 'harvest' || order.acres !== field.acres ||
    field.cropStand?.cropId !== crop.id) {
  throw new TypeError(`harvest work order ${order.id} cannot be applied`);
}
```

(`engine/crop-completion-harvest.ts:681-686`). With a field whose crop stand exists only inside `zones` (the shape produced by zone-commit planting, `engine/crop-zone-commit.ts:1340`, and the opening two-strip layout: `engine/scenario.ts:296-345`), `field.cropStand` is `undefined`, so the acceptance throws. `invokeToolCore` catches handler throws and converts them to `HARNESS_ERROR` with `harness: true` and records a harness error (`runner/dispatcher.ts:1597-1620`). The state is not committed (the throw precedes the return), but the run records a harness fault.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `accept_custom_job` single registration; schema admits all handler keys |
| Reachable | partial | reachable, but neighbour harvest requires the operator's own mature crop |
| Executed | partial | till/harvest do mutate state, synchronously; spraying does nothing; zone harvest throws |
| Effective | **fail for the persona** | no neighbour field exists — the field effect mutates the operator's own land and harvests the operator's own grain |
| Observable and recoverable | partial | `NO_WORK_EVIDENCE`/`CROP_NOT_MATURE`/`CONTRACTOR_UNAVAILABLE` are specific and reversible; no observation of deliverable offers; no alert on jobs |
| Settled and durable | partial | work order + ledger persist; orphan `custom_work` scheduled row never settles/prunes |
| Repeatable and economical | not established | no runtime probe |

## Stage findings

- **F26-13 (Critical/High — core-loop defect)** — Neighbour custom work is executed on the **operator's own field** (`targetFieldForService`, `custom-job-market.ts:351`; `customJobFieldEffect`, `:220`). A `custom_harvest` offer requires the operator's own field to be mature and then harvests it into the operator's own inventory; a `custom_tillage` offer tills the operator's own soil. The simulated "neighbour field" does not exist, so the persona can never perform harvest service for a neighbour, and when it does, it is double-paid (own grain + custom_work revenue).
- **F26-14 (High)** — Zone-only crop stands crash `accept_custom_job` (`HARNESS_ERROR`, `crop-completion-harvest.ts:681`): the handler reads a zone stand to decide maturity and build `effectData`, but the completion path requires `field.cropStand`.
- **F26-15 (Medium)** — Every accepted field custom job leaves a `kind: 'custom_work'` row in `state.scheduled` that no caller settles or prunes. It is ignored by `settleDueContractorBookings`, `assertScheduledItems` and NAV scoring, and accumulates over the season (state bloat without semantics).
- **F26-16 (Medium)** — `custom_spraying` is a dead/mis-specified branch: `FIELD_SERVICE_CONTRACTOR` maps it to `spraying`, `customJobFieldEffect` books capacity and charges crew cost, but no spraying field effect or spray product settlement occurs, and no published offer produces it.
- **F26-17 (Medium)** — `accept_custom_job` has no per-machine qualification gate and no fleet involvement; a zero-machinery operator can "deliver" custom work (see F26-06), and `completed`/`daysLate` are caller-declared rather than derived from work evidence.

