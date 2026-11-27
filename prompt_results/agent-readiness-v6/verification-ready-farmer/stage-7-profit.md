# Stage 7: profit

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Missing-record rework | verify_field | `priceMissingRecord` | Debits labor, credits cash, adds bounded owner hours | After check | ledger balanced | finding reasons | cash posting | scheduler-verification.ts:23 | source-verified |
| Clean-audit credit | get_verification_status | `cleanAuditCreditCents` gate | Paid only when all evidence gates clean | n/a | `verification` seam | prerequisites named | 5,000-cent cap in NAV | verification.ts:825, scoring.ts:339 | source-verified |
| Inspection and certification effects | compile_audit_packet, certification tools | `compileInspectionPacket` caller in labor.ts | `suspendCertification` called by labour-management.ts | Night finance/audit | certification seam | notices | premium gate | labour-management.ts:392, certifications.ts:775 | source-verified |
| Second cycle and year boundary | end_day | clock tools | `assertStateInvariants` + extra invariants | fixed system order | retention caps | n/a | scoreFarmRun | invariants.ts:104, invariants-extra.ts:1750 | source-verified |

## Complete source trace

A second audit cycle is mechanically reachable: the log is bounded but not one-shot, verification outcomes accumulate, and the clean-audit credit is recomputed from current state each scoring pass. Effects that reach cash are the missing-record re-filing charge and the capped clean-audit credit; `compileInspectionPacket` and certification suspension have live callers. No clean-versus-dirty persona A/B is published, so profitability is not verifiable from source.

## Stage findings

- No finding ID: persona profitability unproven.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
