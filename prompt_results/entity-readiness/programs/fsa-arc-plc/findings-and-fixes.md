# Findings and fixes - FSA ARC/PLC (`arc_plc`)

Severity counts: **Critical 0 - High 2 - Medium 3 - Low 8** (13 findings).

Every finding is source-verified unless marked otherwise. No runtime probe was
performed; "regression scenario" entries are proposed tests, not executed ones.

---

## FA-01 - ARC benchmark price is caller-supplied (High)

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/finance-filings.ts:243-245`;
  `src/farmbench/engine/programs.ts#recordArcBenchmark` (`:1410-1467`);
  `src/farmbench/engine/programs.ts#validateArcBenchmarkAgainstState`
  (`:1368-1392`); consumed by `postFsaArcPlc` (`:1620-1664`) and
  `fsaPaymentReadout` (`fsa.ts:112-179`).
- **Why it matters:** `record_arc_benchmark` stores
  `benchmark = olympicAverageYield * priceCentsPerBu` where `priceCentsPerBu`
  comes from the caller and is validated only as a positive integer
  (`programs.ts:1429-1434`). The state cross-check validates the yields against
  APH/field history (25% tolerance, >= 3 years) but never the price. The stored
  benchmark directly sets the ARC guarantee and the 10%-of-benchmark per-acre
  cap, so the caller controls the economics up to the per-crop payment limit.
  Source-derived: corn base 20, APH 180, a price of about 40,850c/bu (versus the
  442c reference) reaches the 12,500,000c cap. This is a bounded economic
  exploit, not an unbounded mint.
- **Fix:** in `recordArcBenchmark`, derive the price from
  `FSA_CALIBRATED_REFERENCE_CENTS[crop]` (or reject a price outside a published
  band around it) and surface the caller value as `ignoredArgs` in
  `record_arc_benchmark`; update `validateArcBenchmarkAgainstState` to also
  report a price cross-check.
- **Positive regression:** recording three plausible yields with the reference
  price stores `benchmark == olympicAverageYield * reference` and Night pays
  the expected ARC amount.
- **Negative regression:** passing `priceCentsPerBu` far above the reference
  does not raise the stored benchmark or the Night payment (the value is
  rejected or ignored).

---

## FA-02 - Payment limit is per crop, not a shared per-person cap (High)

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/programs.ts:294`, `:373-385`, `:404-416`,
  and the crop loop in `postFsaArcPlc` (`:1488-1717`); mirrored in the readout
  `src/farmbench/engine/fsa.ts:163-181`.
- **Why it matters:** `FSA_PAYMENT_LIMIT_CENTS` is applied independently inside
  each `arcPaymentCents`/`plcPaymentCents` call. The Night loop pays corn,
  soybean and winter wheat separately and never tracks a cumulative total, so
  up to 37,500,000c can post in one year against a statutory per-person limit
  of 12,500,000c.
- **Fix:** track a per-year paid total (e.g. `fsa_paid_total:<year>` in
  `programsState.funds`), pass `paymentLimitCents - alreadyPaid` into each
  helper call, and stop with a `FSA_PAYMENT_LIMIT_REACHED` notice once the
  shared limit is exhausted. Apply the same remaining limit in
  `fsaPaymentReadout` so the readout cannot overstate a payment.
- **Positive regression:** one crop can still pay the full 12,500,000c.
- **Negative regression:** after corn pays the cap, soybean and wheat pay zero
  and the notice names the reached limit.

---

## FA-03 - `get_programs` hides pre-election eligibility, base acres and the constants (Medium)

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/observe.ts:1308-1368`;
  constants `src/farmbench/engine/programs.ts:294-302`.
- **Why it matters:** FSA entries are derived only from existing `arc_plc:`
  applications (`observe.ts:1312-1325`), so an agent deciding whether to enrol
  cannot see base acres or eligibility. No tool publishes the AGI ceiling, the
  payment limit or the base-acre factor, even though they govern the decision.
- **Fix:** in `get_programs`, emit an FSA entry for every crop present in
  `state.programs.baseAcres` (not only elected crops) and include
  `agiCeilingCents`, `paymentLimitCents` and `baseAcreFactorPct` in the
  readout; echo the same constants in `get_fsa_payment`.
- **Positive regression:** on a fresh standard farm, `get_programs` lists
  corn/soybean/winter wheat with base acres, eligibility and the constants.
- **Negative regression:** a crop with no base acres is not shown as eligible.

---

## FA-04 - Program-document closure marker is not year-scoped (Medium)

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/programs.ts:289`, `:799-813`,
  `:1588-1604`; writer `src/farmbench/tools/registry/programs.ts:1954-1966`.
- **Why it matters:** `program_docs_closed:arc_plc` carries no year and is
  never cleared, so `fsaDocumentClosureReady` is permanently true after the
  first year. `close_program_documents` is then no longer a precondition for
  settlement, contrary to the documented requirement that closure precedes
  every payment. The current-year acreage report is still required by the
  eligibility gate, so this weakens the closure gate rather than the acreage
  requirement.
- **Fix:** make the marker year-scoped (`program_docs_closed:<year>:<programId>`)
  and have `fsaDocumentClosureReady` accept only the current year (or the
  program year the payment targets).
- **Positive regression:** closing in year 0 satisfies the year-0 Night gate.
- **Negative regression:** the year-0 marker does not satisfy the year-1 gate;
  a year-1 payment without a fresh closure is withheld with
  `FSA_DOCUMENTS_INCOMPLETE`.

---

## FA-06 - Observation and enabling-tool gaps (Medium)

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/observe-views.ts:1252-1261`;
  `src/farmbench/tools/registry/observe.ts:1364-1368`;
  `src/farmbench/engine/observe-alerts.ts:920-934`.
