# Stage 6: execution

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Activation binds qualified operator and machine | `activate_work_order` | `activateOperationWorkOrder` | binds resources, stamps REI | scheduler activation | order status, `field.rei` | enabling hints | wear/fuel costs | registry-work-order-activation.ts:746-769 | source-verified |
| Coverage/zone commits and agronomy efficacy run | `verify_field` coverage_check, scheduler completion | `applySprayWorkOrder`, `sprayEfficacyForField` live | efficacy + coverage committed | scheduler completion | zone spray state | observation | priced effect | crop-operations.ts, agronomy-spray-efficacy.ts | source-verified |
| Operator skill affects spray execution | workforce reads | `operatorQualifiedForOperation` gates qualification | skill factor in efficacy where wired | scheduler | n/a | n/a | n/a | workforce.ts#workerSkillFactor | source-verified |
| Night inspection consumes violations/complaints | Night pass | `communityComplaintsNight` | posts complaints once | Night | complaint seam | notices | ledger | finance/lifecycle-night.ts | source-verified |

## Complete source trace

Once activated, the scheduler binds a qualified operator and serviceable machine, commits coverage/zone effects through `applySprayWorkOrder`, and applies agronomy efficacy. Night passes settle complaints and inspection outcomes; `verify_field` with `coverage_check`/`spray_card` reads the persisted prior order. The stop rule is carried as effect data but never re-evaluated mid-pass (T-02), so execution completes even when the ticket cutoff has been breached.

## Stage findings

- T-02: scheduler does not pause on a mid-pass cutoff breach.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
