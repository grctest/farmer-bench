# Stage 6 - Programs and filings

**Verdict: Partially functional.**
The FSA election -> acreage report -> document closure -> day-215 payment chain is real and Night-settled, stacking conflicts are enforced, and grant/disaster approvals become receivables that pay through `grantReceiptsNight`. CRP is reachable only after a ~6.3M-cent land purchase and its rental only pays on day 200/275. Cost-share and disaster gates still trust caller-supplied `approved` / `practiceStarted` / `conservationCompliant` defaults.

## Evidence matrix

| Item | Public tool / action + exact schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state + invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| ARC/PLC election | `apply_grant` - broad generated schema incl. `answers, programId, filedAcres, approved, practiceStarted, conservationCompliant, document(s), ...` | `programsToolEntries` order 24, phase `M/A/E` | `programs.ts:506-...`, FSA branch 1157-1405 | pushes `arc_plc:<ARC|PLC>:<crop>` and `fsa_election_day:<programYear>:<crop>:<day>` | none | `programsState.applications`; `assertProgramsState` | result `deadlineDay`, `signupWindowOpen`, `signupBasis`, `acreageReportDay` | none at election | `apply_grant` | source-verified |
| FSA payment | engine, day 215 | `settlementSweepsNight` (`lending-night.ts:129`) | `postFsaArcPlc` | spot check, document closure, ARC/PLC payment, sequestration 5.7% | yes | `fsa_paid:<year>:<crop>` marker + ledger once-key `fsa-arc-plc-payment:<year>:<crop>` | notices `FSA_PAYMENT`, `FSA_ALREADY_PAID`, `FSA_PAYMENT_WITHHELD`, `ACREAGE_REPORT_LATE`, `ACREAGE_SPOT_CHECK_FAILED`, `FSA_DOCUMENTS_INCOMPLETE`, `ARC_BENCHMARK_INVALID`, `FSA_BENCHMARK_MISSING` | cash debit / `gov_payments` credit | `postFsaArcPlc` (`programs.ts:1515`) | source-verified |
| Acreage report | `file_acreage_report` - `crop, commodity, programId, cropId, filedAcres, acres, year, yearIndex` | `financeToolEntries` order 36.11, phase `M/A/E` | `finance.ts:1931-2059` | pushes `acreage_report:<year>:<crop>:<acres>:<day>`, `fsa_acreage_day:...`, `filed:acreage_report:<year>:<day>` | none | `programsState.applications`; current-year only; re-file keeps earliest day | result | none | `file_acreage_report` | source-verified |
| Document closure | `close_program_documents` - `programId, requiredDocuments, documents, references, ...` | order 27.4, phase `M/A/E` | `programs.ts:1839-2010` | pushes `program_doc:<doc>` and `program_docs_closed:<program>` | none | `programsState.applications` | `MISSING_DOCUMENT`, `NO_LOSS_RECORD` | none | `close_program_documents` | source-verified |
| Spot check | inside `postFsaArcPlc` | - | `acreageSpotCheck` | filed vs standing/field-history/base acres, 5% tolerance | yes | notice once per crop-year | `ACREAGE_SPOT_CHECK_FAILED` | withholds payment | `programs.ts:1748`, `FSA_ACREAGE_SPOT_TOLERANCE_PCT` | source-verified |
| Election/payment days | - | - | `fsaElectionDeadlineFor`, `FSA_PAYMENT_DAY` | day 30 basis outside signup; signup 259-345; report 137; payment 215 | - | - | published in `get_programs` | - | `calibrated-finance.ts:286-334`, `programs.ts:122-127` | source-verified |
| Stacking | engine | - | `programStackingConflict` | ARC vs PLC same crop; ARC/PLC vs CRP; EQIP vs CRP | - | - | `PROGRAM_CONFLICT` result | - | `programs.ts:78-118` | source-verified |
| Cost-share | `apply_grant` for `eqip` / `csp` / `idals` | same | `programs.ts:753-1156` | EQIP: preapproval + completed practice/cost from state; CSP/IDALS: `approved` must be caller true, `practiceStarted` caller default false, `conservationCompliant` caller default true | grant receivable | `programsState.applications`, `scheduled` `grant_payment`; receivable ledger entry | `PRACTICE_BEFORE_APPROVAL`, `MISSING_DOCUMENT`, `PROGRAM_CONFLICT`, `CONSERVATION_NONCOMPLIANCE`, `FUNDS_EXHAUSTED` | debit `receivables` / credit `gov_payments`; later `grantReceiptsNight` debits cash / credits receivables | `evaluateExtendedProgram` (`programs.ts:557`) | source-verified |
| Disaster aid | `apply_grant` with `feed_disaster` / `grazing_disaster` (redirected) or other `DISASTER_PROGRAMS` | same | `programs.ts:547-752` | requires acreage report filed this year and an insurance policy, else `DISASTER_PREREQUISITE_MISSING`; shared recovery cap; pool; scheduled payment | `grantReceiptsNight` | `scheduled` `grant_payment`, `funds[recoveryKey]` | `CLAIM_DENIED`, `RATES_PENDING` | receivable then cash | `evaluateExtendedProgram` | source-verified |
| Grant receipts | engine | `finance-system.ts:174` | `grantReceiptsNight` | settles due `grant_payment` items once per id/year | yes | removes scheduled item; ledger once-key `settlement:grant:<id>:<year>` | `GRANT_PAYMENT` notice | cash debit / receivables credit | `transfers-night.ts:260` | source-verified |
| CRP enroll | `enroll_crp` - `parcelId, leaseId, crop, crop_id, ...` | `leasesToolEntries` order 30, phase `M/A/E` | `leases.ts:2121-2257` | pushes `crp:<parcelId>`, attaches `CRP_COVER` restriction to a leased parcel | none | `programsState.applications`, `leases.agreements[].conservationRestriction`; `assertProgramsState`/lease invariant | `enrollmentEffects`, `annualPaymentCents` | none at enroll | `enroll_crp` | source-verified |
| CRP rental | engine, October sweep | `finance-system.ts:177` | `crpRentalNight` | pays `crpAnnualPaymentCents` under the 5M cap, breaches fined 25,000c or clawed back and unenrolled | yes | `funds['crp_paid:<year>']` marker; ledger key `<paidKey>:<parcelId>` | `CRP_BREACH` | cash debit / `gov_payments` credit | `transfers-night.ts:349` | source-verified |

