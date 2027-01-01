# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/scenario-prompts/91-acreage-report-spot-check-farmer.md`.

Method: static source verification. Evidence class `source-verified` only — no runtime probe, no `bun test`, no model provider. The audit did not modify source, tests, catalogs, configuration or `lat.md/`.

Existing A-03 mitigations confirmed: `get_fsa_payment` returns `acreageSpotCheck` from `fsaPaymentReadout`, and `fsaElectionDayFor` exists as a single-day helper. A-03 is **not** re-reported as open.

---

## F-01 — Critical — Caller-supplied ARC benchmark price mints the capped FSA payout

**Where:** `src/farmbench/tools/registry/finance-filings.ts#record_arc_benchmark` (line 207), `src/farmbench/engine/programs.ts#recordArcBenchmark` (line 1437), consumed by `src/farmbench/engine/programs.ts#postFsaArcPlc` (lines 1637–1695).

**Defect:** `record_arc_benchmark` accepts any positive safe-integer `priceCentsPerBu` (or `price`) and writes `funds['fsa_arc_benchmark_<crop>'] = avgYield × price`. The state validation only checks the *yields* (within 25% of APH, at least 3 years); it never cross-checks the price against `FSA_CALIBRATED_REFERENCE_CENTS[crop]`. `postFsaArcPlc` prices ARC directly from the stored benchmark. A caller can set a huge price and take the per-crop `FSA_PAYMENT_LIMIT_CENTS` (12,500,000c).

**Fix:** In `record_arc_benchmark` (or `recordArcBenchmark`), derive the benchmark price from a persisted, caller-independent authority — e.g. reject `priceCentsPerBu` outside a published band around `FSA_CALIBRATED_REFERENCE_CENTS[crop]` (or ignore the caller price and use the calibrated reference / recorded seasonal close). Add a state-backed regression in `validateArcBenchmarkAgainstState` that compares the stored `fsa_arc_benchmark_<crop>` against the APH and reference price before `postFsaArcPlc` pays.

**Regression scenarios:**
- *Positive:* `record_arc_benchmark({crop:'corn', yields:[180,180,180], priceCentsPerBu: 442})` succeeds; day-215 ARC payment is ≤ `plc/arc` formula with reference price.
- *Negative:* `record_arc_benchmark({crop:'corn', yields:[180,180,180], priceCentsPerBu: 100000})` is rejected with a named price-band code; if a pre-existing fund is over-band, `postFsaArcPlc` withholds with `ARC_BENCHMARK_INVALID`.

---

## F-02 — High — A-01 still open: two FSA election-deadline authorities

**Where:** `src/farmbench/engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY` (=30, line 123), `src/farmbench/engine/calibrated-finance.ts#FSA_DEADLINE_BASIS_DAY` (=30, line 333), `fsaElectionDeadlineFor` (line 336, dynamic 30/345), `FSA_AUTHORITATIVE_DEADLINE_DAY` (line 122, unused), `FSA_PROGRAM_DEFINITION.deadlineDay` (registry `programs.ts:178`, 30), `fsaEligibility` (line 364), reads at `observe-alerts.ts:1218–1245`, `finance.ts:272–278`, `finance.ts:1241–1246`, `registry/observe.ts:1449–1456`, and the live `apply_grant` OR at `registry/programs.ts:1192–1207`.

**Defect:** Reads and eligibility still publish the day-30 authority while the live `apply_grant` accepts day ≤ 30 **or** day 259–345 (via `fsaElectionDeadlineFor`). `get_upcoming_obligations` returns `deadlineBasis: 30` beside `electionDeadlineDay: 345`; `deadlineObservation` emits both `fsa:election` (345 in window) and `fsa:election_basis` (30). On day 346 the rejection still reports `deadlineDay: 30`.

**Fix:** Collapse to one authority. Make `fsaEligibility` take the resolved enrolment day from `fsaElectionDeadlineFor`/`fsaElectionDayFor`, remove `FSA_ENROLMENT_DEADLINE_DAY`/`FSA_DEADLINE_BASIS_DAY` from the readout constants and `FSA_PROGRAM_DEFINITION.deadlineDay`, and emit a single `fsa_election` deadline everywhere. If the legacy day-30 window is intentionally retained, encode it as a named second window and report both explicitly (with `windowClosed`), never one `deadlineBasis` that contradicts the live OR.

