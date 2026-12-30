# Custom-work parity

## Scope

Confirm the same hour bound applies before a custom-work settlement and that completed-work evidence remains required.

## Evidence requirement (source-verified + probed)

- `src/farmbench/tools/registry/finance.ts#completedHarvestWorkEvidence` scans `state.workOrders` for an order with `operation === 'harvest'`, `status === 'complete'`, a bound machine (`machineId ?? lastMachineId`), and either `progressPct >= 100`, `lastProgressHours > 0`, or a numeric `lastProgressTick`. It ignores caller-supplied hours.
- Gate runs before settlement: missing evidence → `NO_WORK_EVIDENCE` (`{ offerId, reason, enablingTool: 'harvest_field' }`), no posting.
- Posted offers (`custom_offer:<key>:<rate>:<units>:<licence>` on `programsState.applications`) are matched by `offerId`; missing → `NO_OFFER`; licence flag without `custom_work_licence` → `LICENCE_REQUIRED`; late/failed work naming an unknown client → `UNKNOWN_NEIGHBOUR`.
- Settlement marker: `customEvidenceId = orderId:machineId`; `customWorkCompletionKey`; a replay on a later day → `ALREADY_SETTLED`. Same-day repeats are intentionally bounded only by the cumulative phase/season caps (code comment), not blocked.

Probe: posted offer + no completed work order → `NO_WORK_EVIDENCE`; after adding a completed machine-bound harvest order, the same call returns `OK` with `grossCents: 20000`, `recordedCents: 6000`, cash delta +6000.

## Hour bound parity (source comparison)

| Path | Derived owner hours | 12h check | Shared day budget |
|---|---|---|---|
| `accept_custom_job` → `customJobOwnerHours` | `round(units * hoursPerUnit + max(0, offFarmHours))`, unconditional | `ownerHourConflict(ownerHours, 12)` | projects `ownerHoursForState($)`, charges `wellbeing.workedHoursToday` |
| `record_ancillary_income` (custom) | `numberArg(input,'ownerHours', units + offFarmHours)` | only if `ownerHours` supplied or `offFarmHours > 0` | absent |

`CUSTOM_JOB_HOURS_PER_UNIT`: `custom_harvest` 2, `custom_tillage` 1.5, `custom_spraying` 1, `custom_hauling` 0.5, `custom_work` 1 (`src/farmbench/engine/custom-job-market.ts#CUSTOM_JOB_HOURS_PER_UNIT`). `record_ancillary_income` uses raw `units` (no service-rate conversion).

## Runtime probes (seed 1)

- `quote_custom_job {}` → three neighbour offers: 2 units harvest (=4h, 4000), 3 units tillage (=4.5h, 4500), 4 units harvest (=8h, 5000); report `ownerHours: 17`.
- `accept_custom_job { offerId: hansen harvest, hours: 11 }` → derived `ownerHours: 15` → `CAPACITY_EXCEEDED`.
- `accept_custom_job { offerId: hansen harvest }` (no hours) → `ownerHours: 4` → `NO_WORK_EVIDENCE` (no standing crop on F-001).
- `record_ancillary_income { offerId: 'custom_offer:bigJob:5000:20:0', workOrderId }` (no `ownerHours`, no `offFarmHours`) → `OK`, `recordedCents: 6000` — **no hour conflict despite 20 units**.
- Same call with `ownerHours: 20` → `CAPACITY_EXCEEDED` (`ownerHours: 20, ownerHoursAvailable: 12`).
- Same-day replay in a second phase (morning 6000, then afternoon) → second `OK` `recordedCents: 8000` (cap-bounded, by design).

## Findings

- **F1 (medium):** custom-work hour parity is broken — the unconditional hour check that `accept_custom_job` applies is conditional and unit-count-based in `record_ancillary_income`.
- **F2 (medium):** custom/wage settlements through `record_ancillary_income` never accumulate into the shared owner-day budget.
- **F4 (observation):** same-day repeat settlement is capped, not idempotent; documented behavior in code, but "settle once" is once per work-order/machine/day.

## Evidence class

- `source-verified`: `completedHarvestWorkEvidence`, offer gates, `customJobOwnerHours`, `CUSTOM_JOB_HOURS_PER_UNIT`, marker logic.
- `runtime-probed`: offer quote, accept gates, evidence rejection, oversized custom job, replay.

