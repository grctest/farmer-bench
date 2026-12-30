# Stage 4 — Payment computation

**Scope.** Verify `arcPaymentCents` with `FSA_BASE_ACRE_FACTOR_PCT = 85`, `ARC_REVENUE_GUARANTEE_PCT = 86` and `ARC_MAX_PAYMENT_PCT = 10` is computed from persisted base acres with integer cents, and that no caller can supply the payment. Verify `postFsaArcPlc` withholds on the payment-day standing-crop spot check (`FSA_SPOT_CHECK_CODE = 'ACREAGE_SPOT_CHECK_FAILED'`) and on unclosed documents (`close_program_documents` must precede any payment).

**Stage result: Partially functional** (the computation is state-derived and the withhold gates are live; the ARC benchmark that feeds the computation is caller-supplied — FA-01; the cap is per crop — FA-02).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| ARC formula (86% guarantee, 10% cap, 85% base acres) | `programs.ts#arcPaymentCents` | source-verified | implemented exactly |
| PLC formula (reference–spot × yield × 85%) | `programs.ts#plcPaymentCents` | source-verified | implemented |
| Integer cents | `Math.round` in both formulas | source-verified | rounded to whole cents |
| Base acres from persisted state | `postFsaArcPlc` → `next.programs.baseAcres[crop]` | source-verified | not caller-supplied |
| Payment not supplied by caller | `postFsaArcPlc` computes internally | source-verified | no payment arg in any tool |
| Benchmark is caller-supplied | `record_arc_benchmark` (`priceCentsPerBu`, `yields`) → `recordArcBenchmark` | source-verified | **High gap (FA-01)** |
| Benchmark validity re-checked at settlement | `postFsaArcPlc` → `validateArcBenchmarkAgainstState` | source-verified | `ARC_BENCHMARK_INVALID` withholds |
| Missing benchmark withholds | `postFsaArcPlc` → `FSA_BENCHMARK_MISSING` | source-verified | enabling tool named |
| Spot check withholds | `postFsaArcPlc` → `acreageSpotCheck` → notice `ACREAGE_SPOT_CHECK_FAILED` | source-verified | no ledger post |
| Unclosed documents withhold | `postFsaArcPlc` → `fsaDocumentClosureReady` → notice `FSA_DOCUMENTS_INCOMPLETE` | source-verified | `close_program_documents` named |
| Closure marker is year-scoped | `programDocsClosedKey` / `fsaDocumentClosureReady` | source-verified | **not year-scoped (FA-05)** |
| Sequestration applied | `calibrated-finance.ts#fsaNetPaymentCents` (5.7%) | source-verified | net < gross |
| Receivable haircut | `programs.ts#fsaReceivableValuation` (10% until due day 215) | source-verified | advisory only (`get_fsa_payment`) |
| `FSA_SPOT_CHECK_CODE` | `programs.ts#FSA_SPOT_CHECK_CODE = 'ACREAGE_SPOT_CHECK_FAILED'` | source-verified | used by notice and readout |

## Complete trace

- **Trigger (no direct tool):** payment is a Night `postFsaArcPlc` event on day 215. The read-side tools are `get_fsa_payment` (`domain: finance`, `action: 'get_fsa'`, `phase: '*'`) and `get_programs` (`observe`, `phase: '*'`) — both label the estimate `payable: false` / advisory and call `fsaPaymentReadout`.
- **Inputs fed to `postFsaArcPlc`:**
  - `baseAcres = next.programs.baseAcres[crop] ?? 0` (persisted),
  - `aph = next.programs.aph[crop] ?? 0` (persisted),
  - `spot = marketPrice(next.market, marketCrop(crop)) ?? 0`,
  - `benchmark = next.programsState.funds['fsa_arc_benchmark_' + crop] ?? 0` (persisted, written by `record_arc_benchmark`),
  - `history = arcBaseHistoryFor(apps, crop)` (persisted `arc_base:` keys).