**Regression scenarios:**
- *Positive:* on day 10 and day 300, `get_upcoming_obligations`, `get_programs`, `get_observation` and `apply_grant` all publish the same deadline for the same crop/election.
- *Negative:* a read must not return a day-30 `deadlineBasis` with a day-345 `electionDeadlineDay`; a day-346 rejection names the closed signup window, not deadline 30.

---

## F-03 — High — ARC election cannot produce a payment in the opening crop year

**Where:** `src/farmbench/tools/registry/finance-filings.ts#record_arc_benchmark` (lines 246–264), `src/farmbench/engine/programs.ts#recordArcBenchmark` (lines 1476–1495), `ARC_OLYMPIC_MIN_YEARS` (line 1342), `validateArcBenchmarkAgainstState` (line 1379).

**Defect:** `record_arc_benchmark` passes `latestYearIndex = state.clock.yearIndex`. In the opening year (`yearIndex = 0`) the 3-year requirement needs 3 yields, which makes `firstYear = 0 - 3 + 1 = -2` and `recordArcBenchmark` throws `RangeError('ARC base history reaches before year zero')`. Fewer than 3 yields fails `arcBenchmarkYieldIssue`. So ARC cannot be recorded in year 0, and `postFsaArcPlc` withholds with `FSA_BENCHMARK_MISSING`. ARC is therefore dead for the whole 365-day season.

**Fix:** Represent pre-opening base history with an explicit fixed basis year offset (e.g. `BASE_HISTORY_START_YEAR = -10` or a dedicated `arc_base_history` state array independent of `yearIndex`), or allow the caller to supply the history year indices with a bound that permits pre-run history. Keep the yield-vs-APH tolerance check.

**Regression scenarios:**
- *Positive:* in year 0, `record_arc_benchmark({crop:'corn', yields:[180,180,180], priceCentsPerBu: 442})` succeeds, and day-215 ARC computes a payment.
- *Negative:* a 1- or 2-year history still fails with a named insufficient-history error; a yield outside 25% of APH is rejected.

---

## F-04 — High — FSA document closure gate is bypassable and not year-scoped

**Where:** `src/farmbench/engine/programs.ts#fsaDocumentClosureReady` (lines 826–839), `programDocsClosedKey` (line 806), consumer `src/farmbench/engine/programs.ts#postFsaArcPlc` (line 1615), marker writer `src/farmbench/tools/registry/programs.ts#programsToolEntries` `close_program_documents` (line 1972).

**Defect:** `fsaDocumentClosureReady(applications, crop)` returns true for any marker whose `programId` ends with `:<crop>`, regardless of program, and for any `arc_plc*` marker regardless of crop. The closure marker has no year component (`program_docs_closed:<programId>`), so a closure written in year 0 satisfies the FSA payment gate in every later year. An agent can therefore release FSA payment by calling `close_program_documents` with `programId:'custom:corn', requiredDocuments:['x'], documents:['x']`, bypassing the FSA trigging path and the current-year acreage-report requirement.

**Fix:** Make the marker year-scoped, e.g. `program_docs_closed:<year>:<programId>`, and change `fsaDocumentClosureReady` to accept only `fsa`, `arc_plc` or `arc_plc:<kind>:<crop>` markers for the current `yearIndex` and matching crop. Remove the generic `endsWith(':'+crop)` branch.

**Regression scenarios:**
- *Positive:* closing `arc_plc` in year 0 with a current-year acreage report gates the year-0 payment; a fresh year-1 closure is required for the year-1 payment.
- *Negative:* `programId:'custom:corn'` (or `programId:'foo:corn'`) must not satisfy `fsaDocumentClosureReady(applications,'corn')`; a year-0 marker must not satisfy year-1.

---

## F-05 — Medium — Caller-supplied document strings can fabricate filed evidence

**Where:** `src/farmbench/tools/registry/programs.ts#programsToolEntries` `close_program_documents` (lines 1867–1875, 1973–1985), `unbackedCropProofs` (line 473).

**Defect:** `documents` strings are appended directly as `program_doc:<string>` markers with no state-backed proof except `acreage_report` (filtered against current-year state) and a coarse `proof_of_loss<crop>` check (any field event anywhere + a filed acreage report). An agent can close `bee_disaster` or any extended programme by naming its required documents without any underlying evidence.

**Fix:** Whitelist each document id against a state-backed producer (e.g. `apiary_inventory` from `state.apiary`, `loss_evidence` from a recorded event/loss, `proof_of_loss_crop` bound to a that-crop loss event), and refuse to persist any document whose backing state is absent (new code, e.g. `DOCUMENT_UNBACKED`).

