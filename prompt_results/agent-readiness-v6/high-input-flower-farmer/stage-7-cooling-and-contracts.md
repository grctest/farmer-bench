# Stage 7 — Cooling and florist contracts

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `sell_direct`, `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract`, `get_market_standing`, `settleDueCollections` | `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries`, `#marketChannelsToolEntries` |
| Reachable | Pass | florist programme allows both flower ids | `src/farmbench/engine/specialty-contracts.ts:1033-1037` |
| Executed | Pass | standing/IP/identity gates then settlement | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`, `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` |
| Effective | Pass | caller price rejected; premium-per-unit applied | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Observable/recoverable | Pass | standing, delivery slots, required documents disclosed | `specialty-contracts.ts:1010-1038` |
| Settled/durable | Pass | receivables then collections |
| Repeatable/economical | Not verifiable | 18c/bunch premium is estimate/low | `specialty-contracts.ts:1020` |

## Trace
- **Tool/schema:** contract id, document kind, lot id.
- **Registration/availability:** florist programme `FLORIST_PROGRAMME_ID`.
- **Handler:** specialty market tools.
- **Engine mutation:** contract state, delivery booking, settlement.
- **Scheduler/Night caller:** `settleDueCollections` at delivery day.
- **Persisted state/invariants:** contract, receivables.
- **Observation/alert:** standing and shortfall.
- **Ledger/NAV:** receivable then cash; shortfall charge.
- **Source symbol:** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`.

## Stage verdict
**Partially functional.** The florist contract programme is real (bunch unit, cooler log, grade certificate, morning/afternoon slots, shortfall penalty), but it rides generic specialty machinery and stores the per-bunch premium in a bushel-named field. Finding HI-02.
