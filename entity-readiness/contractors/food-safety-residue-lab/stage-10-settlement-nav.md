# Stage 10 — Settlement, ledger and NAV

**Stage verdict: Partially functional.** The fine posts as a balanced ledger entry and blocked lots never become receivables; withdrawal/withholding state persists across ticks and the year boundary. But there is no test fee, the fine can post more than once per lot (FSL-03), and residue/traceability success does not drive a NAV bucket (FSL-10).

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Fine posts once through `postLedgerEntry` | source-verified | `registry-livestock-sales.ts:471-490`, `engine/ledger.ts#postLedgerEntry` | PARTIAL (FSL-03) |
| Cash and NAV reflect fine at same tick | source-verified | `finance.cashCents = accountBalanceCents(fined,'cash')` (`registry-livestock-sales.ts:491-501`); `scoring.ts#computeNav` reads ledger cash | PASS |
| Blocked lots not counted as receivables by `scoreFarmRun` | source-verified | Rejection branch returns before revenue/receivable (`registry-livestock-sales.ts:517`); no sale path posts a receivable on failure | PASS |
| Persistence across `runTick` and year boundary | source-verified | `runTick` checks `assertStateInvariants` (`tick.ts:102-104`); apiary withdrawal tick is absolute (`registry-livestock-bees-actions.ts:520`), `absoluteRunDay` (`core/calendar.ts#absoluteRunDay`) | PASS |
| Test fees post once | source-verified | no fee exists | FAIL (**FSL-01**) |
| Residue success in NAV | source-verified | `environmentalQualityBreakdown` traceability credit is verification-only (`scoring.ts:406-425`, `verification.ts:543-575`) | FAIL (**FSL-10**) |

## Full trace

- **Public tool/action + exact schema.** `sell_product`/`sell_spot`/`sell_direct` carry settlement; `get_food_safety_status`/`get_residue_status` are read-only. No fee-paying tool.
- **Registration / availability predicate.** As prior stages.
- **Handler.** `sellLivestockProduct` revenue/ledger (`registry-livestock-sales.ts:745-795,830+`), fine (`:471-501`), `market-sale-paths.ts` bookReceivable (success path), `ledger.ts#postLedgerEntry`.
- **Engine mutation.** Ledger balanced postings; `finance.cashCents` recomputed from ledger after each post; inventory removal on success only.
- **Scheduler/Night caller.** Night finance settles payables/receivables (`finance-system.ts`, `finance-night.md`), but residue fine posts inline at sale, not at Night. `runTick` (`tick.ts:80-105`) validates invariants.
- **Persisted state + invariants.** `residueTestResult` undeclared/unvalidated (FSL-09); `lotHoldUntilTick` declared (`storage-state.ts:58`) but unbounded; `assertStateInvariants` (`invariants.ts:89`) checks ledger balance and safe-integer sweeps (`:892-894`).
- **Observation/alert.** `get_residue_status` shows `fineCents` before committing (`quotes.ts:680-688`); `get_food_safety_status` shows `residueTestFineCents` (`w3-read-tools.ts:436`).
- **Ledger/NAV settlement.** `postLedgerEntry` (`ledger.ts`), `accountBalanceCents`, `scoreFarmRun`/`computeNav` (`scoring.ts`). Traceability NAV via `recordVerificationOutcome` only.
- **Evidence class:** all **source-verified**; no runtime probe; committed reference baseline not used for profitability claims.

## Findings

- **FSL-01 (Critical)** — no test fee settlement.
- **FSL-03 (High)** — fine not once-only.
- **FSL-09 (Low)** — persisted result seam unvalidated.
- **FSL-10 (Low)** — no residue-specific NAV adjustment.
