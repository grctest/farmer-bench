# Findings and fixes — the acreage-report and spot-check farmer

Severity: **Critical** (core-loop blocker, corruption, crash, mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, agent friction) · **Low** (localized schema/document/helper drift).

Every finding states the exact source location, the fix, and a positive and negative regression scenario. Status is source-verified as of this audit; no runtime probe was executed.

## A-01 — Two FSA deadline authorities are published and both are accepted by the handler

- **Severity:** High
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `FSA_ENROLMENT_DEADLINE_DAY = 30` (`engine/programs.ts:119`) is published as a day-30 `fsa_election` deadline in `tools/registry/finance.ts:199` and in `get_programs` (`tools/registry/observe.ts:1262`). The calibrated signup window is days 259–345 (`calibrated-finance.ts:289-310`); `get_programs` also publishes `signupWindowOpen`, and `apply_grant` accepts an election if either window is open (`tools/registry/programs.ts:605-618`).
- **Why it matters:** An agent reading the payable wall concludes elections closed on day 30 and never files in the Sep–Dec window; a reader of `get_programs` sees the opposite. The strategy's "deadline accuracy" edge is undermined by a contradictory observation.
- **Fix:** Make one authority: publish the calibrated window in `get_upcoming_obligations` and `observe-alerts.ts` and keep day 30 only as a legacy alias in `data.deadlineBasis`, or remove the OR from the handler.
- **Positive regression:** On day 260, `get_upcoming_obligations` and `get_programs` both show the election as open and `apply_grant` accepts it.
- **Negative regression:** On day 100, both reads show the election closed and `apply_grant` returns `DEADLINE_PASSED` with the published window.

## A-02 — Program applications, filings and receivables are not covered by the invariant hub

- **Severity:** Medium
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** A source search for `programsState` across `engine/state/invariants*.ts` found no references; `assertStateInvariants` delegates to insurance/foundation/livestock/community/waste/manure/advanced groups but no program-specific validator. `programsState.applications`, filed acreage keys and receivables are written by `programs.ts` and read by `fsa.ts`/`finance.ts`.
- **Why it matters:** A corrupt or duplicate application key can reach Night settlement without a phase-boundary failure, which the invariant contract promises for other seams.
- **Fix:** Add `assertProgramsState` checking unique application keys, bounded receivables, filed-acre year/day ranges and one paid marker per crop/year, and call it from `assertStateInvariants`.
- **Positive regression:** A duplicate `fsa_arc_plc:corn` application fails `assertStateInvariants` at the next tick.
- **Negative regression:** A well-formed application and one payment marker pass with no new violation.

## A-03 — Acreage filed acres are caller-supplied at filing and only checked against state at payment

- **Severity:** Medium
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `file_acreage_report` and `apply_grant answers.filedAcres` accept a positive acre number keyed by crop/year (`engine/programs.ts:714,728,814`); the state-derived check happens at payment through `fsaPlantedAcresForCrop`/`acreageSpotCheck` (`engine/programs.ts:870,1262,1399`, called by `postFsaArcPlc` at :1219).
- **Why it matters:** This is by design ("free will with fines"), but a sloppy report can be filed without an immediate signal that it will fail; the persona needs the preview readout to see the variance.
- **Fix:** Return a `previewVerdict` from `file_acreage_report` using the same `fsaPaymentReadout` supplied by `get_fsa_payment`, with `pass`/`withhold` and the evidence source.
- **Positive regression:** Filing acres 20% above planted returns `previewVerdict: WITHHOLD` and the tool still records the filed value.
- **Negative regression:** Filing within 5% of state-derived planted acres returns `previewVerdict: PASS` and payment posts on day 215.

## A-04 — Receivable haircut is live but its provenance is not surfaced in the payment readout

- **Severity:** Low
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `fsaReceivableValuation` (`engine/programs.ts:273`) is consumed at :1351; `fsaNetPaymentCents` applies 5.7% sequestration (`calibrated-finance.ts:318`) and both are read by `fsaPaymentReadout` (`engine/fsa.ts:58`).
- **Why it matters:** No defect; recorded so the audit distinguishes immediate cash from haircut receivables and does not assume a quoted haircut is applied to a real balance.
- **Fix:** Expose `receivableHaircutPct` and the pending balance in `get_fsa_payment` for audit transparency.
- **Positive regression:** A pending ARC receivable is valued once with the published haircut and rolls into NAV.
- **Negative regression:** A second settlement on the same crop/year returns a no-op payment marker.

