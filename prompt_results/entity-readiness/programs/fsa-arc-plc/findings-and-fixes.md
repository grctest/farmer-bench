# Findings and fixes - FSA ARC/PLC (`arc_plc`)

Severity counts: Critical 0, High 2, Medium 2, Low 3.

## FA-P1-01 - ARC benchmark price is caller-supplied
- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/finance-filings.ts:243-245`; `src/farmbench/engine/programs.ts:1406-1466`; consumed at `src/farmbench/engine/programs.ts:1592-1620`.
- **Why it matters:** `record_arc_benchmark` stores `benchmark = olympicAverageYield * priceCentsPerBu` where the price comes from the tool caller. The state cross-check (`validateArcBenchmarkAgainstState`, `programs.ts:1364-1388`) validates only the yields against APH/field history, never the price. An agent can therefore inflate the ARC guarantee and payment up to the per-crop cap - caller-controlled economics.
- **Re-verified:** `finance-filings.ts:243-245` reads the caller price; `recordArcBenchmark` (`programs.ts:1406-1463`) validates it only as a positive integer; `validateArcBenchmarkAgainstState` (`:1364-1388`) checks yields only; `postFsaArcPlc` consumes the stored benchmark at `:1592-1620` (source-verified).
- **Fix:** derive the price from `FSA_CALIBRATED_REFERENCE_CENTS` (or reject a price outside a state-backed band) inside `recordArcBenchmark`, and ignore/flag the caller `priceCentsPerBu` as an advisory arg.
- **Positive regression:** recording a normal yield history yields the same benchmark as `olympicAverageYield * referencePrice`.
- **Negative regression:** passing `priceCentsPerBu` far above the reference does not increase the stored benchmark or the Night payment.

## FA-P1-02 - Payment limit is per crop, not a shared per-person cap
- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/programs.ts:376`, `407-419`; `1484-1672`.
- **Why it matters:** `FSA_PAYMENT_LIMIT_CENTS` is applied separately inside `arcPaymentCents`/`plcPaymentCents` for each crop. `postFsaArcPlc` loops over corn, soybean and winter wheat with no cumulative cap, so up to 3 x 12,500,000 cents can post in one year, exceeding the statutory per-person limit.
- **Re-verified:** per-call caps at `programs.ts:388` and `:419`; the crop loop at `:1502-1670` never tracks a running total (source-verified).
- **Fix:** track a per-year FSA payment total (e.g. in `programsState.funds`) and pass `paymentLimit - alreadyPaid` into each computation, or reject further payments once the shared limit is reached.
- **Fix note:** `arcPaymentCents`/`plcPaymentCents` are shared with the readout `fsaPaymentReadout` (`src/farmbench/engine/fsa.ts:163-181`), so the remaining-limit must be applied there too or the readout will overstate the payment. Do not change the helpers' default cap without updating both callers.
- **Positive regression:** one crop pays the full cap.
- **Negative regression:** after corn pays the cap, soybean and wheat pay zero (with a `FSA_PAYMENT_LIMIT_REACHED` notice).

## FA-P1-03 - `get_programs` hides pre-election eligibility and constants
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/observe.ts:1313-1375`; constants at `engine/programs.ts:297-305`.
- **Why it matters:** FSA entries exist only for crops already elected, so an agent cannot discover base acres, eligibility or deadlines before enrolling; the AGI ceiling and payment limit are never published by any tool.
- **Re-verified:** `observe.ts:1313-1326` derives entries from `arc_plc:` applications only; `get_fsa_payment` (`registry/finance.ts:1545-1644`) reports per-crop eligibility but no AGI ceiling or payment-limit constant (source-verified).
- **Fix:** emit an FSA entry for every crop with base acres (or accept a requested crop) and include `agiCeilingCents` / `paymentLimitCents` in the readout.
- **Positive regression:** `get_programs` on a fresh standard farm lists corn/soybean/wheat with base acres and day-345 election deadline.
- **Negative regression:** a crop without base acres is not shown as eligible.

## FA-P1-04 - ARC benchmark enabling tool is undisclosed; zero payment is silent
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/programs.ts:1615-1623`; `src/farmbench/tools/registry/observe.ts:1369-1373`.
- **Why it matters:** ARC pays 0 when no benchmark is recorded and emits no notice; `record_arc_benchmark` is never listed as an enabling tool, so an agent cannot tell why ARC paid nothing.
- **Re-verified:** `if (benchmark > 0)` guarded payment then `if (paymentCents <= 0) continue;` at `programs.ts:1615-1623`; `get_programs` enabling tools are `apply_grant`, `file_acreage_report`, `close_program_documents` only (`observe.ts:1369-1373`) (source-verified).
- **Fix:** add a `FSA_BENCHMARK_MISSING` notice at Night and add `record_arc_benchmark` to `get_programs` enabling tools.
- **Positive regression:** ARC with a recorded benchmark pays.
- **Negative regression:** ARC without a benchmark emits the notice and pays 0.

