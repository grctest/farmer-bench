# Findings and exact fixes — acreage-report and spot-check farmer

All findings were re-derived from current `src/farmbench`. Evidence classes are stated per finding. No source, test, catalog, config or `lat.md/` file was modified by this audit. No runtime probe, model call or test command was run.

## Severity summary

| ID | Severity | Stage(s) | Evidence class |
|---|---|---|---|
| ACR-01 | Critical | 2, 7 | source-verified (static schema export cross-checked to source) |
| ACR-02 | High | 1, 2, 7 | source-verified |
| ACR-03 | High | 3, 7 | source-verified |
| ACR-04 | Medium | 4 | source-verified (static schema export) |
| ACR-05 | Medium | 6, 7 | source-verified |
| ACR-06 | Low | 7 | source-verified |
| ACR-07 | Low | 3 | source-verified |

---

## ACR-01 — Critical — `file_acreage_report` drops every acreage argument from its exported provider schema

**Where:** `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`file_acreage_report` at 1931-2078, handler reads `filedAcres`/`acres` at 1943-1947); `src/farmbench/tools/registry.ts#fallbackInputSchema` (435-465) and `#mutationToolArgKeys` (392-413); `src/farmbench/tools/input-schema-fallbacks.json` recorded keys `['acres','action','crop','filedAcres','filed_acres','year','yearIndex']`; `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (491-608) has no entry.

**Observed:** `mutationToolArgKeys` keeps a key only when one of its words matches a word in the tool description/name/action after singularization. The description "File the per-crop acreage report directly … Re-filing the same year and acreage is idempotent" yields `file, crop, acreage, report, year, …`. `filedAcres` → words `filed`, `acres` → singularized `filed`, `acre`; neither is in the described set. `acres` → `acre`, also absent. A static `exportToolSchemas()` inspection confirms the provider properties are `action, crop, crop_id, year, yearIndex, dry_run` plus unrelated common keys — `filedAcres`, `filed_acres` and `acres` are all absent. With only schema-admitted arguments the handler computes `filedAcres = 0` and returns `VALIDATION_ERROR` (finance.ts:1953-1965).

**Impact:** `file_acreage_report` is the only direct filing tool and the only timely path (the `apply_grant answers.filedAcres` alternative is deadline-closed after day 137, `programs registry:1313-1327`). The persona's core mutation is therefore not expressible through the advertised public tool surface. Dispatch validation would accept a guessed `filedAcres` (`validationSchemaFor('finance', true)` includes all recorded keys, registry.ts:638-653, 882-884), but a native tool caller sees no such property and `additionalProperties: false` discourages supplying it. Exposed gate fails.

**Evidence class:** source-verified. The schema inspection executed only a module import of `exportToolSchemas()`/`providerVisibleTools()`; no farm state was created, no dispatcher path was invoked.

**Exact fix:** give `file_acreage_report` a hand-written closed schema via `schemaWithExtraArgs('file_acreage_report','finance',{ filedAcres:{type:'number',exclusiveMinimum:0}, filed_acres:{type:'number',exclusiveMinimum:0}, acres:{type:'number',exclusiveMinimum:0} })` (mirroring `schema-extras.ts#schemaWithExtraArgs`), and add `REQUIRED_TOOL_ARGS.file_acreage_report = [['filedAcres','filed_acres','acres']]` in `registry.ts#REQUIRED_TOOL_ARGS`. Alternatively, extend `TOOL_ARG_KEYS_BY_NAME` and make `mutationToolArgKeys` preserve these three keys by name; the hand-written schema is preferred because it keeps the numeric bound in the provider surface. Do not change the handler's positive-number check.

**Positive regression:** `exportToolSchemas()` for `file_acreage_report` lists all three acre aliases with a positive-number constraint; a call `{crop:'corn', filedAcres:20}` at day ≤ 137 writes `acreage_report:<year>:corn:20:<day>`, `fsa_acreage_day:<year>:corn:<day>` and `filed:acreage_report:<year>:<day>` and returns `OK`; a same-year same-acre replay returns `ALREADY_FILED` with the original filed day.

