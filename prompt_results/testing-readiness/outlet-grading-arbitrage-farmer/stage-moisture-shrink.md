# Stage: moisture and shrink parity

Shrink and moisture dockage must apply at every outlet, not just the elevator.
Docs: `lat.md/marketing-channels.md#Elevator and freight`,
`lat.md/marketing-channels.md#Unit-aware crop sale routing`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `sell_spot` (elevator) and `sell_product`/direct channels |
| Reachable | pass | both registered |
| Executed | elevator yes, direct no | elevator computes drying/shrink (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:460-564`); direct passes `dryingFee=0`, `paidQuantity=quantity` (`src/farmbench/tools/registry/market-channels.ts:1148-1161`) |
| Effective | **fail** | a wet grain lot sold direct pays full quantity and grade price |
| Observable/recoverable | partial | elevator reports `dryingFeeStatus`; direct reports none |
| Settled/durable | pass | both post through `sellSpotLot` |
| Repeatable/economical | pass | the gap is repeatable per lot |

## Per-stage trace

- Elevator severe-moisture reject: `elevatorMoistureDisposition` (`markets-tool-sell-spot.ts:482-507`).
- Elevator drying fee: `elevatorDryingFeeCents` (`:520-533`).
- Elevator scale shrink: `elevatorScaleShrink` → `paidQuantity` (`:534-564`).
- Shared dock rows: `settledLotPriceCents` only docks barley/dry-bean
  moisture (`market-sale-paths.ts:658-671`); other crops get no moisture dock
  from the shared helper.
- Direct channel: `settledLotPriceCents` is called (`market-channels.ts:1100`)
  but the subsequent `sellSpotLot` passes `0` drying fee and `quantity` as
  paid quantity (`:1148-1161`).

## Evidence class

source-verified. Runtime "not re-probed".

## Notes

The shared helper alone cannot close this: the drying/shrink math is
elevator-specific and lives in the spot tool. Parity requires moving it into a
shared lot-level settlement input.
