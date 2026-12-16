# Findings and fixes

## CL-1 (prior Critical) — Critical — Same-year enroll/terminate/re-enroll mints cash
- **Owner:** `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (duplicate guard, line ~199), `#terminateLandEnterprise` (342), `#EARLY_EXIT_CLAWBACK_SHARE` (0.2, line 109).
- **Evidence (source-verified):** the duplicate guard tests only entries still in `enrollments`; termination filters the entry out (`remaining`) and claws back 20%. The annual payment is posted at enrollment. A cycle therefore nets 80% of the prorated payment each time.
- **Impact:** unbounded money mint - the core economic loop is corrupted; NAV can be inflated arbitrarily.
- **Fix:** keep a persisted per-field/per-year enrollment marker (or a `terminated` record retained until year end) that the duplicate guard consults; alternatively make termination claw back the full payment within the same year. Add an invariant that a field cannot receive more than one annual payment per crop year.
- **Positive regression:** enroll, terminate, re-enroll on the same field/year → second enrollment refused (`PRECONDITION_FAILED`); cash unchanged after the first cycle.
- **Negative regression:** next year's re-enrollment succeeds.

## CL-2 (prior High F2) — High — Partial-acre enrollment leaves acres croppable
- **Owner:** `enrollLandEnterprise` fields map (lines ~250-260), `src/farmbench/engine/agronomy.ts#cropFullyCommittedForField` (1249).
- **Evidence (source-verified):** `enterpriseUse` is stamped only when `croppingAcresForLandEnterprise(...) <= 0`; planting and harvest are not gated by `enrolledAcres`, so a 10-acre easement on a 100-acre field pays for 10 acres while all 100 stay in production.
- **Fix:** either restrict conservation enrollment to whole fields, or track `enrolledAcres` in the planting/harvest gates so only the unenrolled acres can be cropped (and reflect that in the payment basis).
- **Positive regression:** partial enrollment blocks planting on the enrolled share.
- **Negative regression:** hunting leases remain fully croppable.

## CL-3 (prior Low F1) — Low — Land-enterprise bucket excluded from NAV total
- **Owner:** `src/farmbench/engine/scoring.ts#assembleNav` (total at ~951), `#NAV_BUCKET_BASES` (line 147), `src/farmbench/engine/land-enterprises.ts#landEnterpriseNavBucket` (732).
- **Evidence (source-verified):** the bucket is computed and published as `breakdown.landEnterpriseReceivable` with basis `par`, but it is not part of the `total` sum. `lat.md/scoring.md` describes the bucket as folded into NAV at par.
- **Impact:** documentation and the assembled NAV disagree; an outstanding land-enterprise receivable is invisible to the score.
- **Fix:** either include the bucket in `total` (if it represents earned-but-unpaid value) or correct the docs to say it is disclosed only. Because the payment is cash at enrollment, the safest fix is to state it is an audit-only bucket and rename it accordingly.
- **Positive regression:** the breakdown and the documented basis agree, and `assertNavBreakdownReconciles` passes with the chosen rule.
- **Negative regression:** default runs without enrollments keep a zero bucket and unchanged NAV.
