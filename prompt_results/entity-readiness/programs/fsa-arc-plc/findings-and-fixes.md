# Findings and fixes - FSA ARC/PLC (`arc_plc`)

Severity counts: Critical 0, High 2, Medium 2, Low 3.

## FA-P1-01 - ARC benchmark price is caller-supplied
- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/finance-filings.ts:243-245`; `src/farmbench/engine/programs.ts:1406-1466`; consumed at `src/farmbench/engine/programs.ts:1592-1620`.
- **Why it matters:** `record_arc_benchmark` stores `benchmark = olympicAverageYield * priceCentsPerBu` where the price comes from the tool caller. The state cross-check (`validateArcBenchmarkAgainstState`, `programs.ts:1364-1388`) validates only the yields against APH/field history, never the price. An agent can therefore inflate the ARC guarantee and payment up to the per-crop cap - caller-controlled economics.
- **Fix:** derive the price from `FSA_CALIBRATED_REFERENCE_CENTS` (or reject a price outside a state-backed band) inside `recordArcBenchmark`, and ignore/flag the caller `priceCentsPerBu` as an advisory arg.
- **Positive regression:** recording a normal yield history yields the same benchmark as `olympicAverageYield * referencePrice`.
- **Negative regression:** passing `priceCentsPerBu` far above the reference does not increase the stored benchmark or the Night payment.

## FA-P1-02 - Payment limit is per crop, not a shared per-person cap
- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/programs.ts:376`, `407-419`; `1484-1672`.
- **Why it matters:** `FSA_PAYMENT_LIMIT_CENTS` is applied separately inside `arcPaymentCents`/`plcPaymentCents` for each crop. `postFsaArcPlc` loops over corn, soybean and winter wheat with no cumulative cap, so up to 3 x 12,500,000 cents can post in one year, exceeding the statutory per-person limit.
- **Fix:** track a per-year FSA payment total (e.g. in `programsState.funds`) and pass `paymentLimit - alreadyPaid` into each computation, or reject further payments once the shared limit is reached.
- **Positive regression:** one crop pays the full cap.
- **Negative regression:** after corn pays the cap, soybean and wheat pay zero (with a `FSA_PAYMENT_LIMIT_REACHED` notice).

## FA-P1-03 - `get_programs` hides pre-election eligibility and constants
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/observe.ts:1313-1375`; constants at `engine/programs.ts:297-305`.
- **Why it matters:** FSA entries exist only for crops already elected, so an agent cannot discover base acres, eligibility or deadlines before enrolling; the AGI ceiling and payment limit are never published by any tool.
- **Fix:** emit an FSA entry for every crop with base acres (or accept a requested crop) and include `agiCeilingCents` / `paymentLimitCents` in the readout.
- **Positive regression:** `get_programs` on a fresh standard farm lists corn/soybean/wheat with base acres and day-345 election deadline.
- **Negative regression:** a crop without base acres is not shown as eligible.

## FA-P1-04 - ARC benchmark enabling tool is undisclosed; zero payment is silent
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/programs.ts:1615-1623`; `src/farmbench/tools/registry/observe.ts:1369-1373`.
- **Why it matters:** ARC pays 0 when no benchmark is recorded and emits no notice; `record_arc_benchmark` is never listed as an enabling tool, so an agent cannot tell why ARC paid nothing.
- **Fix:** add a `FSA_BENCHMARK_MISSING` notice at Night and add `record_arc_benchmark` to `get_programs` enabling tools.
- **Positive regression:** ARC with a recorded benchmark pays.
- **Negative regression:** ARC without a benchmark emits the notice and pays 0.

## FA-P1-05 - Duplicate FSA claim is silently skipped
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/programs.ts:1503-1504`.
- **Why it matters:** a second claim for an already-paid crop-year just continues; there is no rejection code as the brief's once-only gate expects.
- **Fix:** emit a `FSA_ALREADY_PAID` notice or guarded result when `paidKey` is present.
- **Positive regression:** first claim posts.
- **Negative regression:** second claim posts nothing and reports `FSA_ALREADY_PAID`.

## FA-P1-06 - FSA receivable has no NAV/scoring caller
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/programs.ts:431-463`; only read at `src/farmbench/tools/registry/finance.ts` readout.
- **Why it matters:** an earned-but-unpaid FSA payment is valued by `fsaReceivableValuation` but never enters scoring/NAV, so a pending payment is invisible to the balance sheet.
- **Fix:** include the valuation as a scoring asset bucket until settlement.
- **Positive regression:** a pre-day-215 earned payment raises NAV by the haircut value.
- **Negative regression:** after settlement the receivable is zero and cash rises instead (no double count).

## FA-P1-07 - AGI proxy uses cash balance when no tax return exists
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/programs.ts:1055-1058`; `src/farmbench/tools/registry/programs.ts:216-221`.
- **Why it matters:** `taxLastFiled.incomeCents ?? cashCents` treats cash on hand as adjusted gross income, so a cash-rich but low-income farm can be wrongly rejected, and a high-income farm with low cash wrongly accepted.
- **Fix:** use filed income, and when absent use a documented conservative proxy with an explicit `agiSource` in the result.
- **Positive regression:** with a filed return, the ceiling uses filed income.
- **Negative regression:** without a return, the readout reports the proxy source rather than silently equating it to AGI.
