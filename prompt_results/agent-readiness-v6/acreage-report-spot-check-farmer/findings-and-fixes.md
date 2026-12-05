# 91 — Findings and fixes (ranked)

Every claim **source-verified**; runtime not re-probed. Proposed regressions are proposals only (not run).

## High

### 91-A01 (prompt's still-open A-01, confirmed) — Multiple competing FSA deadline authorities
- Evidence: `FSA_ENROLMENT_DEADLINE_DAY=30` (`engine/programs.ts:123`) used by `fsaEligibility:297`; signup 259–345 (`calibrated-finance.ts:289-309`); `apply_grant` accepts ≤30 **or** window via `authoritativeDeadlineDay` ternary (`tools/registry/programs.ts:750-753`); `fsaElectionDayFor` rewrites a window day to 30 (`programs.ts:143`); `get_programs` uses `enrolledDay=clock.day` (`tools/registry/observe.ts:1329`); obligations list only day 30 (`tools/registry/finance.ts:228`); alerts publish both 345 and 30 (`engine/observe-alerts.ts:859-877`). RMA acreage day is a third value, 196 (`calibrated-finance.ts:218`).
- Fix: single authority in `calibrated-finance.ts` (e.g. `fsaElectionDeadlineFor(day)` returning the next open deadline); make `fsaEligibility`, `fsaPaymentReadout`, `get_programs`, obligations, and alerts all consume it; delete the day-30 rewrite in `fsaElectionDayFor` or make it return the window day with eligibility accepting window membership.
- Regression (+): elect day 10 and elect day 300 (window) both read `eligible:true` in `get_programs`, `get_fsa_payment` payment >0, and Night pays day 215 next cycle. (−): elect day 100 (closed) rejected identically (`DEADLINE_PASSED`) by `apply_grant`, readouts, and obligations, with one deadline day published everywhere.

### 91-A02 — `winter_wheat` normalization split breaks readout and direct filing
- Evidence: `marketCrop('winter_wheat')='wheat'` (`engine/markets.ts:665-669`); `file_acreage_report` stores `wheat` (`finance.ts:1643-1646`); `apply_grant` stores raw `winter_wheat` election/filing (`programs.ts:735,834,881`); opening base/APH keyed `winter_wheat` (`scenario.ts:792-793`); readout market-crops then looks up `wheat` election/base/APH (`fsa.ts:65,67-84`); Night uses raw election crop for filed/base (`programs.ts:1420-1422`) but market-cropped crop for evidence (`1056`).
- Fix: one canonical crop key at the programs boundary — in `engine/programs.ts` normalize election crop, `baseAcres`/`aph` access, and `fsaPlantedAcresForCrop` fallback (line 1077 uses raw `crop`) through a single `fsaCropKey()` (prefer catalog id `winter_wheat`); apply in `fsaPaymentReadout`, `postFsaArcPlc`, `file_acreage_report`, and `apply_grant` filing.
- Regression (+): elect PLC winter_wheat, file via `file_acreage_report`, readout payment >0 (when spot<ref) and Night pays. (−): same via `apply_grant answers.filedAcres` — readout and Night agree; corn/soybean unchanged.

### 91-A03 — Compliance and FSA acreage filings are split-brain; correct FSA filer is penalized
- Evidence: compliance sweep reads `filed:acreage_report:<day>` (`engine/compliance.ts:179-199,270`), written only by `file_report report_type=acreage_report` (`tools/registry/compliance.ts:497-549`); FSA filing writes `acreage_report:`/`fsa_acreage_day:` only (`finance.ts:1710-1727`). Neither satisfies the other. Penalty 2,500¢/day cap 75,000¢ (`compliance-system.ts:56-63`). FSA deadline alert enabling tool is `file_report` (`observe-alerts.ts:882`) while `get_programs` says `file_acreage_report` (`observe.ts:1358`).
- Fix: in `file_acreage_report` handler also append `filed:acreage_report:<clock.day>` for the current year (or make `complianceFiledDay` consult `acreageReportDayFor`); fix alert enabling tool to `file_acreage_report` (+ mention `file_report` if retained).
- Regression (+): file FSA report day ≤137 ⇒ Night 138 has no compliance penalty posting and no FSA withhold. (−): file neither ⇒ penalty posts once; file only `file_report` ⇒ compliance satisfied, FSA still withheld (documented divergence removed by fix or explicitly surfaced).

### 91-A04 — Night settlement never re-checks `fsaEligibility`; previews disagree with payment
- Evidence: `postFsaArcPlc` gate list (`programs.ts:1409-1528`) contains no `fsaEligibility` call (grep-verified callers are `apply_grant` and `get_programs` only); AGI/conservation/enrolled-day therefore bind only at election. Readout can report `enrolled:false`/payment 0 (`fsa.ts:81-135`) while Night pays.
- Fix: in `postFsaArcPlc`, before payment compute `fsaEligibility({enrolledDay: fsaElectionDayFor(...), acreageReportDay: acreageReportDayFor(...), baseAcres, AGI: <same proxy as apply_grant>, conservationCompliant: <same crp_planting check>})` and withhold with a coded notice when ineligible; align readout to the same inputs.
- Regression (+): eligible-through-payment farm pays once. (−): elect, then incur `crp_planting` violation before day 215 ⇒ withheld with notice, preview also 0; no cash posting.

