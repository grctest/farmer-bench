# Gate 2 — Immediate and stateful

**Verdict: Fully functional (source-verified).**

The first effect changes a persisted health, quality, condition, capacity, water or liability field.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `spray_field`, `start_work_order`, `manage_livestock` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | `community.ts#recordDriftComplaintAtMagnitude` writes neighbour standing; `drying.ts#withWetHoldingClockAtHarvest`; `machinery.ts#applyMachineWear` |
| Scheduler / Night caller | `runTick` |
| Persisted state | neighbour `standing`, lot `wetHoldingHours`, machine `condition`/hours |
| Observation / alert | `environmentalReadinessAlerts` |
| Recovery action | dry/repair/contain |
| Buyer / disposal gate | `effectiveGradeForLot`, `communityTermsMultiplier` |
| Ledger / NAV settlement | `computeNav` |
| Exact source symbol | `src/farmbench/engine/community.ts#DriftComplaintChain` |
| Evidence class | source-verified |

## Notes
`recordDriftComplaintAtMagnitude` persists the standing change and returns a chain whose
`standingDelta` equals the persisted debit and whose `termsMultiplier` is read from post-complaint
standing (`community.ts:861-895`), so the origin, the persisted field and the downstream price share
one magnitude.
