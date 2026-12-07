# Stages 4-6: Payment computation, Night posting, live path vs advisory

The payment must be computed from persisted base acres in integer cents, must not accept a caller price, must withhold on spot-check/document failures, must post once per year at Night, and must not treat an advisory helper as a live path.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| ARC constants | `ARC_REVENUE_GUARANTEE_PCT = 86`, `ARC_MAX_PAYMENT_PCT = 10` | `src/farmbench/engine/programs.ts:301-303` | source-verified |
| ARC formula | guarantee = bench*86%; loss = max(0, guarantee-actual); per-acre = min(loss, bench*10%); payment = per-acre*baseAcres*85%; capped by limit | `src/farmbench/engine/programs.ts:400-420` | source-verified |
| PLC formula | priceLoss*baseAcres*paymentYield*85%, capped by limit | `src/farmbench/engine/programs.ts:371-389` | source-verified |
| Payment source | baseAcres/aph/benchmark/spot from state | `src/farmbench/engine/programs.ts:1537-1622` | source-verified |
| Caller cannot supply payment | `apply_grant` accepts `filedAcres` only for the acreage report; payment is never read from args | `src/farmbench/tools/registry/programs.ts:749-758`, `842-913` | source-verified |
| Night caller | `postFsaArcPlc` invoked in `finance/lending-night.ts` | `src/farmbench/engine/finance/lending-night.ts:142` | source-verified |
| Day gate | no-op unless `clock.day === FSA_PAYMENT_DAY` | `src/farmbench/engine/programs.ts:1485` | source-verified |
| Once-per-year guard | `fsa_paid:<year>:<crop>` key checked then pushed | `src/farmbench/engine/programs.ts:1503-1504`, `1669` | source-verified |
| Spot-check withhold | `FSA_SPOT_CHECK_CODE = 'ACREAGE_SPOT_CHECK_FAILED'` | `src/farmbench/engine/programs.ts:289`, `1538-1558` | source-verified |
| Unclosed documents withhold | `FSA_DOCUMENTS_INCOMPLETE`, message names `close_program_documents` | `src/farmbench/engine/programs.ts:1560-1576` | source-verified |
| Ledger/NAV settlement | `postLedgerEntry` cash debit / gov_payments credit; cash reconciled from ledger | `src/farmbench/engine/programs.ts:1633-1656` | source-verified |
| Advisory helper | `allocateExtendedPrograms` has no caller outside barrel exports | `src/farmbench/engine/programs.ts:649`; only re-exports | source-verified |
| CRP helper | `crpEnrollmentEffects` has a production caller in `leases.ts` | `src/farmbench/tools/registry/leases.ts:2089` | source-verified |
| ARC benchmark writer | `record_arc_benchmark` takes caller `priceCentsPerBu` | `src/farmbench/tools/registry/finance-filings.ts:207`, `243-259` | source-verified |
| Benchmark validation | `validateArcBenchmarkAgainstState` checks yields only, not price | `src/farmbench/engine/programs.ts:1364-1388` | source-verified |

## Trace
At Night on day 215 `postFsaArcPlc` builds an election map from `arc_plc:` applications (`programs.ts:1487-1498`), skips crops already bearing `fsa_paid:<year>:<crop>` (`1503-1504`), re-runs `fsaEligibilityForState`, the acreage spot check and document closure, then prices PLC or ARC from persisted state and posts one ledger entry. `fsaNetPaymentCents` applies sequestration (`1625`).

ARC pricing depends on `fsa_arc_benchmark_<crop>` in `programsState.funds` (`1593`), written by `record_arc_benchmark`. That tool's price is entirely caller-supplied (`finance-filings.ts:243-245`) and the state cross-check validates only the yields (`programs.ts:1381-1387`). Because `benchmark = olympicAverageYield * callerPrice` (`programs.ts:1406-1466`), a caller can raise the benchmark and therefore the ARC payment up to the per-crop cap. When the benchmark is absent, `postFsaArcPlc` silently pays 0 with no notice (`1615-1623`).

`allocateExtendedPrograms` is advisory only (no live caller). `crpEnrollmentEffects` is not advisory-only in the CRP path, but for ARC/PLC it is irrelevant; `postFsaArcPlc` filters `arc_plc:`/`ARC:`/`PLC:` elections and never pays CRP.

## Gate classification
- Executed: **pass** (Night runs, state mutates, once guard present).
- Effective: **partial** - persisted truth drives the payment except the ARC price, which is a caller label.
- Settled/durable: **pass** for cash posting once; receivable valuation is advisory only (see stage 4).
- Duplicate claim: silently skipped, no rejection code (Low).