**Negative regression:** `{crop:'corn'}` fails at the boundary with a named `/filedAcres` (or `anyOf`) path before the handler runs; `{crop:'corn', filedAcres:0}` is rejected by the handler as `VALIDATION_ERROR`; `{crop:'corn', year:99}` is rejected for a non-current year; a day-138 filing returns `DEADLINE_PASSED/ACREAGE_REPORT_LATE`.

---

## ACR-02 — High — Two FSA election-deadline authorities are published; the signup-window election cannot pay in a 365-day run

**Where:** `src/farmbench/engine/programs.ts#FSA_AUTHORITATIVE_DEADLINE_DAY` (122), `#FSA_ENROLMENT_DEADLINE_DAY` (123), `#fsaEligibility` (350-382, uses day 30 at :364), `#fsaElectionDayFor` (146-185, maps signup days to 30 at :184), `#fsaProgramYearIndexFor` (136-144); `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_RULES` (286-295), `#fsaSignupOpen` (298-306), `#fsaElectionDeadlineFor` (323-330), `#FSA_DEADLINE_BASIS_DAY` (320); `src/farmbench/tools/registry/programs.ts#apply_grant` (gate :1189-1209, eligibility basis :1241-1255, FSA definition :173-189); `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines` (266-272), `get_fsa_payment` rejection/success payloads (1987-1988, 2068-2069), `get_upcoming_obligations` payload (1180-1185); `src/farmbench/engine/observe-alerts.ts#deadline rows` (986-1013, `fsa:election_basis` at 1001-1005).

**Observed:** at a signup-window day (259–345) `fsaElectionDeadlineFor` returns 345 and is published as `electionDeadlineDay` and the `fsa_election`/`fsa:election` deadline, while `FSA_DEADLINE_BASIS_DAY`/`FSA_ENROLMENT_DEADLINE_DAY` = 30 is simultaneously published as `deadlineBasis` and the extra `fsa:election_basis` deadline. `apply_grant` gates on the dynamic authority (`day > authoritativeDeadlineDay → DEADLINE_PASSED`, :1192) but evaluates eligibility with `enrolledDay: signupBasis ? FSA_ENROLMENT_DEADLINE_DAY : enrolledDay` (:1245), which the `fsaElectionDayFor` helper also folds to 30 (:184). `fsaProgramYearIndexFor` assigns a signup election to `yearIndex + 1`, while `postFsaArcPlc` pays only in `clock.yearIndex` (`programs.ts:1516`) and the reference horizon is 365 days (`core/calendar.ts:6`, `season/manager.ts:9`). A signup-window election therefore cannot produce a payment inside the scored season; only the legacy day-30 election pays at day 215. No readout discloses this.

**Impact:** two authorities for one concept are materially misleading (High). An agent that follows the advertised Sep 16–Dec 11 signup window spends late-season rounds on an election that can never pay; an agent that uses the day-30 legacy path sees a contradictory "deadline" of 345 in the same panel.

**Evidence class:** source-verified. The impossibility is arithmetic from `fsaProgramYearIndexFor`, `FSA_PAYMENT_DAY` and `DAYS_PER_CROP_YEAR`; no runtime success/failure is claimed.

**Exact fix:** make `fsaElectionDeadlineFor(day)` the single authority. Concretely: (a) change `FSA_ENROLMENT_DEADLINE_DAY` to a function or remove it, and pass `fsaElectionDeadlineFor(state.clock.day)` into `fsaEligibility` calls in `fsaEligibilityForState` (`programs.ts:1051-1086`), `get_fsa_payment` and `apply_grant` (`:1244-1255`) instead of the day-30 constant; (b) set `FSA_PROGRAM_DEFINITION.arc_plc.deadlineDay` (`programs registry:179-180`) from `FSA_CALIBRATED_RULES.signupEndDay`; (c) delete the `fsa:election_basis` deadline row (`observe-alerts.ts:1001-1005`) and the `deadlineBasis: FSA_DEADLINE_BASIS_DAY` fields (`finance.ts:1180, 1987, 2068`); (d) add `targetYearIndex` and `payableWithinHorizon` to `apply_grant`, `get_fsa_payment` and `get_programs` outputs, with `payableWithinHorizon: false` whenever `targetYearIndex > state.clock.yearIndex` for a 365-day horizon. If the legacy day-30 path is to remain, label it explicitly as an in-horizon legacy election rather than a second deadline authority.

