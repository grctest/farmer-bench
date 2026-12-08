# Findings and fixes

Ranked Critical / High / Medium / Low.

---

## A-01 (Medium -> High) — Two FSA deadline authorities are published

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY`
  (= `FSA_DEADLINE_BASIS_DAY` = 30, programs.ts:123),
  `#fsaElectionDayFor` (line 187), `#fsaEligibility` (line 341),
  `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_RULES` (259–345),
  `#fsaSignupOpen`, `src/farmbench/tools/registry/programs.ts:716-791`,
  `src/farmbench/engine/fsa.ts#fsaPaymentReadout`.
- **Re-verified:** `programs.ts:123,187,341`; `calibrated-finance.ts:289-337`;
  `tools/registry/programs.ts:171-172,728-731,777-785`; `observe-alerts.ts:881-900`
  (source-verified).
- **Corrected reference:** `FSA_DEADLINE_BASIS_DAY` is now defined in
  `calibrated-finance.ts:323` and `fsaElectionDeadlineFor` in
  `calibrated-finance.ts:326-333` (moved out of programs.ts); the import/use in
  `programs.ts:123` is unchanged.
- **Re-grade Medium -> High:** the contradiction is now published as two
  obligation rows for the same enabling tool in one scan -
  `fsa:election` with `fsaElectionDeadlineFor(day)` and `fsa:election_basis`
  with `FSA_DEADLINE_BASIS_DAY` (observe-alerts.ts:882,898) - while the readout
  still reports a window-day election as day 30 (fsa.ts:89-94) and claims
  `signupWindowEnforced: true` (fsa.ts:141-142). An agent can be told the
  election is both due and overdue on the same day, which is materially
  misleading about the only window in which `apply_grant` accepts an election.
- **Why:** `apply_grant` accepts an election on any day up to
  `fsaElectionDeadlineFor(day)`: day 345 inside the Sep 16–Dec 11 window, day 30
  otherwise (registry/programs.ts:728-748). But when the window is open it then
  forces `enrolledDay` to the day-30 constant for eligibility
  (registry/programs.ts:777-785), and `fsaElectionDayFor` rewrites a recorded
  window-day election to day 30 (programs.ts:187). The orientation readout still
  publishes `deadlineDay: 30` and `paymentLagDays: 185`
  (programs.ts:171-172). An agent reading the deadline can believe the window
  closed while the handler would accept it, and a day-300 election is reported
  as filed on day 30.
- **Exact fix:** publish one authority. Have `FSA_ENROLMENT_DEADLINE_DAY`
  derive from `fsaAuthoritativeDeadlineDay()` (as
  `FSA_AUTHORITATIVE_DEADLINE_DAY` already does, programs.ts:122) or expose both
  explicitly as `legacyDeadlineDay` and `signupStartDay/EndDay` in every readout,
  and stop rewriting a window election to day 30 in `fsaElectionDayFor`.
- **Positive regression:** on day 300, `get_fsa_payment`/obligations report the
  same deadline the `apply_grant` gate enforces (345), and a recorded day-300
  election reads back as day 300.
- **Negative regression:** on day 40 (outside the window) `apply_grant` still
  returns `DEADLINE_PASSED` with `deadlineDay: 30`.
- **Fix assessment:** Needs improvement. Deriving `FSA_ENROLMENT_DEADLINE_DAY`
  from `fsaAuthoritativeDeadlineDay()` (345) would silently relax the day-30
  eligibility gate used by `fsaEligibility` (programs.ts:339-344) for every
  non-window election, so a day-40 election would become eligible.
