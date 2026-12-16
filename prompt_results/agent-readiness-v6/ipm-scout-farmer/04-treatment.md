# Stage 4 - Treatment

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `spray_field`, `activate_work_order` registered |
| Reachable | Pass - product inventory, applicator/WPS certs, machine/operator |
| Executed | Pass (source) - booking then activation |
| Effective | **Partial** - the threshold decision is not re-checked at activation/resume (`IPM-01`) |
| Observable/recoverable | Pass - label reasons, queued recovery |
| Settled/durable | Pass (source) - completion once per order |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Booking records current stage and label checks | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`; `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `#checkStandardSprayBlocks` | SV |
| Threshold block reads fresh scouting | `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` | SV |
| Completion applies efficacy, residue and resistance | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` | SV |
| Coverage efficacy prices setup/scouting/drift | `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy` | SV |
| Resistance accrues per same-mode pass | `src/farmbench/engine/application-constraints.ts#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`, `#resistanceStampAfterPass` | SV |
| Activation revalidates capacity and implement | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | SV |

## Trace

- Tool: `spray_field`, `activate_work_order`.
- Availability: M/A/E; inventory; certification.
- Handler mutation: work order; on completion stand spray record.
- Night: resistance rebuild.
- Persisted state: spray history.
- Observation: resistance alerts.
- Ledger/NAV: product consumed, expense once.
- Rejection/recovery: `SCOUT_REQUIRED`, label block, queued order.

## Notes

`IPM-01`: `sprayThresholdBlock` runs at booking, but activation/resume re-derives capacity and machine capability only; a stale scouting read or a changed threshold can be bypassed by booking early and activating later.