## FA-P1-05 - Duplicate FSA claim is silently skipped
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/programs.ts:1503-1504`.
- **Why it matters:** a second claim for an already-paid crop-year just continues; there is no rejection code as the brief's once-only gate expects.
- **Re-verified:** `if (apps.includes(paidKey)) continue;` at `programs.ts:1503-1504` (source-verified).
- **Fix:** emit a `FSA_ALREADY_PAID` notice or guarded result when `paidKey` is present.
- **Positive regression:** first claim posts.
- **Negative regression:** second claim posts nothing and reports `FSA_ALREADY_PAID`.

## FA-P1-06 - FSA receivable has no NAV/scoring caller
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/programs.ts:431-463`; read at `src/farmbench/tools/registry/finance.ts:1568-1577` and internally at `src/farmbench/engine/programs.ts:1627-1632`.
- **Why it matters:** an earned-but-unpaid FSA payment is valued by `fsaReceivableValuation` but never enters scoring/NAV, so a pending payment is invisible to the balance sheet.
- **Correction:** the original said the helper is read only by the finance readout; it is also called inside `postFsaArcPlc` (`programs.ts:1627-1632`), but only to render the haircut in the notice after cash is already posted. The central claim (no scoring/NAV caller) is confirmed: callers are the readout, that notice, and public re-exports (`public/engine.ts:525`, `public/engine-finance.ts:211`).
- **Fix:** include the valuation as a scoring asset bucket until settlement.
- **Fix note (needs improvement):** `postFsaArcPlc` posts cash directly on day 215 (`programs.ts:1633-1656`), and `get_fsa_payment` labels its estimate `payable: false` (`registry/finance.ts:1607`). Adding that estimate to NAV would let an agent raise NAV from a non-payable readout and would double count once cash posts. Only add a NAV bucket if a real receivable is first booked at earning (post `receivables` instead of cash, settle at 215); otherwise the correct fix is to leave the readout advisory and document it.
- **Positive regression:** a pre-day-215 earned payment raises NAV by the haircut value only if a matching receivable is on the ledger.
- **Negative regression:** after settlement the receivable is zero and cash rises instead (no double count).

## FA-P1-07 - AGI proxy uses cash balance when no tax return exists
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/programs.ts:1055-1058`; `src/farmbench/tools/registry/programs.ts:216-221`.
- **Why it matters:** `taxLastFiled.incomeCents ?? cashCents` treats cash on hand as adjusted gross income, so a cash-rich but low-income farm can be wrongly rejected, and a high-income farm with low cash wrongly accepted.
- **Re-verified:** the same proxy is used at election (`registry/programs.ts:216-221`, `:787`) and at Night through `fsaEligibilityForState` (`engine/programs.ts:1055-1058`) (source-verified).
- **Fix:** use filed income, and when absent use a documented conservative proxy with an explicit `agiSource` in the result.
- **Positive regression:** with a filed return, the ceiling uses filed income.
- **Negative regression:** without a return, the readout reports the proxy source rather than silently equating it to AGI.

## New findings (enhancement pass)

None added. The prompt checklist (identity/constants, eligibility, deadlines, payment computation, Night once-only, live vs advisory, observation, invariants) is already covered by FA-P1-01..07, and the additional candidates examined (missing market price defaulting to zero, missing APH maximizing ARC, election-time acreage-report defaulting) did not meet the evidence standard: the three FSA crops are seeded with prices and APH (`scenario.ts:790`), and the acreage gate is re-enforced at Night.

## Enhancement pass summary

| ID | Original severity | Disposition | Enhanced severity |
| --- | --- | --- | --- |
| FA-P1-01 | High | Confirmed | High |
| FA-P1-02 | High | Confirmed (fix shared with readout) | High |
| FA-P1-03 | Medium | Confirmed | Medium |
| FA-P1-04 | Medium | Confirmed | Medium |
| FA-P1-05 | Low | Confirmed | Low |
| FA-P1-06 | Low | Corrected (incomplete location) | Low |
| FA-P1-07 | Low | Confirmed | Low |

Counts: 6 confirmed, 1 corrected, 0 invalidated, 0 new.
