# Stage 5 — Profit and recurrence

**Verdict: not functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Seed-lot revenue through the specialty path | fail | no outlet sells a seed lot as seed; the IP path sells grain carrying `seedLot` provenance (`markets-specialty.ts:212`) | source-verified |
| Second seed year | partial | seed lots and contracts are year-keyed and repeat; there is no seed-product cycle to repeat | source-verified |
| Invariants | pass | `assertStateInvariants` covers inventory and seed lots | source-verified |
| 365-day terminal state | not probed | no authorized run | not re-probed |
| Economic viability | not established | no run; the product loop is absent | not verifiable |

## Trace

- Inventory/NAV: seed lots are assets valued like inputs; no certified-seed finished good exists.
- Settlement: `settledLotPriceCents`, `identityPreservedSettlementCents`.
- Symbols: `SeedLotState` (`state/foundation-seams.ts:192`), `seedLotExitGate` (`crop-completion.ts:302`).

## Notes

`seedLotExitGate` exists for planting/consumption, not sale. Without a conditioning/sale path and a working relicense path, the persona cannot turn seed identity into revenue or recover from a licence breach; technical support is the blocker, independent of economics.
