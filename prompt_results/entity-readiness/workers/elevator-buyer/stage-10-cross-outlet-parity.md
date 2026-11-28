# Stage 10 — Cross-outlet parity with the co-op

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Shared graded quote `spotQuoteForLot` | `src/farmbench/tools/registry/community.ts:526`; `engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Same ticket math both outlets | `src/farmbench/engine/elevator.ts#buildSettlementTicket`; `community.ts:572-577` | source-verified |
| Shared buyer standing authority | `src/farmbench/engine/buyer-standing.ts:81-126` | source-verified |
| Co-op premium conditional | `src/farmbench/tools/registry/community.ts:534-542` | source-verified |

## Complete trace

- `spot_elevator` and `coop_contract` both use the graded quote and `buildSettlementTicket`; caller premium/price cannot bypass grade truth.
- Buyer standing and blacklist shared; `npc-prairie` classified `npc_farm` and does not inherit member terms.
- Co-op premium gated by buyer band (co-op CR-01), not a caller label; no outlet accepts a forged grade.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Same grade/dockage/moisture truth — yes. No bypass — yes. Competitor separation — yes.

## Findings raised here

- EL-04 (Low) (preview ticket at co-op).
