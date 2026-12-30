# Findings and fixes

Ranked by severity. Every fix names the file and symbol; nothing in `src/` was modified by this audit.

---

## F1 (High) — CRP sweep ignores recorded `crp_planting` violations; a harvested/failed stand gets the full rental

**Observed:** with `crp:crp_ready_strip_35` enrolled, a recorded `crp_planting` violation for `F-002`, and no live `cropStand`, `crpRentalNight` at day 275 paid the full 936,250 c rental, left the parcel enrolled, and posted no `CRP_BREACH` notice. In the dispatcher night tick the stand went `emergence` → `failed` before finance, and the same 936,250 c rental was paid.

**Cause:** `src/farmbench/engine/finance/transfers-night.ts#crpCoverCashCropBreached` (file-private, ~368) only reads the live `field.cropStand` and returns `false` for `stage === 'failed'`. It never reads `state.extendedSystems.compliance.violations` (the `crp_planting` record written by `src/farmbench/tools/registry-work-order-planting.ts:941`) nor a stand cleared by harvest. Night ordering runs crop phenology before `crpRentalNight`.

**Fix:** extend `crpCoverCashCropBreached` to take `(state, parcelId, yearIndex)` and return `true` when either:
- a current-year violation `kind === 'crp_planting'` exists for any field with `field.parcelId === parcelId`, **or**
- a non-`failed` cash-crop `cropStand` exists on the parcel.

Keep the existing exclusion of `failed` stands only when no violation was recorded. In `crpRentalNight` pass `clock.yearIndex`. Result: a harvested or failed cash crop is still withheld, fined 25,000 c and unenrolled, matching `lat.md/information-programs.md#Programs` ("any enrolled parcel whose cover was cash-cropped is withheld").

---

## F2 (High) — Auto operations-log entries block `file_log_entry`, so ecosystem practice evidence can never be filed

**Observed:** completing plant `WO-001` auto-wrote `LOG-0-120-WO-001` with `filedByAgent: false`. `file_log_entry` then returned `ALREADY_FILED`; `verifyEcosystemCreditsFromState` with real evidence returned `["no_filed_practice:cover_crop","missing_practice_action:plant"]`, and `enroll_ecosystem_market_season` returned `FIELD_PRACTICE_INELIGIBLE`. Only a state-injected `filedByAgent: true` entry allowed verification (14 credits, 25,200 c NAV).

**Cause:** `src/farmbench/engine/operations-log.ts#fileOperationsLog` (~252) rejects whenever *any* entry exists for the `workOrderId`, including the machine-filed one. `src/farmbench/engine/verification.ts#evaluatePracticeEvidence` (~608) requires `filedByAgent === true`.

**Fix:** in `fileOperationsLog`, change the duplicate guard to reject only an existing **agent-filed** entry:
```ts
if (log.some((existing) => existing.workOrderId === workOrderId && existing.filedByAgent)) {
  return { ok: false, code: 'ALREADY_FILED' };
}
```
When the existing entry is machine-filled (`filedByAgent === false`), replace it in place with the agent-filed entry (preserve `id`, `day`, `workOrderId`, set `filedByAgent: true`, `actor` from the bound operator) rather than appending a duplicate. This keeps a free-text note from attesting a practice while letting the agent convert a completed work order into filed evidence.

---

## F3 (Medium) — `enroll_crp` does not check ecosystem records; CRP-after-ecosystem stacking is accepted

**Observed:** `enroll_ecosystem_market` on `F-002` then `enroll_crp crp_ready_strip_35` → both `OK`; the same field-year holds the carbon record and the CRP application at once. The reverse order (CRP first) correctly returns `PROGRAM_CONFLICT`.

**Cause:** `src/farmbench/tools/registry/leases.ts` `enroll_crp` (~2456) calls `programStackingConflict` over `programsState.applications` only; it never calls `crpConservationConflict` or scans `state.ecosystemMarkets.records`.

**Fix:** in `enroll_crp`, add a guard over the current-year ecosystem records: find any record with `status` in `enrolled|pending|verified` and `fieldId` on a field whose `parcelId === parcelId` and `startedYearIndex === state.clock.yearIndex`; return
```ts
{ state, code: 'PROGRAM_CONFLICT', data: { parcelId, conflictsWith: record.id } }
```
Add the helper next to `crpConservationConflict` in `src/farmbench/engine/programs.ts` (or export a symmetric `crpEcosystemConflict`) so both enrollment paths share one authority.

