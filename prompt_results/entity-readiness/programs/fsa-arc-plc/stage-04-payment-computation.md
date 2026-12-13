# Stage 4 - Payment computation and document closure (`arc_plc`)

How the ARC/PLC payment is computed from persisted state, how the caller is kept
out of the amount, and the spot-check / document-closure withholdings.
Evidence setup: seed 42, ruleset `standard`, opening scenario "standard
diversified farm", horizon 365 days; **no runtime probe** - arithmetic below is
source-derived, not executed.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| PLC computation | `baseAcres * paymentYield * (reference - effectivePrice)` at 85% of base acres, capped at the limit | `programs.ts#plcPaymentCents` (`:368-386`) | source-verified |
| ARC computation | `min(max(0, 0.86*benchmark - actual), 0.10*benchmark) * baseAcres * 0.85`, capped | `programs.ts#arcPaymentCents` (`:397-417`) | source-verified |
| Integer cents | every branch rounds with `Math.round` and returns whole cents | `programs.ts:379-385`, `:413-416` | source-verified |
| Base acres source | persisted `state.programs.baseAcres[cropKey]` | `programs.ts:1560`; readout `fsa.ts:100` | source-verified |
| Benchmark source | persisted `programsState.funds['fsa_arc_benchmark_<crop>']` | written `programs.ts:1459-1462`; read `:1620-1621`, `fsa.ts:112-113` | source-verified |
| Benchmark writer | `record_arc_benchmark` | `src/farmbench/tools/registry/finance-filings.ts:207-294`; `programs.ts#recordArcBenchmark` (`:1410-1467`) | source-verified |
| Benchmark price authority | caller `priceCentsPerBu`, only checked positive | `finance-filings.ts:243-245`; `programs.ts:1429-1434`, `:1444-1448` | source-verified |
| Benchmark yield authority | state-backed APH/field history with 25% tolerance, >= 3 years | `programs.ts#validateArcBenchmarkAgainstState` (`:1368-1392`), `#arcBenchmarkYieldIssue` (`:1352-1365`), `#ARC_BENCHMARK_YIELD_TOLERANCE_PCT` (`:1287`) | source-verified |
| Caller cannot pass the payment | no tool argument sets `paymentCents`; the amount is derived in `postFsaArcPlc` | `programs.ts:1605-1669` | source-verified |
| Spot check at settlement | filed vs planted evidence, 5% tolerance, code `ACREAGE_SPOT_CHECK_FAILED` | `programs.ts:1560-1587`; `FSA_SPOT_CHECK_CODE` (`:286`) | source-verified |
| Planted evidence fallback | standing -> field history -> base acres | `programs.ts#fsaPlantedAcresForCrop` (`:1138-1169`) | source-verified |
| Document closure gate | `close_program_documents` must precede payment; marker `program_docs_closed:<id>` | `programs.ts#fsaDocumentClosureReady` (`:799-813`); consumed `:1588-1604`; tool `registry/programs.ts:1818-1984` | source-verified |
| Closure marker year scope | none - marker carries no year | `programs.ts:289`, `:799-813`; `registry/programs.ts:1954-1966` | source-verified |
| Withholding notices | `ACREAGE_REPORT_LATE`, `FSA_PLANTED_EVIDENCE_MISSING`, `FSA_PAYMENT_WITHHELD`, `ACREAGE_SPOT_CHECK_FAILED`, `FSA_DOCUMENTS_INCOMPLETE`, `ARC_BENCHMARK_INVALID`, `FSA_BENCHMARK_MISSING` | `programs.ts:1538-1557`, `:1566-1586`, `:1589-1603`, `:1626-1658` | source-verified |
| Sequestration | 5.7% net reduction | `calibrated-finance.ts:312-321`; applied `programs.ts:1668` | source-verified |
| Readout parity | same evidence, reference table and netting | `src/farmbench/engine/fsa.ts#fsaPaymentReadout` (`fsa.ts:71-188`) | source-verified |
| Readout tolerance | literal `5` instead of the named constant | `fsa.ts:120` | source-verified |

## Trace

At Night on day 215, `postFsaArcPlc` collects the active election per crop from
the application seam (`programs.ts:1491-1502`). For each elected crop it:

1. Skips a crop already marked `fsa_paid:<year>:<crop>`, emitting a
   `FSA_ALREADY_PAID` notice (`:1507-1527`).
2. Reads the filed acreage, planted evidence and the shared eligibility gate
   (`:1528-1531`), withholding with a specific notice when a gate fails
   (`:1531-1558`).
3. Runs the 5% spot check (`:1560-1587`).
4. Requires the document-closure marker (`:1588-1604`).
5. Computes PLC or ARC from persisted state (`:1605-1665`): PLC uses the market
   spot price and APH against the calibrated reference; ARC uses the persisted
   benchmark and `spot * aph` as actual revenue. A missing benchmark or an
   invalid benchmark with recorded history withholds the ARC payment with a
   named notice.
6. Applies sequestration (`:1667-1669`), values the receivable for the notice
   only (`:1670-1675`), and posts cash/income with a once key
   (`:1676-1695`).
7. Records the payment notice and the `fsa_paid` marker (`:1696-1715`).

The caller cannot set the payment, but can set the ARC benchmark **price**:
`record_arc_benchmark` stores `olympicAverage(yields) * priceCentsPerBu` and
the price is validated only as a positive integer. Yields are cross-checked
against state-backed APH, the price is not. An agent can therefore raise the
ARC guarantee, and the 10%-of-benchmark per-acre cap, to any value, reaching
the 12,500,000c per-crop cap (FA-01). Source-derived: with corn base 20 and APH
180, the per-acre cap is `0.1 * 180 * price`; the 12,500,000c payment cap is
reached at a price of about 40,850c/bu versus the 442c reference.

The payment limit is applied inside each helper call, so three elected crops
can each collect 12,500,000c in one year (FA-02).

The spot check is weak in the common case: the base-acre fallback means a filed
acreage equal to base acres passes with no planted crop at all
(`programs.ts:1165-1168`). This is a documented design choice ("a normal
harvest cannot void a filed payment", `:1134-1137`) but it makes the check
nearly vacuous for a rational agent.

The document-closure marker is `program_docs_closed:arc_plc` with no year
component and is never cleared, so after the first year,
`fsaDocumentClosureReady` is permanently true and `close_program_documents`
is no longer a precondition for payment (FA-04). The current-year acreage
report is still required by the eligibility gate, so the substantive acreage
requirement survives.

## Gate classification

- **Exposed: pass** - `record_arc_benchmark` and `close_program_documents`
  registered once.
- **Reachable: pass** - benchmark requires >= 3 plausible history years and a
  crop with a reference price.
- **Executed: pass** - computation, posting and markers all run in the real
  Night path.
- **Effective: partial** - the payment formula, cap, sequestration and spot
  check run, but the price input and the per-crop cap are caller-exploitable
  and the closure gate expires after year one.
- **Observable: pass with a gap** - every withholding has a notice; a computed
  zero payment (no revenue loss) is silent.
