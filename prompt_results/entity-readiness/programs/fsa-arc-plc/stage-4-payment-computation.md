# Stage 4: Payment computation

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `record_arc_benchmark` records ARC history and benchmark; `close_program_documents` closes required documents; payments are never a caller argument | `src/farmbench/tools/registry/finance-filings.ts:207`; `src/farmbench/tools/registry/programs.ts:1819` |
| Reachable | Both tools phase `M/A/E`; `postFsaArcPlc` runs at Night | `lending-night.ts:129` |
| Executed | Payment is computed from base acres, APH, market spot, benchmark funds and the 85% factor | `programs.ts:1561-1666` |
| Effective | `plcPaymentCents`/`arcPaymentCents` apply the 85% base-acre factor, 86% guarantee and 10% cap; documents and spot check must pass first | `programs.ts:368-417`, `:1589-1605` |
| Observable | Notices `FSA_PAYMENT`, `FSA_PAYMENT_WITHHELD`, `FSA_DOCUMENTS_INCOMPLETE`, `ARC_BENCHMARK_INVALID`, `FSA_BENCHMARK_MISSING`, `ACREAGE_SPOT_CHECK_FAILED` | `programs.ts:1537-1715` |
| Settled | Cash debit / `gov_payments` credit with independent ledger once key `fsa-arc-plc-payment:<year>:<crop>` | `programs.ts:1677-1696` |
| Repeatable | Same-year duplicate is refused by the `fsa_paid:` marker plus ledger once key | `programs.ts:1508-1527`, `:1716` |

## Trace and notes

- `arcPaymentCents` = `min(paymentLimit, min(86% benchmark − actual revenue, 10% benchmark) × baseAcres × 0.85)` (`programs.ts:397-417`). Integer cents throughout.
- **F-01 (High):** the ARC benchmark price is caller-supplied. `record_arc_benchmark` accepts `priceCentsPerBu` (`finance-filings.ts:243-245`) and `recordArcBenchmark` stores `olympicAverageYield × price` as the benchmark used at `programs.ts:1621-1665`. `referenceYieldBuPerAcre` is state-derived and ignored if passed, but price is not. A caller can inflate the benchmark up to the 10% cap.
- **F-02 (High):** `paymentLimitCents` defaults to the full `FSA_PAYMENT_LIMIT_CENTS` inside each per-crop call (`programs.ts:373`, `:404`), so N crops can each receive up to the same limit instead of one shared per-person cap.
- Spot check compares filed acres with `fsaPlantedAcresForCrop` evidence (`programs.ts:1562-1587`); a normal harvest falls back to field history/base acres so a completed season does not void payment.
- `fsaNetPaymentCents` applies the calibrated sequestration before posting (`calibrated-finance.ts:311`, `programs.ts:1669`).

Findings: F-01, F-02.