- **Improved fix:** keep two named concepts instead of collapsing them:
  `fsaElectionAcceptanceDeadlineFor(day)` (345 inside the window, 30 otherwise;
  already `fsaElectionDeadlineFor`) for the `apply_grant` acceptance gate, and
  `FSA_ENROLMENT_ELIGIBILITY_BASIS_DAY` (30) for the target-year eligibility
  basis used by `fsaEligibility`. Publish both names with their meaning in
  `get_fsa_payment`, `get_upcoming_obligations` and the deadline scan (replace
  the duplicate `fsa:election_basis` row with one row that names the basis),
  and have `fsaElectionDayFor` return the recorded election day unchanged while
  `fsaEligibilityForState` maps a window election to the basis day explicitly.
  `FSA_AUTHORITATIVE_DEADLINE_DAY` (programs.ts:122) currently has no consumer;
  either use it for the acceptance gate or delete it.
- **Improved positive regression:** on day 300 the obligation scan shows one
  election deadline (345) with the day-30 eligibility basis explained, the
  readout echoes the recorded day 300, and `apply_grant` accepts.
- **Improved negative regression:** on day 40 `apply_grant` still returns
  `DEADLINE_PASSED` with `deadlineDay: 30`, and `fsaEligibility` still rejects a
  day-40 election with `MISSED_ENROLMENT`.

---

## A-06 (Medium) — Base-acre fallback masks zero planted acres in the spot check

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop`
  (lines 1159-1164), `#acreageSpotCheck` (lines 1688-1698),
  `postFsaArcPlc` (line 1506).
- **Re-verified:** `programs.ts:1134-1165` (history at 1150-1157, base-acre
  fallback at 1161-1164), `programs.ts:1688-1701` (zero-planted and denominator),
  `programs.ts:1506,1538-1542`; `fsa.ts:111-121` (source-verified).
- **Why:** `acreageSpotCheck` correctly fails zero planted acres, but
  `fsaPlantedAcresForCrop` returns `state.programs.baseAcres[crop]` when there is
  no standing crop and no field history. The caller therefore never passes 0
  when base acres exist, so a filed report up to base acres passes even if
  nothing was planted that year. The 5% tolerance is also computed against
  planted acres (line 1701), so over-filing is measured against the fallback.
- **Exact fix:** only use base-acre evidence for a post-harvest report when a
  history record for the year exists; otherwise return `acres: 0` so the check
  can fail closed. Alternatively tag the evidence `source: 'base_acres'` and
  require the filed acres to be <= base acres AND <= history when history exists.
- **Positive regression:** a filed report with no standing crop and no history
  for the year yields `PLANTED_ACRES_MISMATCH` and a withheld-payment notice.
- **Negative regression:** after a real harvest (history written), the same
  filed report passes with `source: 'field_history'`.
- **Fix assessment:** Needs improvement. The first sentence is self-defeating
  ("use base-acre evidence ... when a history record exists": if history exists
  the history branch already wins at programs.ts:1160), and returning `acres: 0`
  unconditionally would also deny a legitimately planted crop whose planting
  was recorded but whose harvest history was not written (a failed or grazed
  crop), without saying why.
- **Improved fix:** keep the evidence tagged (`source: 'base_acres'`) and make
  `acreageSpotCheck` consume the source: accept `base_acres` only when a
  planting record for the crop-year exists (standing crop or a planting entry
  in field/zone history), otherwise treat planted acres as 0 so a positive
  filed report fails closed with `PLANTED_ACRES_MISMATCH`. Put the source in
  the withheld notice so the agent can see which evidence was used.
- **Improved positive regression:** a filed report with no standing crop, no
  history and no planting record for the year fails the spot check even when
  base acres exist; the notice names `base_acres` and the mismatch.
- **Improved negative regression:** a crop planted this year but grazed before
  harvest still passes on its planting record, and a harvested crop passes on
  `field_history`.

---