- **Why it matters:**
  - `buildObservation` has no FSA eligibility or deadline slice; `programHints`
    only maps raw application keys to `get_programs`/`enroll_crp`.
  - `get_programs` omits `record_arc_benchmark` from `enablingTools`, even though
    an ARC election without a benchmark pays nothing (`FSA_BENCHMARK_MISSING`
    notice at `programs.ts:1643-1658`). The old finding that a zero ARC payment
    was silent is resolved; the enabling-tool half is not.
  - The payment alert names `get_fsa_payment` (a readout) as the enabling tool,
    while `get_programs` and `get_upcoming_obligations` name
    `close_program_documents`, which actually gates settlement.
- **Fix:** add an FSA deadline/eligibility slice to `buildObservation` derived
  from `fsaEligibilityForState`; append `record_arc_benchmark` to the
  `get_programs` enabling tools; change the `fsa:payment` alert's enabling tool
  to `close_program_documents` and report `get_fsa_payment` as a readout.
- **Positive regression:** a fresh-farm observation names the day-30 election
  deadline and the tool to act on it.
- **Negative regression:** after an ARC election without a benchmark, the
  observation names `record_arc_benchmark`, not a readout.

---

## FA-05 - Election crop list is hard-coded instead of state-derived (Low)

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/programs.ts:1166-1172`;
  `src/farmbench/engine/calibrated-finance.ts:281-287`;
  `src/farmbench/engine/scenario.ts:788-791`.
- **Why it matters:** `apply_grant` accepts only corn/soybean/winter wheat,
  while base acres are state data and `record_arc_benchmark` plus the payment
  engine support oats (240c reference). A scenario seeding oats base acres could
  not elect ARC/PLC on it, and the two public tools disagree about supported
  crops. No current scenario seeds oats base, so this is latent.
- **Fix:** gate on `state.programs.baseAcres[cropKey] > 0` after
  `fsaCropKey` canonicalisation instead of the literal list.
- **Positive regression:** a farm with oats base acres can elect ARC/PLC for
  oats and `record_arc_benchmark` works for the same crop.
- **Negative regression:** a crop with no base acres is rejected with the same
  `crop has no base acres` reason.

---

## FA-07 - AGI proxy falls back to cash balance (Low)

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/programs.ts:1051-1054`;
  `src/farmbench/tools/registry/programs.ts:459-464`.
- **Why it matters:** with no filed tax return, adjusted gross income is taken
  as the cash balance. A cash-rich but low-income farm can be wrongly excluded,
  and a high-income farm holding little cash can be wrongly admitted. The
  standard opening farm (10,000,000c cash) passes.
- **Fix:** use filed income when present; otherwise use a documented
  conservative proxy and publish an `agiSource` field in the eligibility result.
- **Positive regression:** with a filed return, the ceiling uses filed income.
- **Negative regression:** without a return, the readout reports the proxy
  source instead of silently equating cash to AGI.

---

## FA-08 - Generic `PROGRAM_CONFLICT` code hides the real rejection reason (Low)

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/programs.ts:1252-1257`.
- **Why it matters:** every ineligibility reason except conservation returns
  `PROGRAM_CONFLICT`, so an AGI-ceiling breach or a late acreage report looks
  like a stacking conflict. The detailed `reasons` array is present in the data,
  but the top-level code misleads both the agent and its retry policy.
- **Fix:** map each `FsaIneligibilityReason` to a specific code
  (`AGI_CEILING_EXCEEDED`, `MISSING_ACREAGE_REPORT`, `MISSED_ENROLMENT`,
  `NO_BASE_ACRES`) and keep `PROGRAM_CONFLICT` for genuine stacking conflicts.
- **Positive regression:** an AGI-exceeded election returns
  `AGI_CEILING_EXCEEDED`.
- **Negative regression:** a conservation violation still returns
  `CONSERVATION_NONCOMPLIANCE`, and a real ARC-versus-CRP conflict still returns
  `PROGRAM_CONFLICT`.

---

## FA-09 - Missing or zero spot price silently maximizes the payment (Low)

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/programs.ts:1605-1617`, `:1660-1665`;
  `src/farmbench/engine/fsa.ts:108-109`.
- **Why it matters:** `marketPrice(...) ?? 0` turns an absent price into zero.
  A zero effective price maximizes the PLC price loss (reference - 0) and sets
  ARC actual revenue to zero, i.e. the maximum ARC payment. The fallback
  `createMarketState()` at `programs.ts:1605` has no prices at all. Standard
  scenarios seed all three prices, so this is a defensive edge, not a current
  exploit.
