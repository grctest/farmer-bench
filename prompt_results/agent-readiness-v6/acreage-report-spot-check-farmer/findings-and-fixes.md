# Findings and fixes — the acreage-report and spot-check farmer (v6 re-run, 2026-11-29)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime probe. Statuses are **source-verified** against current `src/farmbench`. Severity: Critical · High (dead capability/materially misleading/exploitable/major compliance gap) · Medium (partial mechanic/hidden state/agent friction) · Low (localized drift). No fix was applied.

## A-01 — Two FSA deadline authorities are published and both are accepted by the handler

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `engine/programs.ts:119#FSA_ENROLMENT_DEADLINE_DAY = 30` is published as a day-30 `fsa_election` deadline (`tools/registry/finance.ts:199`, `tools/registry/observe.ts:1316`). The calibrated signup window is published by `fsaSignupOpen` (`engine/calibrated-finance.ts:301`) at `observe.ts:1331-1333` and `fsa.ts:108`. `apply_grant` accepts an election if **either** window is open (`tools/registry/programs.ts:605-608`). `fsa.ts:42-43` even declares `signupWindowUnenforced` but hard-codes it false at `:109`.
- **Why it matters:** An agent reading `get_upcoming_obligations` concludes elections closed on day 30 and never files in the Sep–Dec window; a reader of `get_fsa_payment`/`get_programs` sees the opposite. The deadline-accuracy edge is undermined by a contradictory observation.
- **Fix (exact symbol):** make one authority — publish the calibrated window in `src/farmbench/tools/registry/finance.ts#financeToolEntries` and `src/farmbench/engine/observe-alerts.ts`, keep day 30 only as a legacy alias in `data.deadlineBasis`, and remove the OR from `src/farmbench/tools/registry/programs.ts#programsToolEntries`.
- **Positive regression:** on day 260, obligation reads and `apply_grant` both show the election open. **Negative regression:** on day 100, both reads show it closed and `apply_grant` returns `DEADLINE_PASSED` with the published window.

## A-02 — Program applications, filings and receivables are not covered by the invariant hub

- **Severity:** Medium · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `programsState` appears only in `engine/state/types.ts:435`; no `assertProgramsState` exists in `engine/state/invariants*.ts` (`assertStateInvariants` at `invariants.ts:115` delegates to insurance/foundation/livestock/community/waste/manure/coverage groups). Applications, filed-acre keys and receivables are written by `programs.ts` and read by `fsa.ts`/`finance.ts`.
- **Why it matters:** A corrupt or duplicate application key can reach Night settlement without a phase-boundary failure, which the invariant contract promises for other seams.
- **Fix (exact symbol):** add `assertProgramsState` in `src/farmbench/engine/state/invariants.ts` checking unique application keys, bounded receivables, filed-acre year/day ranges and one paid marker per crop/year, and call it from `assertStateInvariants`.
- **Positive regression:** a duplicate `fsa_arc_plc:corn` application fails `assertStateInvariants` at the next tick. **Negative regression:** a well-formed application and one payment marker pass with no new violation.

## A-03 — Acreage filed acres are caller-supplied at filing and only checked against state at payment

- **Severity:** Medium · **Status:** Open, **source-verified**; runtime not re-probed. Partial mitigation noted below.
- **Evidence:** `file_acreage_report` (`tools/registry/finance.ts:1311-1415`) accepts a positive acre number keyed by crop/year and returns `OK` with crop/filedAcres/yearIndex/key/deadlineDay/filedDay — no `previewVerdict`. `apply_grant answers.filedAcres` behaves similarly (`tools/registry/programs.ts`). State-derived checking happens at payment through `fsaPlantedAcresForCrop`/`acreageSpotCheck` in `postFsaArcPlc` (`engine/programs.ts:1260-1262`). **New since prior audit:** `get_fsa_payment` now returns `acreageSpotCheck: readout.verification` (`finance.ts:1287`, `engine/fsa.ts:47,88-95`), so the same check is previewable through a read tool.
- **Why it matters:** By design ("free will with fines") a sloppy report can be filed without an immediate signal that it will fail. The preview now exists but the agent must call a second tool after filing.
- **Fix (exact symbol):** return a `previewVerdict` from `src/farmbench/tools/registry/finance.ts#file_acreage_report` using the same `fsaPaymentReadout` supplied by `get_fsa_payment`, with `pass`/`withhold` and the evidence source.
- **Positive regression:** filing acres 20% above planted returns `previewVerdict: WITHHOLD` and still records the filed value. **Negative regression:** filing within 5% of state-derived planted acres returns `PASS` and payment posts on `FSA_PAYMENT_DAY`.

## A-04 — Receivable haircut is live but its provenance is not surfaced in the payment readout

- **Severity:** Low · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `fsaReceivableValuation` (`engine/programs.ts:273`) is consumed in settlement; `fsaNetPaymentCents` applies sequestration (`engine/calibrated-finance.ts:318`); both are read by `fsaPaymentReadout` (`engine/fsa.ts:144`), which reports `signupWindowOpen` and `verification` but no haircut percentage or pending balance. A source scan finds no `receivableHaircutPct` symbol.
- **Why it matters:** No defect, but the audit must distinguish immediate cash from haircut receivables and not assume a quoted haircut is applied to a real balance.
- **Fix (exact symbol):** expose `receivableHaircutPct` and the pending balance in `src/farmbench/engine/fsa.ts#fsaPaymentReadout` for audit transparency.
- **Positive regression:** a pending ARC receivable is valued once with the published haircut and rolls into NAV. **Negative regression:** a second settlement on the same crop/year returns a no-op payment marker.

## Status changes versus the prior v6 audit

| Prior finding | Status now | Evidence |
|---|---|---|
| A-01 deadline contradiction | still open | source-verified (`programs.ts:605`, `finance.ts:199`, `observe.ts:1316`) |
| A-02 no program invariant | still open | source-verified (`types.ts:435`) |
| A-03 no filing preview | still open; **partial mitigation** via `get_fsa_payment` | source-verified (`finance.ts:1287`) |
| A-04 haircut provenance | still open | source-verified (`fsa.ts:144`) |
