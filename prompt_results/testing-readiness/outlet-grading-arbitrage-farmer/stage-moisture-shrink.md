# Stage: moisture and shrink parity

Shrink and moisture dockage must apply at every outlet, not just the elevator.
Docs: `lat.md/marketing-channels.md#Elevator and freight`,
`lat.md/marketing-channels.md#Unit-aware crop sale routing`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `sell_spot` (elevator) and `sell_product`/direct channels |
| Reachable | pass | both registered |
| Executed | reject shared; drying/shrink elevator-only | severe-moisture reject via `assertLotSaleable` on direct (`src/farmbench/tools/registry/market-channels.ts:759-780`) and specialty (`markets-specialty.ts:932`); elevator computes drying/shrink (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:460-564`); direct passes `dryingFee=0`, `paidQuantity=quantity` (`src/farmbench/tools/registry/market-channels.ts:1148-1161`) |
| Effective | **fail** | a wet-but-sellable grain lot sold direct pays full quantity and grade price |
| Observable/recoverable | partial | elevator reports `dryingFeeStatus`; direct reports none |
| Settled/durable | pass | both post through `sellSpotLot` |
| Repeatable/economical | pass | the gap is repeatable per lot |

## Per-stage trace

- Shared severe-moisture reject: `assertLotSaleable`
  (`src/farmbench/engine/elevator.ts:456-514`), called by direct
  (`market-channels.ts:759-780`) and specialty (`markets-specialty.ts:932`).
- Elevator drying fee: `elevatorDryingFeeCents` (`markets-tool-sell-spot.ts:520-533`).
- Elevator scale shrink: `elevatorScaleShrink` → `paidQuantity` (`:534-564`).
- Shared dock rows: `settledLotPriceCents` only docks barley/dry-bean
  moisture (`market-sale-paths.ts:658-671`); other crops get no moisture dock
  from the shared helper.
- Direct channel: `settledLotPriceCents` is called (`market-channels.ts:1100`)
  but the subsequent `sellSpotLot` passes `0` drying fee and `quantity` as
  paid quantity (`:1148-1161`).
- Specialty contract settlement prices the full delivered quantity with no
  drying/shrink (`markets-specialty.ts:1272-1378`).

## Evidence class

source-verified. Runtime "not re-probed".

## Notes

The shared helper alone cannot close this: the drying/shrink math is
elevator-specific and lives in the spot tool. Parity requires moving it into a
shared lot-level settlement input. The severe-moisture reject does not need to
move - it is already shared - and the helper must not double-dock barley/dry
bean, which already receive a moisture dock from `settledLotPriceCents`.