**Positive regression:** at day 300 a single `fsa_election`/`fsa:election` deadline of 345 is published, the `fsa:election_basis` row is absent, and a successful signup election reports `targetYearIndex = year+1`, `payableWithinHorizon: false`. At day 20 a single deadline of 30 is published and an election reports `targetYearIndex = year`, `payableWithinHorizon: true` with a day-215 payment.

**Negative regression:** no readout publishes two different election deadlines for the same clock day; an attempted election on day 346 still returns `DEADLINE_PASSED`; `fsaEligibility` no longer references the constant 30.

---

## ACR-03 — High — A failed spot check has no correction path and its notice names a read-only tool

**Where:** `src/farmbench/tools/registry/finance.ts#file_acreage_report` day-137 guard (1979-1996) and same-acre idempotency (1997-2016); `src/farmbench/engine/programs.ts#postFsaArcPlc` failure branch (1588-1614); `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` `ACREAGE_SPOT_CHECK_FAILED: 'get_fsa_payment'` (4450) and `#noticeEnablingTool` (4567-4581); historical lead CO-13 in `prompt_results/agent-readiness-v6/certified-organic-ecosystem-farmer/findings-and-fixes.md:114-120`.

**Observed:** the spot check runs at day 215 and merely withholds payment with one `NOTICE-FSA-SPOTCHECK-<crop>-<year>` per crop-year. Re-filing different acres is allowed only through day 137; after that `file_acreage_report` returns `DEADLINE_PASSED/ACREAGE_REPORT_LATE`. The failure code maps to `get_fsa_payment`, a read-only estimator, so the agent is shown the problem but no mutation that can cure it. `FSA_DOCUMENTS_INCOMPLETE` and `FSA_PAYMENT_WITHHELD` notices carry no `enablingTool` at all (`programs.ts:1563-1583, 1616-1629`).

**Impact:** an honest late planting or post-deadline crop change permanently loses the payment; a dishonest filing is withheld but cannot be corrected either. This is a major compliance/recoverability gap for a strategy whose entire edge is accurate reporting.

**Evidence class:** source-verified; no runtime probe.

**Exact fix:** (a) add a corrective-report path: allow `file_acreage_report` (or a dedicated `correct_acreage_report`) after day 137 when a current-year report already exists, replacing the filed acreage while preserving the earliest filed day, and post a late-filing penalty from `COMPLIANCE_FILING_REQUIREMENTS` (`compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS`) via `filingPenaltyCents`; (b) change `NOTICE_TOOL_BY_CODE.ACREAGE_SPOT_CHECK_FAILED` to the corrective tool (or include a second `correctiveTool` field), and give `FSA_DOCUMENTS_INCOMPLETE`/`FSA_PAYMENT_WITHHELD` an explicit `enablingTool` (`close_program_documents` for the former); (c) emit a pre-day-137 warning in `get_programs`/`get_fsa_payment` comparing filed acres with current planted evidence using `fsaPlantedAcresForCrop` so the agent can correct before the cutoff.

**Positive regression:** file 20 corn acres at day 100, plant 40 acres at day 120, correct to 40 at day 130 (or 140 with the penalty path) and the day-215 payment posts; the notice names a mutation tool. **Negative regression:** a deliberate 100-acre filing against 20 acres of evidence still returns `FILED_EXCEEDS_PLANTED`, posts nothing, and cannot create a second payment; the corrective path still requires a positive number and a current-year report.

---

## ACR-04 — Medium — `close_program_documents` handler accepts `references`, but the provider schema omits it

