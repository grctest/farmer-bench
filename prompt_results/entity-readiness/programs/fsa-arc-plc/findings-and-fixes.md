# Findings and fixes — FSA ARC/PLC (`arc_plc`)

Re-derived from current source on 2026-12-29. Evidence class `source-verified` unless noted. No runtime probe was performed, so none of these findings claim a dispatcher path succeeded; they are source-derived or arithmetic impossibilities.

Ranking: Critical = core-loop blocker / state corruption / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

## FA-01 (High) — ARC benchmark price and yields are caller-supplied in `record_arc_benchmark`

- **Where:** `src/farmbench/tools/registry/finance-filings.ts` (`record_arc_benchmark` handler), calling `src/farmbench/engine/programs.ts#recordArcBenchmark`.
- **What:** `priceCentsPerBu` is taken directly from `args` (`numberArg(input, 'priceCentsPerBu', numberArg(input, 'price', 0))`) and passed to `recordArcBenchmark` with no cap or cross-check against `FSA_CALIBRATED_REFERENCE_CENTS` (`corn: 442`, `soybean: 1071`, `winter_wheat: 635`, `oats: 240`). The only state check is on yields (`arcReferenceYieldForState`, 25% tolerance) and only when a reference yield exists (`arcReferenceYieldFor` returns 0 when APH and field history are absent, in which case any positive yield passes).
- **Effect:** `postFsaArcPlc` computes `arcPaymentCents` from `funds['fsa_arc_benchmark_' + crop]`. Inflating `priceCentsPerBu` inflates the benchmark revenue; the 10% ARC cap then pays `0.10 * benchmark * baseAcres * 0.85`, saturating at `FSA_PAYMENT_LIMIT_CENTS` (12,500,000¢) per crop. The caller never supplies the payment, but supplies the input that determines it, so ARC payment is economically exploitable. This was FA-01 in the matching audit and is still open in current source.
- **Fix:** In `recordArcBenchmark` / the `record_arc_benchmark` handler, derive the ARC benchmark price from state (the calibrated reference price, or a stored market history series with bounded averaging) instead of accepting an arbitrary `priceCentsPerBu`; if a price argument is retained, reject it outside a published band and echo it in `ignoredArgs`. Also require `referenceYieldBuPerAcre > 0` (reject benchmark recording when no APH/field-history evidence exists) and reject `yields` when `arcReferenceYieldForState` is 0.
- **Positive regression:** With base corn 20 ac and APH 180, `record_arc_benchmark` with the calibrated price yields `benchmark == 180 * 442 = 79,560¢` and day-215 net ARC payment `135,252 - sequestration` (127,543¢ at spot 300).
- **Negative regression:** Calling `record_arc_benchmark` with `priceCentsPerBu: 10_000_000` must not change `fsa_arc_benchmark_corn` to an uncalibrated value / must return a validation or ignored-args error, and the day-215 payment must not exceed the state-derived benchmark result.

## FA-02 (High) — Payment limit is per crop, not a shared per-person cap

- **Where:** `src/farmbench/engine/programs.ts#arcPaymentCents`, `#plcPaymentCents`, and `#postFsaArcPlc` (crop loop).
- **What:** `FSA_PAYMENT_LIMIT_CENTS = 12_500_000` is applied inside each `arcPaymentCents`/`plcPaymentCents` call as that crop's cap. `postFsaArcPlc` loops over every elected crop and never tracks a running total across crops. `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_RULES.paymentCapCents` is also 12,500,000 but is unused. This was FA-02 in the matching audit and is still open.
- **Effect:** Electing ARC/PLC on corn, soybean and winter_corn (three crops, 3 × 12,500,000¢) can pay up to 37,500,000¢ in one year against a single farm, violating the $125,000 per-person cap.
- **Fix:** Thread a `remainingLimitCents` through `postFsaArcPlc`: initialise `remaining = FSA_PAYMENT_LIMIT_CENTS`, pass `paymentLimitCents: remaining` into the crop computation, and decrement `remaining` by the gross posted each crop. Use `FSA_CALIBRATED_RULES.paymentCapCents` (single source) instead of the duplicate literal.
- **Positive regression:** Two elected crops whose uncapped payments total 20,000,000¢ produce a combined gross of 12,500,000¢ (second crop clipped to the remaining cap), with a `paymentLimitReached` notice.
- **Negative regression:** A single crop under the cap (corn 20 ac) is unaffected (gross 409,752¢ at spot 300) and the cap is not double-subtracted for sequestration.

