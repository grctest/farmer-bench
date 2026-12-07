# Stage 5 - Sale gate and price authority

Graded lots are priced from their persisted booked value, but the graded sale gate is enforced only on `sell_direct` and one community outlet, not on every outlet.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Price | `gradedLotPriceCentsPerKg` | `src/farmbench/engine/value-added-processing.ts:327-333` | Pass |
| Gate | `gradedLotSaleGate` | `value-added-processing.ts:345-371` | Pass |
| `sell_direct` | gate call | `src/farmbench/tools/registry/market-channels.ts:784-803` | Pass |
| Community | gate call | `src/farmbench/engine/community.ts:437` | Pass |
| `sell_spot` | no gate | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:734` | Fail |
| Elevator | no gate | `src/farmbench/engine/elevator.ts` (no `isGradedLotId`) | Fail |
| `sell_product` crop redirect | no gate | `src/farmbench/tools/registry/markets.ts:853-900` | Fail |

## Trace

- `sell_direct` reads `gradedLotPriceCentsPerKg` and blocks `WITHDRAWAL_ACTIVE`/`EXPIRED_PRODUCT` (`market-channels.ts:784-803`).
- `grep` for `isGradedLotId|gradedSpoiled|GRADED` finds no match in `elevator.ts`, `markets-tool-sell-spot.ts` or `market-sale-paths.ts`.
- A graded lot is not `processed_*`, so `sell_product` redirects it to the crop sale tools rather than to `sellFinishedGoodLot`.

## Findings

- **PH-A (High):** a spoiled or withdrawal-held graded lot can be sold through `sell_spot` or the elevator because those outlets never call `gradedLotSaleGate`.

## Verdict

Partially functional: price authority is caller-proof, gate parity is not.
