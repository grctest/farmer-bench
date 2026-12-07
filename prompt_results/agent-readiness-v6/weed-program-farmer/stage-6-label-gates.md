# Stage 6 - Label gates

Crop/stage windows, annual rate, buffer, wind, rainfast, PHI, REI, supervisor
override consequences and non-destructive recovery.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `spray_field`, `activate_work_order`, harvest/re-entry reads. |
| Reachable | pass | Standard spray path. |
| Executed | pass | `applySprayLabelChecks` runs before chemical consumption. |
| Effective | pass | Engine-side label table is authoritative; caller stage tags must match the stand. |
| Observable/recoverable | pass | Specific refusal reasons and `LABEL_VIOLATION` codes; no state change on refusal. |
| Settled/durable | pass | REI stamps persist until tick expiry. |
| Repeatable/economical | pass | Deterministic. |

## Trace

- Public tool/action and schema: `spray_field` (strict label mode optional), `activate_work_order`.
- Registration/availability: provider-visible.
- Handler: `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` (`:91`), `#checkStandardSprayBlocks` (`:514`).
- Engine mutation: none on refusal; on success consumes inventory and posts ledger.
- Scheduler/Night caller: completion.
- Persisted state/invariants: REI until tick, PHI window.
- Observation/alert: spray label readout (`strict: true`).
- Ledger/NAV: crop-protection debit on success.
- Source symbol: `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` (`:521`), `#reiOverrideConsequence` (`:1422`), `src/farmbench/engine/state/foundation-seams.ts#REI_OVERRIDE_MODES` (`:101`).
- Evidence class: source-verified.

## Notes

`REI_OVERRIDE_MODES` admits only `blocked` or `supervisor_override`
(`foundation-seams.ts:101`), so a bare boolean cannot clear re-entry. The
booking handler also refuses a caller growth-stage tag that disagrees with the
stand (`registry-work-orders.ts:1841-1857`).