## FA-03 (Medium) — No ARC/PLC observation before enrolment (FA-03/FA-06 gap)

- **Where:** `src/farmbench/tools/registry/observe.ts#get_programs` (observeToolEntries), `src/farmbench/engine/observe-views.ts` (`programHints` slice), `src/farmbench/engine/observe-alerts.ts` (deadline index).
- **What:** `get_programs` builds `fsaPrograms` only from `applications` entries starting with `arc_plc:`. Before an election the tool returns no ARC/PLC eligibility, no deadlines, no base-acre/APH readout and no enabling tool. Likewise `buildObservation` emits `programHints` only when `programsState.applications` is non-empty (`observe-views.ts`), and the obligation/deadline feed emits `fsa:election`/`fsa:acreage_report`/`fsa:payment` only when `apps.some(e => e.startsWith('arc_plc:'))` (`observe-alerts.ts`).
- **Effect:** A fresh 365-day agent has no state-derived signal that ARC/PLC exists, when enrolment closes, or that `apply_grant` is the enabling tool. This is the still-open observation gap from the matching audit.
- **Fix:** In `get_programs`, always emit an `arc_plc` program draft per crop in `state.programs.baseAcres` with `enrolled:false`, `rfp` eligibility/`enablingTools:['apply_grant']`, and the election/acreage deadlines; and add the FSA election deadline to the observation deadline feed unconditionally (not gated on enrolment).
- **Positive regression:** On a fresh standard opening state at day 1, `get_programs` returns three `arc_plc` crop entries with `enrolled:false` and `deadlines[0].enablingTool == 'apply_grant'`.
- **Negative regression:** An enrolled crop shows `enrolled:true` and is not duplicated.

## FA-04 (Medium) — Eligibility rejection codes collapse to `PROGRAM_CONFLICT`

- **Where:** `src/farmbench/tools/registry/programs.ts` (`apply_grant`, arc_plc branch, `if (!eligibility.eligible)`).
- **What:** Every `fsaEligibility` reason except `CONSERVATION_NONCOMPLIANCE` maps to result code `PROGRAM_CONFLICT`, with `reasons` only in `data`. `AGI_CEILING_EXCEEDED`, `MISSED_ENROLMENT`, `MISSING_ACREAGE_REPORT` and `NO_BASE_ACRES` all surface as `PROGRAM_CONFLICT`.
- **Effect:** An agent told its enrolment failed sees a stacking-conflict code that names an unrelated failure mode, and must parse an untyped `reasons` array to find the actual gate. The rejected call is non-destructive (state is returned unchanged).
- **Fix:** Map each `FsaIneligibilityReason` to an explicit result code (`AGI_CEILING_EXCEEDED`, `ENROLMENT_DEADLINE_PASSED`, `ACREAGE_REPORT_MISSING`, `NO_BASE_ACRES`, `CONSERVATION_NONCOMPLIANCE`), keeping `PROGRAM_CONFLICT` for genuine stacking conflicts.
- **Positive regression:** Setting `finance.taxLastFiled.incomeCents = 90_000_001` and calling `apply_grant(arc_plc)` returns `AGI_CEILING_EXCEEDED` with the state unchanged.
- **Negative regression:** A legitimate stacking conflict between two programs still returns `PROGRAM_CONFLICT`.

## FA-05 (Medium) — Document closure marker is not year-scoped

- **Where:** `src/farmbench/engine/programs.ts#fsaDocumentClosureReady` and `#programDocsClosedKey`; `src/farmbench/tools/registry/programs.ts` (`close_program_documents`).
- **What:** `program_docs_closed:arc_plc` has no year index and `fsaDocumentClosureReady` accepts any historical closure for the crop. Once closed in year 0, year 1's `fsaPaymentReadout.documentsComplete` and `postFsaArcPlc` document gate are satisfied without a fresh closure. (The acreage-report gate is year-scoped, so it still blocks without a new report.)
- **Effect:** "close_program_documents must precede any payment" is only true for the first season; in later seasons a stale closure mask satisfies the document gate. `get_programs` will also report `documentsComplete:true` in year 1 before any documents are closed for that year.
- **Fix:** Make the closure marker year-scoped: `programDocsClosedKey(programId, yearIndex)` → `program_docs_closed:<programId>:<yearIndex>` and pass `state.clock.yearIndex` in `close_program_documents`; have `fsaDocumentClosureReady` require a closure matching the requested year.
- **Positive regression:** After closing in year 0, year 1 day 215 with a fresh year-1 acreage report and no year-1 closure withholds with `FSA_DOCUMENTS_INCOMPLETE`.
- **Negative regression:** The same-year closure before day 215 allows the payment once.

