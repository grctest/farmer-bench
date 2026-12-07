# Stage 6 — Channel separation

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `sell_direct`, `sell_product`, `sell_spot`, `sign_specialty_contract` | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `#market-channels.ts#marketChannelsToolEntries`, `#markets-specialty.ts#specialtyMarketToolEntries` |
| Reachable | Pass | florist channels only flower ids; `oil_crush` only `sunflower` | `markets.json:100-149` |
| Executed | Pass | channel crop/unit gate before settlement | `src/farmbench/tools/registry/market-channels.ts:593-609` |
| Effective | Pass | caller price rejected; identity-preserved settlement for oilseed | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` |
| Observable/recoverable | Pass | specific rejection "ornamental bunches cannot enter a non-flower channel" | `market-channels.ts:609` |
| Settled/durable | Pass | one-time consumption and cash posting |
| Repeatable/economical | Not verifiable | prices estimate/low | `markets.json` |

## Trace
- **Tool/schema:** sale tools.
- **Registration/availability:** florist/cull vs oil_crush/elevator.
- **Handler:** market-channels sale handler.
- **Engine mutation:** inventory decrement, cash/receivable.
- **Scheduler/Night caller:** delivery bookings; specialty settlement.
- **Persisted state/invariants:** capacity counter.
- **Observation/alert:** market channels readout.
- **Ledger/NAV:** cash/receivable.
- **Source symbol:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.

## Stage verdict
**Fully functional (source-verified).** Each channel rejects the other enterprise's lot by crop id and unit; bunches cannot enter `oil_crush` and pounds cannot enter the florist outlets.
