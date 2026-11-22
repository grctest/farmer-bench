# Stage 5 - Termination

**Question:** can the agent free an enrolled field early, pay a published clawback, and end in a clean state?

**Intent:** `lat.md/land-water.md#Reconsidered land enterprises` says `terminateLandEnterprise` "frees the field with a published clawback". The persona terminates cleanly or pays the clawback when plans change.

## What works now

- `terminate_land_enterprise` is registered at phase `M/A/E` (`src/farmbench/tools/registry/land-enterprises.ts:50`) and its arguments `enrollmentId`/`enrollment_id` are present in the schema-fallback JSON.
- Seed-1 probe: after enrolling F-001 in a $2,600 easement, `terminate_land_enterprise({ enrollmentId: 'LAND-conservation_easement-0-1' })` returned `OK` with `amountCents: -52000` (-$520). Cash moved by the -52,000c clawback (plus unrelated nightly draws from the intervening days). `enterpriseUse` was deleted from F-001, `get_land_enterprise_status` returned to `enrollments: [], alerts: 0`, and a second termination of the same id returned `UNKNOWN_ID`.
- Settlement is a real balanced posting: `terminateLandEnterprise` debits the enterprise's `accountId` and credits `cash` by `Math.round(annualPaymentCents * EARLY_EXIT_CLAWBACK_SHARE)` (`src/farmbench/engine/land-enterprises.ts:220-270`). The 20% share is the single published constant at `:37`.
- Guard behavior verified: an already-expired enrollment is refused with `PRECONDITION_FAILED` (`:229`), and insufficient cash is refused with `INSUFFICIENT_FUNDS` (`:236`) rather than producing a negative balance.
- Because `restrictsCropping` is false for hunting leases, terminating a lease leaves fields untouched, which is correct; only easement termination deletes `enterpriseUse`.

## What is broken or missing now

- **CL-03 (HIGH, also stage 4): the clawback only exists for voluntary early exit.** There is no breach path, so "terminates cleanly - or pays the clawback" is a single path, not a choice. See stage 4 for the fix.
- **CL-05 (MEDIUM, also stages 1 and 3): clean termination by expiry does not happen automatically.** `sweepExpiredLandEnterprises` is only called from `enrollLandEnterprise` (`src/farmbench/engine/land-enterprises.ts:90`), and the `>=` expiry comparison keeps a year-0 enrollment active through year 1. The full-year probe ended with the enrollment still active and the field still locked, so the agent would have to call `terminate_land_enterprise` deliberately to free it - and that call would levy the 20% clawback even though the term had expired.
- **CL-01 (HIGH, also stages 1-2): the clawback share is not published.** `EARLY_EXIT_CLAWBACK_SHARE` is engine-only; neither the termination result nor `get_land_enterprise_status` surfaces the clawback rate or amount before the call. The agent learns it only after paying.

## Exact fixes

- Call `sweepExpiredLandEnterprises` from a night pass and fix the expiry predicate as described in stage 3, so a field is freed at the real end of term with **no** clawback. Guard `terminateLandEnterprise` with the same predicate so an expired enrollment returns `PRECONDITION_FAILED`, which it already does once the predicate is corrected.
- Add the clawback rate to the published band object (`earlyExitClawbackShare: EARLY_EXIT_CLAWBACK_SHARE`) from the stage-1 `publishedLandEnterpriseBands()` helper, and include a `clawbackCents` preview in a `terminate_land_enterprise` dry-run or in the status tool data.
- Add the breach-driven clawback path from stage 4 so termination and clawback are genuinely alternative outcomes.