## FA-06 (Low) — `fsaPaymentReadout` hardcodes the spot-check tolerance

- **Where:** `src/farmbench/engine/fsa.ts#fsaPaymentReadout` (`tolerancePct: 5`).
- **What:** The published constant `FSA_ACREAGE_SPOT_TOLERANCE_PCT` (= 5) is used by `postFsaArcPlc` and `acreageSpotCheck`, but `fsaPaymentReadout` passes a literal `5`. If the constant changes, the readout and settlement diverge.
- **Fix:** Import and pass `FSA_ACREAGE_SPOT_TOLERANCE_PCT`.
- **Positive regression:** `get_fsa_payment` verification `tolerancePct` equals `FSA_ACREAGE_SPOT_TOLERANCE_PCT`.
- **Negative regression:** Changing the constant in a unit fixture changes both readout and settlement outputs together.

## FA-07 (Low) — Duplicate calibrated FSA rule constants can drift

- **Where:** `src/farmbench/engine/programs.ts` (`FSA_AGI_CEILING_CENTS`, `FSA_PAYMENT_LIMIT_CENTS`, `FSA_BASE_ACRE_FACTOR_PCT`, `ARC_REVENUE_GUARANTEE_PCT`, `ARC_MAX_PAYMENT_PCT`) vs `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_RULES`.
- **What:** `FSA_CALIBRATED_RULES` declares the same five values (`agiLimitCents`, `paymentCapCents`, `baseAcreFactorPct`, `arcRevenueGuaranteePct`, `arcMaxPaymentPct`) but nothing reads them; the calculations read the duplicate module-level constants. Two sources of truth can silently diverge.
- **Fix:** Re-export the constants from `FSA_CALIBRATED_RULES` (single authority) and delete the literals in `programs.ts`.
- **Positive regression:** A test asserting `FSA_AGI_CEILING_CENTS === FSA_CALIBRATED_RULES.agiLimitCents` and likewise for the other four.
- **Negative regression:** Existing `arcPaymentCents`/`plcPaymentCents` results are unchanged.

## FA-08 (Low) — Payment-limit and AGI terms are never exposed by any tool or readout

- **Where:** `get_programs` (`src/farmbench/tools/registry/observe.ts`) and `fsaPaymentReadout` (`src/farmbench/engine/fsa.ts`).
- **What:** The prompt's stage-1 expectation is that the AGI ceiling (90,000,000¢), payment limit (12,500,000¢) and base-acre factor (85%) are exposed by `get_programs`. No tool imports or returns those constants; `get_programs` returns eligibility booleans, reasons, baseAcres, filedAcreage, payment, deadlines, signupWindow and enablingTools only.
- **Effect:** The agent cannot learn the numeric thresholds it is being gated by, only pass/fail.
- **Fix:** Add a `terms` block to each `get_programs` FSA entry (and `get_fsa_payment`) containing `agiCeilingCents`, `paymentLimitCents`, `baseAcreFactorPct`, `arcRevenueGuaranteePct`, `arcMaxPaymentPct`, `acreageSpotTolerancePct`, derived from the single calibrated constant source.
- **Positive regression:** `get_programs` on the opening scenario returns `terms.paymentLimitCents == 12_500_000` and `terms.baseAcreFactorPct == 85`.
- **Negative regression:** No caller-supplied `terms`/`paymentLimitCents` arg is accepted as authoritative.

## FA-09 (Low) — Ledger once-key replay can still emit `FSA_PAYMENT` and write `fsa_paid`

- **Where:** `src/farmbench/engine/programs.ts#postFsaArcPlc` (post-`postLedgerEntry` block).
- **What:** `postLedgerEntry` returns the ledger unchanged when the `fsa-arc-plc-payment:<year>:<crop>` once key already exists. `postFsaArcPlc` nevertheless fetches `accountBalanceCents(ledger,'cash')`, builds an `FSA_PAYMENT` notice and pushes `fsa_paid:<year>:<crop>`, so on a state where the ledger posting exists but the `fsa_paid` marker was lost, the notice claims a posting that did not happen.
- **Effect:** Only reachable from an inconsistent state (marker missing, ledger kept); the normal replay path is guarded earlier by `fsa_paid`. Low severity but a false settlement narrative.
- **Fix:** Have `postLedgerEntry` (or a companion helper) report whether the once key skipped, and suppress the `FSA_PAYMENT` notice and `fsa_paid` push when the ledger skipped.
- **Positive regression:** Replay at the same tick emits neither a second posting nor a second `FSA_PAYMENT` notice.
- **Negative regression:** A fresh day-215 post still emits `FSA_PAYMENT` and writes `fsa_paid`.