**Where:** `src/farmbench/tools/registry/programs.ts#close_program_documents` (`references` read at 1878-1891, `programDocumentClosure` call at 1898-1902); `src/farmbench/tools/registry.ts#fallbackInputSchema` (435-465) / `#mutationToolArgKeys` (392-413); `src/farmbench/engine/programs.ts#programDocumentClosure` (788-803).

**Observed:** the tool description advertises "the engine resolves the transitive closure", but a static `exportToolSchemas()` inspection shows `programId`, `documents`, `requiredDocuments` and aliases and no `references`. Because the tool has no hand-written schema, `references` is not in `fallbackArgKeysFor` for this tool and cannot be advertised. Dispatch validation's broad finance schema would accept a guessed `references` key, but the provider cannot express it.

**Impact:** the transitive-closure half of the advertised capability (stage 4 of the prompt) is unreachable from the public surface. The FSA closure itself needs only `acreage_report`, so this is not a core-loop blocker.

**Evidence class:** source-verified (static schema export cross-checked to source).

**Exact fix:** register a hand-written schema with `schemaWithExtraArgs('close_program_documents','finance',{ references:{type:'object',additionalProperties:{type:'array',items:{type:'string'}}}, requiredDocuments:{type:'array',items:{type:'string'}}, documents:{type:'array',items:{type:'string'}} })`, and add a bounded-entry check in the handler (e.g. cap keys and referenced ids at 64) to match the "bounded and acyclic" intent.

**Positive regression:** exported schema includes `references`; a closure with `requiredDocuments:['a']`, `references:{a:['b']}` and `documents:['a','b']` returns `OK` with `required:['a','b']` and one marker; a cyclic reference map terminates. **Negative regression:** a missing referenced document returns `MISSING_DOCUMENT` with the missing id; an oversized reference map returns `BATCH_TOO_LARGE`; an FSA closure with no current-year acreage report still returns `MISSING_DOCUMENT`.

---

## ACR-05 — Medium — Published 10% FSA receivable haircut is quote-only; no pending balance receives it

**Where:** `src/farmbench/engine/programs.ts#FSA_RECEIVABLE_HAIRCUT_PCT` (329), `#fsaReceivableValuation` (456-487), `#postFsaArcPlc` call at 1697-1706 and notice text at 1738; `src/farmbench/tools/registry/finance.ts#get_fsa_payment` `receivableValuation` (1844-1853, 1894-1897); `src/farmbench/engine/scoring.ts#computeDetailedNav` receivables at par (`receivables: 'par'` at 133, reads at 811/849/901, haircut table at 1050-1095).

**Observed:** before day 215 the read quotes `navCents = gross − round(gross × 10%)`. At settlement `fsaReceivableValuation(payment, year, 215, year)` reports `due: true`, `haircutCents: 0`, `navCents: 0`; the helper's only settlement use is to write "receivable haircut 0c" into the `FSA_PAYMENT` notice. No `receivables` ledger entry is created for ARC/PLC (`postLedgerEntry` debits `cash` and credits `gov_payments`), and NAV reads the `receivables` account at par. The 10% haircut never touches a real pending balance.

**Impact:** the quoted haircut is advisory by design (`lat.md/finance.md#Final finance parity pass`), but the prompt explicitly requires verifying that a published haircut is applied to a real pending balance rather than only quoted. It is only quoted; an agent using `receivableValuation` to value a pre-payment farm sees a number that never settles.

**Evidence class:** source-verified; no runtime probe.

**Exact fix:** either (a) post a year-scoped `receivables` entry at election/filing for the gross ARC/PLC estimate and settle it at day 215 through `grantReceiptsNight`-style once-key logic, applying `fsaReceivableValuation`'s haircut when the receivable is early; or (b) keep the advisory quotation but rename the field to `advisoryReceivableValuation`, set `binding: false`, and remove its use from the settlement notice so no agent mistakes it for a posted balance. Option (b) is the smaller, documentation-honest change.

