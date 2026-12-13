# Stage 6 - Consequences

Source-only: no probe. Claims **source-verified**.

| Element | Source | Detail |
| --- | --- | --- |
| Completed-spray REI closure | `crop-operations.ts#applySprayWorkOrder` -> `reiUntilTickFromHours` (line ~1097) | Stamps `field.rei.untilTick`; activation refuses re-entry until it expires. |
| SAFETY_BLOCK | `registry-work-order-activation.ts` (`reiEntryBlocked`) | Returned while REI is active without a supervisor override. |
| Supervisor-override illness/WPS | `reiOverrideConsequence` + activation path | `REI_OVERRIDE_ILLNESS` notice, violation record, worker fatigue/morale/injury; the override id is caller-supplied and not roster-validated (LA-5). |
| Drift complaints and standing | `crop-interventions.ts#applySprayDriftComplaints` -> `community.ts#recordDriftComplaint`/`recordNeighbourComplaint` | Only downwind exposed neighbours are charged; standing delta from the clamped magnitude; a `NOTICE-SPRAY-DRIFT-...` id per order/neighbour. |
| Efficacy loss | `crop-interventions.ts#sprayCoverageEfficacy`, `agronomy-spray-efficacy.ts#sprayEfficacyForField` | Setup, scouting, drift and over-application haircuts reach crop protection. |
| Resistance accumulation | `application-constraints.ts#resistanceFactorAfterSpray`, `agronomy.ts#fieldMoaResistance`, `withRecordedSprayMode` | Same-mode passes accrue pressure; resistance discounts yield. |
| Inventory/ledger cost | `createOperationWorkOrder`/completion: product litres consumed, fuel/wear postings | Balanced entries. |
| PHI harvest handling | `crop-completion-harvest.ts` | Sample grade and a violation record inside PHI. |
| Gated vs ungated state | A blocked order leaves the state unchanged; a booked order creates and activates a work order, consumes input, and records violations. | The difference is persisted state and later cash. |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective pass, Observable pass, Settled pass, Repeatable pass.

Stage verdict: **fully functional**.