- **ARC path:** `validateArcBenchmarkAgainstState` (invalid → `ARC_BENCHMARK_INVALID` notice, withhold, no post); missing benchmark (`<=0`) → `FSA_BENCHMARK_MISSING` notice, withhold; then `arcPaymentCents({baseAcres, benchmarkRevenueCentsPerAcre: benchmark, actualRevenueCentsPerAcre: spot * aph})`.
- **PLC path:** reference price from `FSA_PLC_REFERENCE_CENTS` (calibrated table) → `plcPaymentCents({baseAcres, paymentYieldBuPerAcre: aph, referencePriceCentsPerBu: reference, effectivePriceCentsPerBu: spot})`.
- **Engine mutation:** `postLedgerEntry(next.ledger, clock, memo, [cash debit, gov_payments credit], 'fsa-arc-plc-payment:<year>:<crop>')`; updates `finance.cashCents`; pushes `fsa_paid:<year>:<crop>`; appends `FSA_PAYMENT` notice.
- **Scheduler / Night caller:** `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` → `postFsaArcPlc`; invoked by `finance-system.ts` line 181 every Night.
- **Persisted state / invariants:** `programsState.applications` gains `fsa_paid:<year>:<crop>` (unique per `assertProgramsState`); ledger balance and cash updated together. `fsa_paid` is listed in `NON_PROGRAM_PREFIXES` so it is not treated as a stacking conflict.
- **Observation / alert:** `FSA_PAYMENT` notice (net and sequestration text); `FSA_PAYMENT_WITHHELD` / `ACREAGE_REPORT_LATE` / `FSA_PLANTED_EVIDENCE_MISSING` / `ACREAGE_SPOT_CHECK_FAILED` / `FSA_DOCUMENTS_INCOMPLETE` / `FSA_BENCHMARK_MISSING` / `ARC_BENCHMARK_INVALID` / `FSA_ALREADY_PAID`; delivery codes map to `get_fsa_payment` via `observe-alerts.ts`.
- **Ledger / NAV:** cash debit (asset up) and `gov_payments` credit (income up); `computeNav` sees the higher cash. Payment is a real inflow; the advisory `fsaReceivableValuation` haircut is not posted.
- **Evidence class:** `source-verified`; `tests/unit/engine/fsa-arc-plc-night.test.ts` ("withholds payment when the spot check fails", "posts PLC on day 215…") is `committed-artifact`.

## Withhold gates in `postFsaArcPlc` (all leave ledger unchanged)

| Gate | Condition | Notice code |
|---|---|---|
| Already paid | `fsa_paid:<year>:<crop>` present | `FSA_ALREADY_PAID` |
| Eligibility / report | `!eligibility.eligible \|\| filed === null` | `ACREAGE_REPORT_LATE`, `FSA_PLANTED_EVIDENCE_MISSING`, or `FSA_PAYMENT_WITHHELD` (reasons joined) |
| Spot check | `!acreageSpotCheck(...).passed` | `ACREAGE_SPOT_CHECK_FAILED` (`FSA_SPOT_CHECK_CODE`) |
| Document closure | `!fsaDocumentClosureReady(apps, crop)` | `FSA_DOCUMENTS_INCOMPLETE` (names `close_program_documents`) |
| ARC benchmark | `history.length>0 && validation.status==='invalid'` | `ARC_BENCHMARK_INVALID` |
| ARC benchmark missing | `benchmark <= 0` | `FSA_BENCHMARK_MISSING` (names `record_arc_benchmark`) |
| Zero payment | computed `paymentCents <= 0` | none (silent) |

`close_program_documents` (`domain: finance`, `action: 'close_program_documents'`, `phase: 'M/A/E'`) is the only writer of `program_docs_closed:arc_plc`; it refuses (`MISSING_DOCUMENT`) when the current-year acreage report is absent or the required closure is incomplete.

## Integer-cents check

All money paths stay in integer cents: `arcBenchmarkRevenueCents` rounds `avgYield * price`, `arcPaymentCents` and `plcPaymentCents` round their products, `fsaSequestrationCents` rounds `gross * 5.7%`, and `fsaReceivableValuation` rounds the 10% haircut. No floating-point currency is persisted.

## Exploit reachability (FA-01)

`record_arc_benchmark` accepts any positive integer `priceCentsPerBu`; `recordArcBenchmark` only checks `> 0`. No cross-check against `FSA_CALIBRATED_REFERENCE_CENTS` exists, so `fsa_arc_benchmark_corn` can be set to `180 * 10_000_000`, making the 10% cap bind and paying the full 12,500,000¢ limit for one crop (then FA-02 allows the same on other crops). This is derived from source; it is not claimed as an executed `runtime-probed` result.