---

## F4 (Medium) — Permanence obligation is not published in observation before enrollment

**Observed:** `get_observation` contains no `permanence` token; the `eco-carbon-cover` card publishes `contractYears: 5` but not `permanence_years` (10) or the 2× clawback. The record `terms` slice publishes `years` but not `permanenceYears`.

**Cause:** `src/farmbench/engine/observe-views.ts#ecosystemProgramCatalogue` (~122) maps catalog fields but omits `permanence_years`; the ecosystem sales slice (~2673–2715) also omits `record.permanenceYears` and the clawback rule.

**Fix:** add to `ecosystemProgramCatalogue`:
```ts
permanenceYears: program.permanence_years,
earlyExitClawbackMultiplier: 2,
```
and to the record `terms` object:
```ts
permanenceYears: record.permanenceYears ?? null,
```
Also mention the 2× clawback in the `enroll_ecosystem_market` / `enroll_ecosystem_market_season` tool descriptions (`src/farmbench/tools/registry/advanced-systems.ts`, `programs.ts`) so the cost is visible before enrolment.

---

## F5 (Medium) — `ecosystemPermanenceClawback` charges 2× an unsettled (unrealised) payment

**Observed:** verified-but-unsettled record → `ecosystemPendingClawbackCents` = 50,400 c, and `cancel_ecosystem_enrollment` posts the same 50,400 c `fines` debit though only the 14,000 c registry fee was ever paid. Docs describe clawback of the *paid* amount.

**Cause:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` (~1094) computes `paid = ecosystemCreditPaymentCents(program, record.creditsIssued ?? 0)` without checking `ecosystemCreditsSettled(record)`.

**Fix:** after the permanence check, gate the base on settlement:
```ts
const settled = ecosystemCreditsSettled(input.record);
const paid = settled
  ? ecosystemCreditPaymentCents(input.program, input.record.creditsIssued ?? 0)
  : 0;
```
Return `{ clawbackCents: paid * 2, status: 'cancelled', reason: 'permanence_breach' }` (0 when unsettled). Keep the settlement tracking in `record` so the ledger once key remains the authority.

---

## F6 (Low) — A rejected verification locks the field-year; the error path cannot be corrected in-season

**Observed:** `verify_ecosystem_credits` with empty `loggedActions` → `REJECTED` `invalid_evidence`; the same record then rejects a proper evidence call with `record_not_active`.

**Cause:** `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` (~758) sets `status: 'rejected'` and `lastVerificationYearIndex`, and `reVerifiable` requires `lastVerificationYearIndex !== clock.yearIndex`.

**Fix:** either (a) document the one-attempt-per-crop-year rule in the `verify_ecosystem_credits` description, or (b) allow re-verification within the year when the rejection reason was `invalid_evidence` (leave `FIELD_YEAR_SETTLED` as the hard stop). Least invasive: keep the state machine, add the documented rule to the tool description and to `lat.md/marketing-channels.md#Ecosystem markets`.

---

## F7 (Informational) — Observation card points at the 5-year annual tool while the season tool is the 1-year path

`ecosystemProgramCatalogue` publishes `contractYears: 5` (catalog) and `enablingTool: 'enroll_ecosystem_market'`. The 365-day season path is `enroll_ecosystem_market_season` (1 year). Consider publishing both the catalog term and the season term, and naming `enroll_ecosystem_market_season` for single-season runs, so an agent does not lock a 5-year contract that cannot settle inside the horizon.

---

## Verified-OK behaviour (no fix needed)

- `crpRentalNight` with a live corn stand at day 275 night withheld the rental, posted the 25,000 c `fines` debit and the `CRP_BREACH` notice, and removed `crp:crp_ready_strip_35`.
- `verifyEcosystemCreditsFromState` without evidence returned `accepted:false, ["invalid_evidence"]` and `status: rejected`; `ecosystemNavCents` = 0.
- `ecosystemPermanenceClawback` on a verified record with `yearsHeld: 0` returned `clawbackCents: 50,400`, `status: 'cancelled'`, `reason: 'permanence_breach'`; `ecosystemNavCents` = 0 after cancel.
- `settle_ecosystem_credits` paid 25,200 c and zeroed the NAV credit.
- `ecosystemEnrollmentGuards` and `crpConservationConflict` reject ecosystem-after-CRP with `PROGRAM_CONFLICT`.
- `programApproved` returns `false` on any of ineligible / exhausted / stacking conflict.
