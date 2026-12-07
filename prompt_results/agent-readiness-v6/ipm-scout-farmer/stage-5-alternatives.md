# Stage 5 - Alternatives

Non-chemical paths: `release_beneficials` and `start_work_order operation=weed
tool=weeder|hoe` followed by activation.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `release_beneficials` (`src/farmbench/tools/registry/field-work.ts:1698`); weed work order through `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:386`). |
| Reachable | pass | Release needs a planted crop, a crop-relevant beneficial, cash and cap headroom. |
| Executed | pass | `releaseBeneficials` charges and stores a release; weed orders activate and settle. |
| Effective | partial | Suppression applies in `fieldPestQuality`, but multiple releases do not stack (F-40-2). |
| Observable/recoverable | pass | `activeBeneficialReleaseView` publishes id, targets, days remaining and suppression (`src/farmbench/engine/beneficials.ts:250`). |
| Settled/durable | pass | Release records expire/winter-kill; ledger posted once. |
| Repeatable/economical | partial | The 6-release cap invites spending that cannot improve suppression beyond the strongest single profile. |

## Trace

- Public tool/action and schema: `release_beneficials {fieldId, beneficialId, lotId?}`; `start_work_order {operation: 'weed', tool: 'weeder'|'hoe'}`.
- Registration/availability: provider-visible; release refuses `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` (`beneficials.ts:149-178`).
- Handler: `src/farmbench/engine/beneficials.ts#releaseBeneficials` (`:133`); `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (`:386`).
- Engine mutation: release record appended (`:204`); weed completion via `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (`:1533`).
- Scheduler/Night caller: suppression read each quality pass; weed charges settled at Night (`src/farmbench/engine/agronomy.ts:2156`).
- Persisted state/invariants: active releases only count toward the cap (`beneficials.ts:153-157`); ids unique across fields (`uniqueBeneficialReleaseId`, `:179-184`).
- Observation/alert: active release view; scouting/field status.
- Ledger/NAV: crop-protection debit plus optional inventory lot decrement (`:189-219`).
- Source symbol: `src/farmbench/engine/beneficials.ts#beneficialSuppression` (`:360`), `#beneficialFieldFactor` (`:283`), `#MIN_SUPPRESSION` (`:66`).
- Evidence class: source-verified.

## Notes

`beneficialSuppression` takes the **maximum** efficacy among active releases
targeting a pest (`:368-379`), so a second release of a different organism on
the same target changes nothing while still charging cash and consuming a lot.
The cap of 6 active releases (`:63`) and the floor `MIN_SUPPRESSION = 0.4`
(`:66`) suggest stacking was intended; the floor is also non-binding because
the largest published efficacy is 0.4 (factor 0.6).