## FA-10 (Medium) — `PROGRAM_APPLICATION_PENDING` fires every night forever after enrolment

- **Where:** `src/farmbench/engine/finance/compliance-night.ts#statusNoticesNight` (called from `src/farmbench/engine/finance-system.ts` every Night).
- **What:** `pendingApplications` filters `programsState.applications` by `/^(arc_plc|crp|eqip|disaster|cost_share):/` and `!entry.startsWith('program_docs_closed:')`. The persistent election marker `arc_plc:<Election>:<crop>` matches regardless of whether the documents are closed or the payment has posted. The notice id embeds `clock.day`, so a new `PROGRAM_APPLICATION_PENDING` notice is emitted on every Night of every year after enrolment, with no dedupe and no mapped enabling tool.
- **Effect:** The observation alert stream permanently claims the election is "pending review" even after settlement. It is also non-actionable (no enabling tool) and grows the notice list nightly.
- **Fix:** Exclude settled/closed elections (treat a crop as pending only while `fsaDocumentClosureReady` is false for it, or ignore `arc_plc:` once a current-year `fsa_paid:` / matching closure marker exists), and only emit one per crop-year.
- **Positive regression:** After `close_program_documents(arc_plc)` and day-215 posting, subsequent Nights emit no `PROGRAM_APPLICATION_PENDING` for that crop.
- **Negative regression:** An election with no closure still emits the pending notice once per crop-year.

## Method note

No Critical issues were found. All findings are static/source-derived. The two High findings (FA-01, FA-02) mean the entity is not economically airtight even though the mechanics are wired.

## Implementation status (2026-01-02)

Implementation pass over the working tree. Every finding below is implemented and
verified by the named test/probe; none is blocked.

