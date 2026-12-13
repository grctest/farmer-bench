# Stage 5 - Booking, lead time and capacity

Verdict: **Functional.** Enrollment and claims are idempotent by persisted ids and no fake capacity limit exists.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Enrollment rejects an existing policy id | `registry/insurance.ts:350-363` (`ALREADY_FILED`) | source-verified |
| Renewal rejects an already-active year | `registry/insurance.ts:267-279` (`PRECONDITION_FAILED`) | source-verified |
| A second crop-loss report in the same year is refused | `registry/insurance.ts:488-499` (`ALREADY_FILED`); notice-id duplicate check `:588-604` | source-verified |
| A policy must be active before claiming | `registry/insurance.ts:462-487` (cancelled/lapsed refusals); `cropPolicyCoversDay` | source-verified |
| Adjuster hold is integer days through ticks | `reportedDay + CROP_ADJUSTER_HOLD_DAYS`; `cropClaimReadiness` compares `clock.day` | source-verified |
| Prevented planting caps acres by filed report and policy, cumulatively | `registry/insurance.ts:786-891` | source-verified |
| Prevented-planting duplicates cannot pay twice | `insurance-engine.ts#preventedPlantingPaidKey`, `#settleDuePreventedPlanting:694-825` | source-verified |
| Non-crop claim deduped by policy/reference/year | `registry/insurance.ts:1551-1568`; `nonCropSettledClaimKey` | source-verified |
| No capacity limit invented | tools have no capacity/availability predicate beyond phase | source-verified |
| Appeal cannot double-pay | `insuranceAppealAlreadyGranted` (`insurance-engine.ts:1018-1027`); used at `registry/insurance.ts:1000-1012` | source-verified |

## Trace

Enroll -> policy id unique -> premium billed on the policy's premiumDueDay -> report -> hold -> settlement -> appeal once.

## Notes

- The 65/75/80/85 coverage ladder is validated at enrollment (`registry/insurance.ts:308-317`).
- Lead time is not a capacity issue here; the hold is the only wait.