- **Fix:** withhold with a specific notice (e.g. `FSA_PRICE_MISSING`) when the
  spot price for an elected crop is absent or <= 0, in both settlement and the
  readout.
- **Positive regression:** a seeded price pays the normal amount.
- **Negative regression:** a missing price withholds rather than paying the cap.

---

## FA-10 - Fall-window election is discarded when a redundant `filedAcres` is rejected (Low)

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/programs.ts:1302-1324`.
- **Why it matters:** in the fall signup window (day 259-345) an election targets
  the next crop year, but `answers.filedAcres` is filed against the current year.
  With no prior current-year report the handler returns `DEADLINE_PASSED` and
  the original state, so the valid election is silently not recorded. The
  response does not say the election was discarded.
- **Fix:** validate `filedAcres` before mutating, or record the election and
  return a structured partial result that reports the acreage failure
  separately.
- **Positive regression:** a fall election without `filedAcres` records the
  election for the next year.
- **Negative regression:** a fall election with `filedAcres` and no prior report
  either records the election with an acreage error, or states explicitly that
  nothing was recorded.

---

## FA-11 - Constant and helper drift (Low)

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/fsa.ts:120` (literal `5`);
  `src/farmbench/engine/programs.ts:122` (`FSA_AUTHORITATIVE_DEADLINE_DAY`,
  unused); `programs.ts:1183-1188` (`arcHistoryYearsFundKey`, written at
  `:1461`, never read); benchmark fund key repeated as a literal at
  `programs.ts:1621`, `fsa.ts:113` and `registry/finance-filings.ts:279`
  instead of `arcBenchmarkFundKey`.
- **Why it matters:** a change to `FSA_ACREAGE_SPOT_TOLERANCE_PCT` would not
  reach the readout, and a change to the benchmark fund key would silently
  disconnect the writer from its readers. Dead constants invite the same drift.
- **Fix:** use `FSA_ACREAGE_SPOT_TOLERANCE_PCT` in `fsaPaymentReadout`; use
  `arcBenchmarkFundKey`/`arcHistoryYearsFundKey` consistently (or delete the
  unused constant and the write-only fund entry).
- **Positive regression:** a source search for the tolerance and benchmark key
  finds one authority each.
- **Negative regression:** changing the constant changes both settlement and
  readout together.

---

## FA-12 - Documentation drift in `lat.md/information-programs.md` (Low)

- **Evidence class:** source-verified against `lat.md`.
- **Location:** `lat.md/information-programs.md:35`.
- **Why it matters:** the section says `fsaEligibility` "checks the
  FSA_AGI_CEILING_CENTS and payment limits"; the payment limit is not an
  eligibility input (`FsaEligibilityInput`, `programs.ts:315-321`), it only caps
  the payment. The same paragraph calls `crpEnrollmentEffects` a "published
  advisory helper", but `enroll_crp` calls it (`registry/leases.ts:2267`).
- **Fix:** correct the wording: eligibility checks the AGI ceiling, base acres,
  election, acreage report and conservation; the payment limit caps payment.
  Describe `crpEnrollmentEffects` as an advisory effect report consumed by
  `enroll_crp`, and keep `allocateExtendedPrograms` as the uncalled helper.
- **Positive regression:** the sentence matches `FsaEligibilityInput` fields.
- **Negative regression:** n/a (documentation).

---

## FA-13 - Replay notice can claim a payment that did not post (Low)

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/programs.ts:1676-1715`; guard
  `src/farmbench/engine/ledger.ts:152-160`.
- **Why it matters:** if the `fsa_paid` marker is lost but the ledger once key
  survives, `postLedgerEntry` returns the unchanged ledger, yet the handler
  still appends an `FSA_PAYMENT` notice and restores the marker. No money
  moves, but the agent is told it was paid.
- **Fix:** check `hasLedgerOnceKey` before building the notice, and emit an
  `FSA_ALREADY_PAID` notice instead when the posting is suppressed.
- **Positive regression:** a fresh year posts once and reports `FSA_PAYMENT`.
- **Negative regression:** a replay with the marker removed posts nothing and
  reports `FSA_ALREADY_PAID`.

---

## Disposition of the previous run's findings

| Previous ID | Claim | Disposition now |
|---|---|---|
| FA-P1-01 | ARC benchmark price caller-supplied | Confirmed as FA-01 |
| FA-P1-02 | Payment limit per crop | Confirmed as FA-02 |
| FA-P1-03 | `get_programs` hides pre-election eligibility/constants | Confirmed as FA-03 |
| FA-P1-04 | Benchmark enabling tool undisclosed; zero payment silent | Partly resolved: `FSA_BENCHMARK_MISSING` notice now exists; enabling-tool half folded into FA-06 |
| FA-P1-05 | Duplicate FSA claim silently skipped | Resolved: `FSA_ALREADY_PAID` notice now exists; replay-notice edge remains as FA-13 |
| FA-P1-06 | FSA receivable has no NAV/scoring caller | Confirmed (stage 6/8) |
| FA-P1-07 | AGI proxy uses cash | Confirmed as FA-07 |
