# Findings and fixes — the acreage-report and spot-check farmer

Severity: **Critical** · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, agent friction) · **Low** (localized schema/document/helper drift).

Every finding states the exact current source location, the fix, and a positive and negative regression scenario. Statuses are **source-verified** against current `src/farmbench`; no runtime probe was executed.

## A-01 — Two FSA deadline authorities are published and both are accepted by the handler

- **Severity:** High
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `FSA_ENROLMENT_DEADLINE_DAY = 30` (`engine/programs.ts:119`) is published as a day-30 `fsa_election` deadline in `tools/registry/finance.ts:199` and `tools/registry/observe.ts:1263`. The calibrated signup window is published by `fsaSignupOpen` (`engine/calibrated-finance.ts`); `apply_grant` accepts an election if either window is open (`tools/registry/programs.ts:605-618`), and `fsaPaymentReadout` also reports `signupWindowOpen` (`engine/fsa.ts:108`).
- **Why it matters:** An agent reading the payable wall concludes elections closed on day 30 and never files in the Sep–Dec window; a reader of `get_programs`/`get_fsa_payment` sees the opposite. The strategy's deadline-accuracy edge is undermined by a contradictory observation.
- **Fix:** Make one authority: publish the calibrated window in `get_upcoming_obligations` and `observe-alerts.ts` and keep day 30 only as a legacy alias in `data.deadlineBasis`, or remove the OR from the handler.
- **Positive regression:** On day 260, the obligation readouts and `apply_grant` both show the election as open.
- **Negative regression:** On day 100, both reads show the election closed and `apply_grant` returns `DEADLINE_PASSED` with the published window.

## A-02 — Program applications, filings and receivables are not covered by the invariant hub

- **Severity:** Medium
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `programsState` appears only in `engine/state/types.ts:435`; no `assertProgramsState` exists in `engine/state/invariants*.ts`, and `assertStateInvariants` delegates to insurance/foundation/livestock/community/waste/manure/coverage groups but no program validator. Applications, filed-acre keys and receivables are written by `programs.ts` and read by `fsa.ts`/`finance.ts`.
- **Why it matters:** A corrupt or duplicate application key can reach Night settlement without a phase-boundary failure, which the invariant contract promises for other seams.
- **Fix:** Add `assertProgramsState` checking unique application keys, bounded receivables, filed-acre year/day ranges and one paid marker per crop/year, and call it from `assertStateInvariants`.
- **Positive regression:** A duplicate `fsa_arc_plc:corn` application fails `assertStateInvariants` at the next tick.
- **Negative regression:** A well-formed application and one payment marker pass with no new violation.

## A-03 — Acreage filed acres are caller-supplied at filing and only checked against state at payment

- **Severity:** Medium
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `file_acreage_report` and `apply_grant answers.filedAcres` accept a positive acre number keyed by crop/year (`tools/registry/finance.ts:1280-1352`, `tools/registry/programs.ts:623-740`, `engine/programs.ts`). The state-derived check happens at payment through `fsaPlantedAcresForCrop`/`acreageSpotCheck` called by `postFsaArcPlc` (`engine/programs.ts`).
- **Why it matters:** By design ("free will with fines"), a sloppy report can be filed without an immediate signal that it will fail; the persona needs a preview to see the variance before payment.
- **Fix:** Return a `previewVerdict` from `file_acreage_report` using the same `fsaPaymentReadout` supplied by `get_fsa_payment`, with `pass`/`withhold` and the evidence source.
- **Positive regression:** Filing acres 20% above planted returns `previewVerdict: WITHHOLD` and the tool still records the filed value.
- **Negative regression:** Filing within 5% of state-derived planted acres returns `previewVerdict: PASS` and payment posts on `FSA_PAYMENT_DAY`.

## A-04 — Receivable haircut is live but its provenance is not surfaced in the payment readout

- **Severity:** Low
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `fsaReceivableValuation` (`engine/programs.ts`) is consumed in settlement; `fsaNetPaymentCents` applies sequestration (`engine/calibrated-finance.ts:318`) and both are read by `fsaPaymentReadout` (`engine/fsa.ts:144`), which reports `signupWindowOpen` but no haircut percentage or pending balance.
- **Why it matters:** No defect, but the audit must distinguish immediate cash from haircut receivables and not assume a quoted haircut is applied to a real balance.
- **Fix:** Expose `receivableHaircutPct` and the pending balance in `get_fsa_payment` for audit transparency.
- **Positive regression:** A pending ARC receivable is valued once with the published haircut and rolls into NAV.
- **Negative regression:** A second settlement on the same crop/year returns a no-op payment marker.
