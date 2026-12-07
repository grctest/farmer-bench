# Findings and fixes

Ranked Critical / High / Medium / Low.

---

## A-01 (Medium) — Two FSA deadline authorities are published

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY`
  (= `FSA_DEADLINE_BASIS_DAY` = 30, programs.ts:123),
  `#fsaElectionDayFor` (line 187), `#fsaEligibility` (line 341),
  `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_RULES` (259–345),
  `#fsaSignupOpen`, `src/farmbench/tools/registry/programs.ts:716-791`,
  `src/farmbench/engine/fsa.ts#fsaPaymentReadout`.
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

---

## A-06 (Medium) — Base-acre fallback masks zero planted acres in the spot check

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop`
  (lines 1159-1164), `#acreageSpotCheck` (lines 1688-1698),
  `postFsaArcPlc` (line 1506).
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

---

## A-04 (Low) — Spot-check tolerance duplicated as a literal

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/fsa.ts:120`
  (`tolerancePct: 5`) vs `src/farmbench/engine/programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT` (line 899).
- **Why:** the preview and the settlement could drift if the constant changes.
- **Exact fix:** import and pass `FSA_ACREAGE_SPOT_TOLERANCE_PCT`.
- **Positive regression:** changing the constant changes both preview and
  settlement.
- **Negative regression:** default behavior is unchanged at 5%.

---

## Counts

Critical 0 · High 0 · Medium 2 · Low 1.