## Medium

### 91-A05 — Caller-chosen report year (future/past pre-filing)
- Evidence: `finance.ts:1652-1664` accepts any safe-integer year ≥0; deadline tests only `clock.day`; `acreageReportKey` stamps caller year with current filedDay (`1710-1715`).
- Fix: reject `yearIndex !== state.clock.yearIndex` in `file_acreage_report` (and keep filing day = clock day).
- Regression (+): current-year filing succeeds. (−): `yearIndex = current+1` ⇒ `VALIDATION_ERROR`, applications unchanged.

### 91-A06 — `apply_grant filedAcres` destroys on-time markers; signup basis fakes eligibility days
- Evidence: `programs.ts:874-889` filters all `fsa_acreage_day` markers then adds today, writes day-less legacy key; `803-808` substitutes day 30/137 in window elections.
- Fix: preserve earliest existing `fsa_acreage_day` marker (min semantics like `acreageReportDayFor`); write filedDay into `acreageReportKey`; remove fake-day substitution, pass real days with window-aware `fsaEligibility`.
- Regression (+): file day 100, elect with `filedAcres` day 250 (same acres) ⇒ timely, Night pays. (−): first-ever filing day 250 via apply path ⇒ late withhold, preview agrees.

### 91-A07 — Document closure can be fabricated by caller document list
- Evidence: `programs.ts:1334-1337` merges same-call `documents` into filed set; only `proof_of_loss:<crop>` is state-checked (`255-278`). Night accepts the resulting marker (`programs.ts:758-772,1465`).
- Fix: require FSA required documents to resolve to persisted evidence (e.g. `acreage_report` satisfied only by a real `acreage_report:` key for an elected crop/year); treat caller `documents` as assertions to be matched against `filedProgramDocuments(applications)` persisted before the call, or stamp them only when backed.
- Regression (+): file acreage, close with backed set ⇒ marker, Night pays. (−): `documents:['acreage_report']` with no filing ⇒ `MISSING_DOCUMENT`, no marker.

### 91-A08 — Published 10% receivable haircut is never booked/applied
- Evidence: `fsaReceivableValuation:388-419`; at Night payment due⇒haircut 0 (`1532-1541`); extended-grant receivables carried at par in NAV (`scoring.ts:610,812`).
- Fix: either book ARC/PLC as receivable at gross×0.9 then settle cash at due day (aligning notice/readout/NAV), or relabel preview field `advisoryHaircutPct` and remove `navCents` implication; apply same rule to grant receivables if haircut is retained.
- Regression (+): pre-215 NAV includes haircut receivable; day-215 cash settles net once. (−): double-settle attempt (re-run day 215) posts nothing.

### 91-A09 — Yearless election keys persist indefinitely (stacking + silent repeat)
- Evidence: key `arc_plc:<KIND>:<crop>` (`programs.ts:834`); Night pays each year (`1403-1419`); stacking runs over full application history (`836-841`).
- Fix: make election key year-scoped (`arc_plc:<KIND>:<crop>:<yearIndex>`) with explicit carry-over/renewal in `apply_grant`, or document+test permanent election and exclude stale elections from stacking after their year.
- Regression (+): elect year 0, pay year 0; year 1 pays only after renewal (or documented carry). (−): CRP enrollment year 1 not blocked by year-0 election unless renewed.

### 91-A10 — Spot-check evidence edge cases are silent or whole-field approximations
- Evidence: zero evidence ⇒ silent `continue` (`programs.ts:1442`); history uses WHOLE field acres on any matching entry (`1066-1073`); standing ignores planting year (`1060-1065`).
- Fix: emit coded withhold notice for zero-evidence (like late/spot/docs notices); prefer per-field planted acres from history entries where present.
- Regression (+): harvested-only farm with history passes. (−): no standing/history/base ⇒ notice `FSA_PLANTED_EVIDENCE_MISSING`, preview and Night agree.

## Low

### 91-A11 — `get_fsa_payment` calculator mode prices caller-supplied economics
- Evidence: `finance.ts:1616-1628` passes caller `baseAcres/paymentRateCentsPerAcre/enrolled` to `fsaPaymentCents` (`fsa.ts:265`).
- Fix: label payload `calculatorOnly:true, payable:false` (settlement unaffected — verified).
- Regression (+): calculator returns arithmetic result labelled non-payable. (−): calculator result never posts ledger entries.

### 91-A12 — No invariant for program keys; duplicate day-markers accumulate
- Evidence: grep finds no `acreage_report`/`arc_plc`/`fsa_paid` validation in `engine/state/invariants*.ts`; re-filing appends markers (`finance.ts:1726`).
- Fix: add `assertProgramApplicationsState` in invariants hub: at most one `acreage_report` per (year,crop), unique `fsa_paid` per (year,crop), filedDay bounds; dedupe marker on re-file (keep earliest).
- Regression (+): repeated re-files keep single report key + one earliest marker, invariants pass. (−): hand-crafted duplicate paid keys fail invariant with subsystem TypeError.