## A-04 (Low) — Spot-check tolerance duplicated as a literal

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/fsa.ts:120`
  (`tolerancePct: 5`) vs `src/farmbench/engine/programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT` (line 899).
- **Re-verified:** `fsa.ts:120`; `programs.ts:899,1541,1684` (source-verified).
  The settlement call uses the constant (1541) and the helper defaults to it
  (1684); only the preview literal is hardcoded.
- **Fix assessment:** Valid as written.
- **Why:** the preview and the settlement could drift if the constant changes.
- **Exact fix:** import and pass `FSA_ACREAGE_SPOT_TOLERANCE_PCT`.
- **Positive regression:** changing the constant changes both preview and
  settlement.
- **Negative regression:** default behavior is unchanged at 5%.

---

## New findings (enhancement pass)

## NEW-01 (Medium) — Programme-document closure can be self-attested under a known programme id

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/programs.ts#close_program_documents`
  (caller `requiredDocuments` override 1304-1309; caller `documents` 1335-1356;
  closure marker 1402-1414); `src/farmbench/engine/programs.ts#fsaDocumentClosureReady`
  (802-815); `postFsaArcPlc` payment gate (1560-1575).
- **Why:** for a known `programId` the caller-supplied `requiredDocuments`
  replaces the definition's list (registry/programs.ts:1304-1309), and
  `documents` are persisted as filed with no evidence check except
  `acreage_report` (needs a current-year report) and the proof-of-loss pattern
  (1352-1370). `{programId:'arc_plc', requiredDocuments:['x'], documents:['x']}`
  therefore writes `program_docs_closed:arc_plc`, which
  `fsaDocumentClosureReady` accepts for every crop (programs.ts:806-815), so the
  Day-215 payment gate is satisfied by self-attestation. The acreage-report
  eligibility gate still applies (postFsaArcPlc:1507-1508), so this is not a
  full payment bypass, but the document-closure mechanic is effectively
  unenforced.
- **Fix:** when `programId` resolves to a known programme, ignore caller
  `requiredDocuments` (or reject a mismatch with `VALIDATION_ERROR`); scope the
  closure marker to the resolved document set (e.g., a set hash) instead of the
  bare programme id; make `fsaDocumentClosureReady` require a closure that
  includes `acreage_report` for that crop-year.
- **Positive regression:** a fabricated document set under `arc_plc` either
  rejects or does not release the Day-215 payment; a real closure over
  `acreage_report` does.
- **Negative regression:** a custom programme (unknown id) can still close its
  own explicit document set without affecting FSA payments.

## NEW-02 (Low) — FSA payment limit applied per crop, not per person-year

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/programs.ts#FSA_PAYMENT_LIMIT_CENTS`
  (line 297), `#plcPaymentCents` (371-389), `#arcPaymentCents` (400-420),
  `#postFsaArcPlc` (1502-1670).
- **Why:** each crop's payment is independently capped at $125,000 and
  `postFsaArcPlc` loops crops with no aggregate check, although the comment at
  line 370 calls it the per-person limit. On the standard scenario base acres
  (scenario.ts:789: corn 20, soybean 16, winter_wheat 4) the cap cannot bind,
  so the defect is latent rather than currently economic.
- **Fix:** track a per-year paid total (e.g., a `fsa_paid_limit:<year>` funds
  key) and cap each crop at `limit - paid`, or move the cap out of the per-crop
  calculators into `postFsaArcPlc`.
- **Positive regression:** three crops each individually at the cap pay no more
  than the cap in total.
- **Negative regression:** a single crop below the cap is unchanged and the
  payment idempotency key still prevents a second payment.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| A-01 | Corrected - still true; severity Medium -> High; stale symbol location updated; fix improved (collapsing the two deadlines would relax the day-30 gate) |
| A-06 | Confirmed - still true at `programs.ts:1134-1165,1688-1701`; fix improved (source-tagged evidence) |
| A-04 | Confirmed - still true at `fsa.ts:120` vs `programs.ts:899`; fix valid |
| NEW-01 | New - self-attested programme-document closure (Medium) |
| NEW-02 | New - per-crop payment limit (Low, latent) |

Counts after enhancement: Critical 0 · High 1 · Medium 2 · Low 2.

Confirmed 2 · Corrected 1 · Invalidated 0 · New 2.
