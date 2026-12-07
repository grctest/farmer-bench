# Stage 7 — Sale and profit

Tools: harvest + `sell_spot`/`sell_direct`/`sign_marketing_contract`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `marketChannelsToolEntries`, `marketsToolEntries` |
| Reachable | PASS | Standing/capacity |
| Executed | PASS (source) | Sale handlers; `settledLotPriceCents` (`engine/market-sale-paths.ts:474`) |
| Effective | PASS | Caller price rejected; settled price used |
| Observable | PASS | Channel terms |
| Settled/durable | PASS | `postLedgerEntry` (`engine/ledger.ts:147`), `scoreFarmRun` (`engine/scoring.ts:1028`) |
| Repeatable/economical | NOT VERIFIED | Information spend vs. yield/profit unproven |

## Trace
- Tool/schema: spot/direct/marketing contract.
- Registration/availability: markets groups.
- Handler: sale handlers.
- Engine mutation: lot removal; cash/receivable.
- Scheduler/Night caller: market tick.
- Persisted state/invariants: inventory/receivables/NAV.
- Observation/alert: channel capacity.
- Ledger/NAV: settlement.
- Evidence class: source-verified for gates; economic result unproven.
- F08-02 / F08-E1: no source path settles noise-reduction into yield or revenue; information costs are debits whose return is unproven.
