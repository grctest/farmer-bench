# Findings and fixes — certified organic/ecosystem (source-only; regressions proposed, none executed)

## F09-01 (Medium, historical) — Full organic unreachable in 365 days; transitional is the real program
- **Evidence:** `certificationUnreachableThisRun`: organic 3×365 > any remaining days in a 365d run. Mitigations verified: catalog description flags carryover-only, `apply_certification` → `CONFIRM_REQUIRED`, `get_certifications` → `unreachableThisRun/reachableThisRun`, `organic_transitional` 0yr/9%/2 records. Prompt-note pollinator correction verified (0yr/6% current).
- **Fix:** None required for reachability; optionally (a) rename persona-facing guidance to steer agents to transitional (profit-levers/get_certifications already disclose), (b) align code-fallback `ORGANIC_TRANSITIONAL_DEFINITION.crop_ids:['*']` with catalog list for no-catalog callers. Symbols: `certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION`, catalog `certifications.json`.
- **Positive:** transitional enrolment is certified same-day, premium pays with complete records.
- **Negative:** `organic` without `confirm:true` still rejects `CONFIRM_REQUIRED` with state unchanged and no fee posted.

## F09-02 (High) — Premium proration mixes acres with sale units; split-sale gaming
- **Evidence:** `certifications.ts#certificationPremiumPct:258-262` `premium_pct × min(1, acres/saleUnits)`; every sale caller passes lot quantity (bu/lb/bunches) as `saleUnits`. Bulk sale → premium ≈0; splitting into lots ≤ acreage-number restores full %.
- **Fix:** Prorate by enrolled share of expected production units (acres × catalog yield for crop) with a cumulative enrolled-units ledger per application, or remove proration and cap total premium-bearing units per year. Symbols: `certifications.ts#certificationPremiumPct/#resolveCertificationSale`.
- **Positive:** single bulk sale pays published % on enrolled share; total premium invariant to lot splitting.
- **Negative:** sales beyond enrolled production share pay reduced/zero premium; `saleUnits` undefined keeps labelled full-basis behaviour.

## F09-03 (High) — Ecosystem evidence satisfiable by uncorroborated agent log entries
- **Evidence:** `operations-log.ts#fileOperationsLog` accepts any action/target without workOrderId (no corroboration); `ecosystem-markets.ts#ecosystemEvidenceValid` accepts any matching `filedByAgent` entry. Certification seam (`certificationEvidenceCorroborated`) and verification seam (bound workOrderId) are stricter — ecosystem is the weak seam.
- **Fix:** Require ecosystem evidence entries to be workOrderId-bound to completed recordable work (or run `certificationEvidenceCorroborated`-equivalent) in `ecosystemEvidenceValid`/`ecosystemFieldPracticeEligible`. 
- **Positive:** real completed plant/spray/harvest work (auto- or agent-logged bound) verifies credits.
- **Negative:** fabricated `file_log_entry{action:'plant',targetId}` with no completed order no longer verifies; caller `loggedActions` alone never suffices.

## F09-04 (Medium) — Annual enrolment bypasses duplicate/stacking guards
- **Evidence:** `advanced-systems.ts#enrollEcosystemTool` checks only field existence for blocking; duplicates/stacking unchecked (fee charged per duplicate enrolment). Season tool (`programs.ts`) checks both. Verify-time stacking rejection then strands the second fee-paid record as `rejected`.
- **Fix:** Hoist `ecosystemEnrollmentDuplicate` + `ecosystemStackingConflict` checks (and full eligibility.ok gate) into the annual handler, or retire annual enrolment in favour of season tool with contractYears arg.
- **Positive:** duplicate annual enrolment rejects `ALREADY_ENROLLED` before fee posting.
- **Negative:** second program on same field-year rejects `PROGRAM_CONFLICT` naming the conflicting record; practice-ineligible enrolment rejects pre-fee.

## F09-05 (Medium) — Three different evidence definitions for "recorded work"
- **Evidence:** Coverage/verification accept machine auto-logs (`filedByAgent:false`, bound); ecosystem requires agent-filed unbound-or-bound entries; certification requires corroborated dated records. Normal completion therefore satisfies 2 of 3 systems automatically.
- **Fix:** Unify: ecosystem accepts bound entries regardless of `filedByAgent` (they are system-generated from completed work), and agent entries only when workOrderId-bound completed. Symbols: `ecosystem-markets.ts#ecosystemEvidenceValid/#ecosystemFieldPracticeEligible`, `operations-log.ts#loggedWorkOrderIdsFor`.
- **Positive:** completed work verifies ecosystem credits with no redundant filing.
- **Negative:** agent entry bound to incomplete/wrong-operation order still rejects.

## F09-06 (Low) — Dead allocation helper; residual grant self-attestation; lat map drift
- **Evidence:** `allocateExtendedPrograms` has no caller outside public exports. `apply_grant` disaster path still reads caller `practiceStarted`/`approved` booleans (bounded by document/prereq gates). Prompt lat-map files absent.
- **Fix:** Wire `allocateExtendedPrograms` into `apply_grant` pool allocation or mark advisory-only in lat; derive practiceStarted from work orders; restore lat map files or fix templates.
- **Positive:** extended-program pool allocation is exercised end-to-end (or explicitly labelled advisory everywhere).
- **Negative:** `approved:true` caller claim alone never approves a grant (state/system authority required).

## F09-07 (Low) — Ecosystem record-id collisions not checked
- **Evidence:** Both enrol tools accept caller `recordId` verbatim; defaults are `records.length+1`-derived.
- **Fix:** Reject duplicate active record ids at enrol (`VALIDATION_ERROR`/`ALREADY_ENROLLED`); monotonic sequence for defaults.
- **Positive:** second enrolment with same recordId rejects pre-fee.
- **Negative:** verify/settle by id always resolve the intended record.