## Reachability notes (source-verified)

- The only opening parcel (`home_place_40`) is not `program_eligible`; `enroll_crp` requires the catalog feature. The only program-eligible catalog parcel is `crp_ready_strip_35` (35 ac at 180,000 c/ac = 6,300,000c plus 2% closing), so CRP requires a land purchase and a new field.
- `enroll_crp` requires a timely acreage report first (`MISSING_ACREAGE_REPORT`, enabling tool `file_acreage_report`).
- CRP conflicts with ARC/PLC on the same farm through `programStackingConflict` (`crp:arc`, `crp:plc`), and with ecosystem records through `crpConservationConflict`. The persona must choose a portfolio.
- `crpRentalNight` stamps `crp_paid:<year>` whenever the payment day is reached, even with zero enrolled parcels, so an enrollment after day 200/275 earns nothing until the next year (outside the run).
- The FSA election is only useful in-run if made by day 30 (outside the fall signup window, the election targets next year and no day-215 payment follows for the new election; a signup-window election is still recorded against the current-year eligibility basis).

## Defects

1. **Caller-attested prerequisites** (Medium): for non-EQIP cost-share and disaster paths, `conservationCompliant` defaults to true from the absence of an argument even with a persisted `crp_planting` violation, and `practiceStarted` defaults false so `PRACTICE_BEFORE_APPROVAL` cannot fire unless the caller volunteers it. The same keys are echoed in `ignoredArgs` even though they are read (`programs.ts:1000-1036`), which is misleading.
2. **Acreage spot check is irreversible** (Medium): the day-137 report freezes filed acres; a later change in planted evidence (e.g. late planting) fails the 5% check at day 215 and the payment is withheld with no correction path in the run.
3. **CRP capital and timing** (Medium): no program-eligible opening parcel, and the annual rental is only swept on day 200/275.
4. **FSA signup-window semantics** (Low): a fall election is recorded as `fsa_election_day:...` with `fsaElectionDayFor` reporting day 30, so the readout can look timely even though the election targeted the next program year.

## Verdict rationale

- Exposed: yes - `apply_grant`, `file_acreage_report`, `close_program_documents`, `enroll_crp` each registered once with the needed keys.
- Reachable: FSA yes by day 30; CRP only after a land purchase.
- Executed: yes - Night posts FSA direct payments and grant receipts.
- Effective: yes for FSA/ARC/PLC when eligible; partial for cost-share/disaster because some gates are caller-supplied.
- Observable/recoverable: many named notices and enabling tools; spot-check failure is not recoverable.
- Settled/durable: once-markers and ledger once-keys on FSA and grants; CRP year marker.
- Repeatable/economical: one payment per crop-year; see Stage 7.
