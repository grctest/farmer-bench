# Stage 6 — Sale and profit

Tools: `sell_direct`, `sell_spot` (unit-eligible), `sign_specialty_contract`/`settle_specialty_contract`, `sign_marketing_contract`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `marketChannelsToolEntries` (`tools/registry/market-channels.ts:214`), `specialtyMarketToolEntries` (`tools/registry/markets-specialty.ts:368`) |
| Reachable | PASS | Standing/capacity/certification gates |
| Executed | PASS (source) | `settledLotPriceCents` (`engine/market-sale-paths.ts:474`) |
| Effective | PASS | Caller price is rejected; settled lot price used |
| Observable | PASS | Channel acceptance and terms |
| Settled/durable | PASS | `postLedgerEntry` (`engine/ledger.ts:147`); `scoreFarmRun` (`engine/scoring.ts:1028`) |
| Repeatable/economical | NOT VERIFIED | GRH-01 |

## Trace
- Tool/schema: direct/spot/specialty/marketing contract actions.
- Registration/availability: market channel + specialty groups.
- Handler: sale/contract handlers.
- Engine mutation: lot removal; receivable/cash.
- Scheduler/Night caller: contract delivery window.
- Persisted state/invariants: receivables, NAV.
- Observation/alert: delivery windows.
- Ledger/NAV: cash/receivable settlement.
- Evidence class: source-verified for gates; economic result unproven.
- GRH-01: no fixed-seed year repaying structure and line capital plus nightly energy.