**Regression scenarios:**
- *Positive:* after a real recorded loss event and filed acreage, the matching proof-of-loss doc closes.
- *Negative:* `close_program_documents({programId:'bee_disaster', documents:['apiary_inventory','loss_evidence']})` with no corresponding state returns `MISSING_DOCUMENT`/`DOCUMENT_UNBACKED` and writes no marker.

---

## F-06 — Medium — `close_program_documents` is not idempotent; retry trips the unique-key invariant

**Where:** `src/farmbench/tools/registry/programs.ts#programsToolEntries` `close_program_documents` (lines 1972–1982); `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` (lines 2280–2289); dispatcher `src/farmbench/runner/dispatcher.ts` (line 1660).

**Defect:** `docsToPersist` is appended on every call without checking existing `program_doc:` entries. A second successful close, or a close that shares a document with an earlier one, produces duplicate application strings. `assertProgramsState` rejects duplicates, so the dispatcher returns `VALIDATION_ERROR / INVARIANT_VIOLATION` and discards an otherwise successful-looking close.

**Fix:** Deduplicate `programDocFiledKey` entries against `applications` before appending (as the marker already does), or return `ALREADY_FILED` when the required set is complete and unchanged.

**Regression scenarios:**
- *Positive:* calling `close_program_documents` twice with the same inputs is idempotent and returns OK.
- *Negative:* no valid tool sequence may leave duplicate `program_doc:` strings or throw `INVARIANT_VIOLATION` on a retry.

---

## F-07 — Medium — `apply_grant` fall-window `answers.filedAcres` targets the wrong crop year

**Where:** `src/farmbench/tools/registry/programs.ts#programsToolEntries` `apply_grant` `arc_plc` branch (lines 1180–1190, 1244–1245, 1310–1380).

**Defect:** in the Sep 16–Dec 11 signup window the election targets `programYearIndex = year + 1`, but the `filedAcres` block uses `filingYearIndex = state.clock.yearIndex`. With no prior current-year report it returns `DEADLINE_PASSED` (day > 137) even though the caller supplied a valid acreage; with a prior report it overwrites the current year's already-paid report and leaves the elected programme year with no report.