**Positive regression:** a pending ARC/PLC balance has one once-keyed `receivables` posting and settles exactly once at day 215 with the haircut reflected if early (option a), or every read labels the quote `binding:false` and no settlement notice mentions a haircut (option b). **Negative regression:** a replay never posts a second FSA receivable; `computeDetailedNav` still counts real receivables once at par; sequestration (5.7%) remains applied exactly once at payment.

---

## ACR-06 — Low — Program-state invariant does not validate program-specific key shapes

**Where:** `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (127, delegates at 153); `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` (1970-2023).

**Observed:** `assertProgramsState` rejects empty/duplicate application strings and non-finite/negative fund values, but never parses `acreage_report:` via `parseAcreageReportKey`, never bounds `fsa_paid:<year>:<crop>` to one per crop-year, and never checks that a `program_docs_closed:` marker corresponds to filed documents. The hub therefore cannot fail fast on a corrupted program key even though all public handlers write valid ones.

**Impact:** a gap in structural coverage, not an observed corruption; recorded as a gap per the prompt rather than assumed coverage.

**Evidence class:** source-verified.

**Exact fix:** in `assertProgramsState`, for each `acreage_report:` entry call `parseAcreageReportKey` and reject `null`; require at most one `fsa_paid:<year>:<crop>` per crop-year and that a matching `fsa-arc-plc-payment:<year>:<crop>` ledger once key exists when cash was posted; require `program_docs_closed:<programId>` to be paired with `program_doc:` rows for its required documents. Keep the checks structural (no repair).

**Positive regression:** a valid filed/closed/paid state passes the hub and survives a tick and a snapshot round-trip. **Negative regression:** an injected `acreage_report:bad` key, a duplicate `fsa_paid:` marker or an unbacked closure marker throws a typed `TypeError` naming `assertProgramsState`.

---

## ACR-07 — Low — 5% tolerance is compared after rounding variance to two decimals

**Where:** `src/farmbench/engine/programs.ts#acreageSpotCheck` variance computation (1772-1775) and comparison (1775); `#FSA_ACREAGE_SPOT_TOLERANCE_PCT` (923).

**Observed:** `variancePct = Math.round(|filed − planted| / planted × 10000) / 100`, then `variancePct <= tolerancePct`. A variance of e.g. 5.004% rounds to 5.00 and passes, so the effective tolerance is slightly above the published 5%. Both over- and under-filing are subject to the same rounding.

**Impact:** localized drift in a published compliance tolerance; small but materially wrong at the boundary.

**Evidence class:** source-verified.

**Exact fix:** compare the unrounded ratio, e.g. `Math.abs(varianceAcres) <= (tolerancePct / 100) * plantedAcres` (with a documented epsilon only if needed for floating-point equality), while continuing to publish `variancePct` rounded for display. Apply the same predicate in the readout and Night path (they share the helper already).

**Positive regression:** exactly 5.0% variance passes, 4.999% passes. **Negative regression:** 5.004% over-file returns `FILED_EXCEEDS_PLANTED` and withholds payment; 5.004% under-file returns `PLANTED_ACRES_MISMATCH`; zero planted still returns `PLANTED_ACRES_MISMATCH` with 100% variance.

---

## Resolved since prior audit (not open)

- **A-03 (partial mitigation confirmed):** `get_fsa_payment` now returns `acreageSpotCheck` from `fsaPaymentReadout` (`finance.ts:1898`; `fsa.ts:113-120, 144, 147-149`) and `fsaElectionDayFor` exists (`programs.ts:146-185`). Re-derived from current source; not re-reported as an open finding. The residual no-recovery gap is ACR-03, a distinct issue.
- **A-01 (still open, re-derived as ACR-02):** confirmed at its current symbol owners — `FSA_ENROLMENT_DEADLINE_DAY` (`programs.ts:123`), `fsaEligibility` (`:364`), `apply_grant` eligibility basis (`programs registry:1245`), `fsa_election_basis` alert (`observe-alerts.ts:1001-1005`) and `deadlineBasis` readouts (`finance.ts:1180, 1987, 2068`).
- No prior report folder existed at the target path; dated line numbers in other audits were treated only as leads, and all claims here cite current source.