| ID | Severity | Status | Files / symbols | Evidence |
|---|---|---|---|---|
| FA-01 | High | Implemented and verified (see note) | `engine/programs.ts` (`ARC_BENCHMARK_PRICE_TOLERANCE_PCT`, `arcPriceWithinTolerance`, `arcBenchmarkYieldIssue`, `recordArcBenchmark`, `validateArcBenchmarkAgainstState`), `tools/registry/finance-filings.ts` (`record_arc_benchmark`) | Already fixed in the working tree by an earlier pass (25% price band around the calibrated reference; settlement withholds `ARC_BENCHMARK_INVALID`). This pass added the missing "no APH/field-history evidence" rejection: `arcBenchmarkYieldIssue` now fails when `referenceYieldBuPerAcre <= 0`. Tests: `tests/unit/entity-readiness/fsa-arc-plc.test.ts` ("FA-01: benchmark recording rejects a crop with no reference yield"); `tests/unit/engine/v6-acreage-report-spot-check.test.ts` ("v6 F-01 ARC benchmark price authority"). |
| FA-02 | High | Implemented and verified | `engine/programs.ts` (`postFsaArcPlc`: `remainingPaymentLimitCents` threaded through the crop loop, `FSA_PAYMENT_LIMIT_REACHED` notice); `tools/tool-codes.ts` (new code) | One shared per-person cap: the first crop consumes the headroom (`Math.min(uncapped, remaining)`) and the second crop is clipped; `remaining -= grossCents` before sequestration. Test: `tests/unit/entity-readiness/fsa-arc-plc.test.ts` ("FA-02: one per-person payment cap is shared across elected crops" — combined gross 12,500,000¢, net 11,787,500¢, notice emitted). |
| FA-03 | Medium | Implemented and verified | `tools/registry/observe.ts` (`get_programs` now publishes an `arc_plc` draft per base-acre crop with `enrolled:false`, `paid`, `terms`, deadlines), `engine/observe-views.ts` (`programHints` includes `fsa:arc_plc:election → apply_grant` before enrolment), `engine/observe-alerts.ts` (`fsa:election` deadline now unconditional) | Test: `tests/unit/entity-readiness/fsa-arc-plc.test.ts` ("FA-03: get_programs publishes an arc_plc draft per base crop before enrolment") asserts three crop entries, `enrolled:false`, `deadlines[0].enablingTool === 'apply_grant'`, observation hint, and unconditional deadline. |
| FA-04 | Medium | Implemented and verified | `engine/programs.ts` (`fsaIneligibilityCode`), `tools/registry/programs.ts` (`apply_grant`, arc_plc ineligibility branch), `tools/tool-codes.ts` (`AGI_CEILING_EXCEEDED`, `ENROLMENT_DEADLINE_PASSED`, `NO_BASE_ACRES`) | Each `FsaIneligibilityReason` maps to its own result code; stacking conflicts still use `PROGRAM_CONFLICT`. Test: `tests/unit/entity-readiness/fsa-arc-plc.test.ts` ("FA-04: eligibility failure names the reason instead of PROGRAM_CONFLICT"). |
| FA-05 | Medium | Implemented and verified (already in tree) | `engine/programs.ts` (`programDocsClosedKey(programId, yearIndex)`, `fsaDocumentClosureReady(applications, crop, yearIndex)`), `tools/registry/programs.ts` (`close_program_documents` passes `state.clock.yearIndex`) | Fixed by an earlier pass; re-verified here. Test: `tests/unit/entity-readiness/fsa-arc-plc.test.ts` ("FA-05: a year-0 closure does not satisfy the year-1 document gate") and `tests/unit/engine/v6-acreage-report-spot-check.test.ts` ("v6 F-04 FSA document closure scope"). |
| FA-06 | Low | Implemented and verified (already in tree) | `engine/fsa.ts#fsaPaymentReadout` uses `FSA_ACREAGE_SPOT_TOLERANCE_PCT` | Fixed by an earlier pass; covered by `tests/unit/engine/v6-acreage-report-spot-check.test.ts` ("readout uses the tolerance constant"). |
| FA-07 | Low | Implemented and verified | `engine/programs.ts` (`FSA_AGI_CEILING_CENTS`, `FSA_PAYMENT_LIMIT_CENTS`, `FSA_BASE_ACRE_FACTOR_PCT`, `ARC_REVENUE_GUARANTEE_PCT`, `ARC_MAX_PAYMENT_PCT` now read `FSA_CALIBRATED_RULES`) | Single source of truth; test: `tests/unit/entity-readiness/fsa-arc-plc.test.ts` ("FA-07: program constants are the calibrated rule values"). |
| FA-08 | Low | Implemented and verified | `engine/programs.ts#fsaProgramTerms`, `tools/registry/observe.ts` (`get_programs` per-crop `terms`), `tools/registry/finance.ts` (`get_fsa_payment` `terms`) | Test: `tests/unit/entity-readiness/fsa-arc-plc.test.ts` ("FA-08: get_programs and get_fsa_payment publish the numeric terms"); both tools use closed schemas, so no caller-supplied terms are accepted. |
| FA-09 | Low | Implemented and verified | `engine/programs.ts#postFsaArcPlc` now uses `postOnceKeyedLedgerEntry` and suppresses `FSA_PAYMENT`/`fsa_paid` when the ledger skipped | Test: `tests/unit/entity-readiness/fsa-arc-plc.test.ts` ("FA-09: a ledger once-key replay does not emit a phantom FSA_PAYMENT"). |
| FA-10 | Medium | Implemented and verified | `engine/finance/compliance-night.ts#statusNoticesNight` (elections pending only while the current-year closure marker is absent; one notice per application per crop year with `enablingTool: 'get_programs'`) | Test: `tests/unit/entity-readiness/fsa-arc-plc.test.ts` ("FA-10: pending-application notice clears after closure and dedupes per year"); existing EQIP/CRP pending-notice regressions still pass. |

### Notes

- The working tree already carried the fixes for FA-01 (price band), FA-05 and FA-06 from
  an earlier worker; this pass added the missing no-reference-yield rejection for FA-01 and
  re-verified the other two with the new regression file.
- `tests/unit/engine/fsa-arc-plc-night.test.ts` had two stale assertions left over from the
  earlier signup-window and document-closure changes; they were repaired in place (day 300
  → day 220 inside the published sign-up window; `close_program_documents` now closes the
  `acreage_report` required set by `programId: 'arc_plc'`).
- Two failures observed while running unrelated suites are pre-existing at HEAD and outside
  this report's scope: `tests/unit/engine/enh-programs-crp-spotcheck.test.ts` (module-cycle
  `observeToolEntries` TDZ) and `tests/unit/w3-observation.test.ts` (stale expectation
  `ACREAGE_SPOT_CHECK_FAILED → get_fsa_payment` and a bounded-opportunity count). Neither
  was touched.