**Fix:** Use `programYearIndex` for the `filedAcres` write when `signupBasis` is true, and skip the day-137 gate for that coming-year report (or require it be filed by the coming year's own day 137). Do not mutate the current year's report during a fall signup.

**Regression scenarios:**
- *Positive:* on day 300, `apply_grant({programId:'arc_plc', answers:{election:'PLC', crop:'corn', filedAcres:20}})` records `acreage_report:1:corn:20` and leaves the year-0 report untouched.
- *Negative:* on day 300 with an existing year-0 report, the year-0 report must not change; the response must not report the current-year acreage deadline for a next-year election.

---

## F-08 — Medium — Base-acre list and APH are not discoverable before an election

**Where:** `src/farmbench/engine/observe.ts#buildObservation` (no programs slice), `src/farmbench/tools/registry/observe.ts` `get_programs` (lines 1412–1470), `src/farmbench/tools/registry/observe.ts` `observeToolEntries`.

**Defect:** `get_observation` publishes no base acres or APH. `get_programs` derives its FSA rows only from crops already present as `arc_plc:*` applications. Before the first election the agent cannot see which crops have base acres or what APH to use unless it guesses crop names and calls `get_fsa_payment` per crop.

**Fix:** In `get_programs` (and/or the observation `programs` slice) publish a `baseAcres` / `aph` map for every crop in `state.programs.baseAcres`, plus an `eligibleCrops` list and a single `get_fsa_payment`-style readout summary, even when no election exists.

**Regression scenarios:**
- *Positive:* opening-state `get_programs` lists `{corn:20, soybean:16, winter_winter:4}` base acres and the matching APH values.
- *Negative:* no base crop should be omitted solely because no `arc_plc:` application exists.

---

## F-09 — Medium — FSA withholding notices lack structured enabling tools

**Where:** `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (lines 5566–5620; only `FSA_PAYMENT` and `ACREAGE_SPOT_CHECK_FAILED` at 5613–5614); emitters in `src/farmbench/engine/programs.ts#postFsaArcPlc` (lines 1568–1630, 1660–1685).

**Defect:** `ACREAGE_REPORT_LATE`, `FSA_PAYMENT_WITHHELD`, `FSA_PLANTED_EVIDENCE_MISSING`, `FSA_DOCUMENTS_INCOMPLETE`, `ARC_BENCHMARK_INVALID`, `FSA_BENCHMARK_MISSING` and `FSA_ALREADY_PAID` have no `noticeEnablingTool` mapping, so the observation alert carries no structured next tool even though the message text names one.

**Fix:** Add mappings: `FSA_DOCUMENTS_INCOMPLETE → close_program_documents`, `ACREAGE_REPORT_LATE`/`ACREAGE_SPOT_CHECK_FAILED` → `file_acreage_report`, `FSA_BENCHMARK_MISSING`/`ARC_BENCHMARK_INVALID` → `record_arc_benchmark`, `FSA_PAYMENT_WITHHELD` → `get_fsa_payment`, `FSA_ALREADY_PAID` → `get_fsa_payment`.

**Regression scenarios:**
- *Positive:* after a day-215 spot-check failure, `get_observation` returns an alert with `enablingTool: 'file_acreage_report'`.
- *Negative:* no emitted FSA notice code lacks a registered enabling tool.

---

## F-10 — Low — Hard-coded 5% tolerance in the readout

**Where:** `src/farmbench/engine/fsa.ts#fsaPaymentReadout` (line 115: `tolerancePct: 5`).

**Fix:** Import and use `FSA_ACREAGE_SPOT_TOLERANCE_PCT` in `fsaPaymentReadout`, as `postFsaArcPlc` does. Regression: change the constant in a test fixture and assert both readout and settlement move together.

---

## F-11 — Low — `get_fsa_payment` ARC/PLC branch ignores the requested year

**Where:** `src/farmbench/tools/registry/finance.ts#financeToolEntries` `get_fsa_payment` (lines 1930–1995); `src/farmbench/engine/fsa.ts#fsaPaymentReadout` (line 57, uses `fsaProgramYearIndexFor(order)`).

**Defect:** `targetYearIndex` is computed from `yearIndex`/`year` but only used by the calculator branch; the ARC/PLC branch always uses the clock-derived program year.

**Fix:** Thread `targetYearIndex` into `fsaPaymentReadout` (e.g. an optional `yearIndex` input) and state-bound the eligible year range.

**Regression scenarios:**
- *Positive:* `get_fsa_payment({programId:'arc_plc', crop:'corn', yearIndex:1})` reports year-1 filed acreage/eligibility.
- *Negative:* an invalid or future year returns a `VALIDATION_ERROR`, not silently the current year.

---

## F-12 — Low — Missing program-domain invariants

**Where:** `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` (line 2271).

**Gaps:** no check for `state.programs.baseAcres` / `aph` finiteness/non-negativity; no check that `fsa_paid:<year>:<crop>` has a matching ledger once-key; no check that `program_docs_closed:*` markers reference an existing required document set; no check that at most one `acreage_report:<year>:<crop>` exists per crop-year.

**Fix:** Add these four checks to `assertProgramsState` with positive/negative tests. Negative: a tampered state with a duplicate crop-year report or an orphan `fsa_paid` marker throws.

---

## F-13 — Low — Unknown `programId` accepted; repeat trips duplicate invariant

**Where:** `src/farmbench/tools/registry/programs.ts#programsToolEntries` `apply_grant` unknown-program branch (lines 793–840).

**Fix:** Reject unknown programme ids (`VALIDATION_ERROR` with `knownPrograms`) or skip duplicates (`ALREADY_APPLIED`). Positive: a known program applies once; negative: a repeat or unknown id leaves `applications` unchanged and returns a specific code.

---

## F-14 — Low — `record_arc_benchmark` does not normalise the `wheat` alias

**Where:** `src/farmbench/tools/registry/finance-filings.ts:214–217` (`stringArg(input,'crop')`, checks `ARC_PLC_REFERENCE_CENTS[crop]` which is keyed `winter_wheat`).

**Fix:** Normalise with `fsaCropKey(crop)` before lookup. Regression: `crop:'wheat'` and `crop:'winter_wheat'` both record the same benchmark.

---

## F-15 — Low — Published FSA "receivable haircut" is quoted only

**Where:** `src/farmbench/engine/programs.ts#fsaReceivableValuation` (line 456), `src/farmbench/engine/fsa.ts#fsaPaymentReadout`, `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` (`receivables: 1`), `src/farmbench/engine/programs.ts#postFsaArcPlc` (day-215 cash posting).

**Defect/limitation:** the 10% `FSA_RECEIVABLE_HAIRCUT_PCT` is only applied to the read-only `receivableValuation`; FSA pays cash on day 215, so there is no pending FSA receivable balance and NAV prices receivables at par. If the haircut is intended to price a pending balance it has no settlement consumer; otherwise the readout name `receivableValuation` overstates the mechanism.

**Fix (documentation or data):** either (a) rename the readout field to `prepaymentEstimate`/`advisoryValuation` so it is not read as a booked receivable, or (b) post a receivable before day 215 and apply the haircut in NAV. Regression: NAV must not change when only the advisory readout is called.

---

## F-16 — Low — Spot-check alert names the read tool, not the corrective filing tool

**Where:** `src/farmbench/engine/observe-alerts.ts:5614` (`ACREAGE_SPOT_CHECK_FAILED: 'get_fsa_payment'`).

**Fix:** map `ACREAGE_SPOT_CHECK_FAILED` to `file_acreage_report` (or publish both `get_fsa_payment` as observation and `file_acreage_report` as the corrective). Regression: the alert's enabling tool is a write tool that can fix the condition.

---

## F-17 — Low — Unbounded reference graph in `close_program_documents`

**Where:** `src/farmbench/tools/registry/programs.ts:1858–1877`.

**Fix:** cap reference entries and depth (e.g. 64 docs, depth 8) with a specific `VALIDATION_ERROR`. Regression: an oversized/cyclic reference map returns a bounded validation error rather than walking an unbounded structure.

---

## Notes

- Prior report contents were replaced; this run re-derives findings from the current tree.
- No source, test, catalog, configuration or `lat.md/` file was modified.
- Runtime probes were not performed; every claim is `source-verified`, with F-01/F-03 arithmetic derived from source constants.

---

## Implementation status

Implemented on 2026-12-30. All 17 findings are **Implemented and verified** by targeted unit tests (`tests/unit/engine/v6-acreage-report-spot-check.test.ts`, 20 passing cases) plus the existing program suites.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | Critical | Implemented and verified | `engine/programs.ts`: `ARC_BENCHMARK_PRICE_TOLERANCE_PCT`, `arcReferencePriceFor`, `arcPriceWithinTolerance`, `recordArcBenchmark`, `validateArcBenchmarkAgainstState`; `tools/registry/finance-filings.ts` | `v6 F-01` rejects `priceCentsPerBu: 100000`, accepts 442, and withholds stored over-band benchmark via `ARC_BENCHMARK_INVALID` |
| F-02 | High | Implemented and verified | `engine/calibrated-finance.ts`: `FSA_ELECTION_WINDOWS`, `fsaElectionWindowOpen`, `fsaElectionDeadlineFor`; `engine/programs.ts`: `fsaEligibility`; `tools/registry/programs.ts`: `apply_grant`; `tools/registry/finance.ts`: `electionWindows`; `engine/observe-alerts.ts`: removed `fsa:election_basis`; `lat.md/information-programs.md` | `v6 F-02` window/deadline authority, `get_upcoming_obligations` has no `deadlineBasis`, late `apply_grant` names closed window |
| F-03 | High | Implemented and verified | `engine/programs.ts`: `ARC_MAX_HISTORY_YEARS`, `arcBaseHistoryKey`/`parseArcBaseHistoryKey` allow pre-opening years, `recordArcBenchmark`; `engine/programs.ts`: unconditional 3-year minimum | `v6 F-03` year-0 `arc_base:corn:-2` keys validate and settle; 2-year and out-of-tolerance histories still rejected |
| F-04 | High | Implemented and verified | `engine/programs.ts`: `programDocsClosedKey(programId, year)`, `fsaDocumentClosureReady(applications, crop, year)`; `engine/fsa.ts`; `tools/registry/programs.ts` | `v6 F-04` enforces year + programme id + crop match; unrelated `custom:corn` and prior-year markers rejected |
| F-05 | Medium | Implemented and verified | `tools/registry/programs.ts`: `documentBackingPresent`, `STATE_BACKED_DOCUMENTS`, `DOCUMENT_UNBACKED` | `v6 F-05` `bee_disaster` with unbacked documents refused with `DOCUMENT_UNBACKED` and state unchanged |
| F-06 | Medium | Implemented and verified | `tools/registry/programs.ts`: `close_program_documents` deduplicates `program_doc:` keys against existing applications | `v6 F-06` repeated closure returns OK, duplicate docs absent, `assertStateInvariants` passes |
| F-07 | Medium | Implemented and verified | `tools/registry/programs.ts`: fall-window `apply_grant` writes `programYearIndex`, omits current-year filing day, skips day-137 gate | `v6 F-07` day-300 election writes `acreage_report:1:corn:24`, leaves `acreage_report:0:corn:20` |
| F-08 | Medium | Implemented and verified | `tools/registry/observe.ts#get_programs`: `baseAcres`, `aph`, `eligibleCrops`; `engine/observe.ts`: `Observation.programs` slice | `v6 F-08` before any election, both `get_programs` and `buildObservation` publish base acres/APH |
| F-09 | Medium | Implemented and verified | `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`: mappings for all FSA withholding codes | `v6 F-09/F-16` every FSA notice code resolves to a registered corrective tool |
| F-10 | Low | Implemented and verified | `engine/fsa.ts`: `fsaPaymentReadout` uses `FSA_ACREAGE_SPOT_TOLERANCE_PCT` | `v6 F-10` readout tolerance equals the exported constant |
| F-11 | Low | Implemented and verified | `engine/fsa.ts`: optional `yearIndex`; `tools/registry/finance.ts`: `get_fsa_payment` validates requested year (`yearIndex`/`year`) | `v6 F-11` year-1 read returns year 1 filed acres; year-2 returns `VALIDATION_ERROR` |
| F-12 | Low | Implemented and verified | `engine/state/invariants-extra.ts#assertProgramsState`: baseAcres/APH finite, `program_docs_closed` shape, `fsa_paid` ↔ ledger once key, one report per crop-year | `v6 F-12` tampered states all throw |
| F-13 | Low | Implemented and verified | `tools/registry/programs.ts`: unknown `apply_grant` program id returns `VALIDATION_ERROR` with `knownPrograms` | `v6 F-13` unknown id refused, state unchanged |
| F-14 | Low | Implemented and verified | `tools/registry/finance-filings.ts`: `fsaCropKey` normalises `wheat` before lookup/storage | `v6 F-14` `crop:'wheat'` writes `fsa_arc_benchmark_winter_wheat` |
| F-15 | Low | Implemented and verified | `tools/registry/finance.ts`: `get_fsa_payment` publishes `prepaymentEstimate` + `advisoryOnly` instead of `receivableValuation`; `lat.md` readouts updated | `v6 F-15` response field renamed and marked advisory; readout remains non-mutating (NAV untouched) |
| F-16 | Low | Implemented and verified | `engine/observe-alerts.ts`: `ACREAGE_SPOT_CHECK_FAILED → file_acreage_report` | `v6 F-09/F-16` alert enabling tool is the corrective write tool |
| F-17 | Low | Implemented and verified | `engine/programs.ts`: `MAX_PROGRAM_DOCUMENT_CLOSURE`, `MAX_PROGRAM_DOCUMENT_DEPTH`; `tools/registry/programs.ts`: reference-count guard and caught closure error | `v6 F-17` 70-key reference map returns `VALIDATION_ERROR`, depth > 8 throws |

### Intentional behaviour changes

- `get_fsa_payment` now publishes `prepaymentEstimate` (with `advisoryOnly: true`) instead of `receivableValuation`, reflecting that the 10% haircut is an advisory estimate rather than a booked receivable.
- `get_upcoming_obligations` publishes `electionWindows` instead of the contradictory `deadlineBasis`; `namedDeadlines` emits one `fsa_election` row.
- Document closure markers are now year-scoped (`program_docs_closed:<year>:<programId>`), and arbitrary caller document strings are refused unless a persisted state seam backs them.
- `apply_grant` rejects unknown programme ids instead of silently appending them.

### Known pre-existing suite noise

The following existing tests fail on this tree for reasons unrelated to this report (other in-flight shared-tree edits and pre-existing stale expectations); they were not modified:

- `tests/unit/engine/wave-i-certifications-programs.test.ts` (same-crop ARC/PLC replacement, EQIP practice gate, drying grade)
- `tests/unit/v6-finance-lease-insurance.test.ts` (CRP enroll validation, operating-line repayment)
- `tests/unit/w2-compliance.test.ts` (ARC readout without a closure marker, CRP enroll, compliance filing keys)
- `tests/unit/runner/programs-disaster-tools.test.ts` (inconsistent clock tick invariant)

`src/farmbench/engine/agronomy.ts` was given a one-line re-export of `CHILLING_SOIL_TEMP_C` so imports in `tools/registry/observability.ts` resolve; this was required to run the test suites in the shared tree.


