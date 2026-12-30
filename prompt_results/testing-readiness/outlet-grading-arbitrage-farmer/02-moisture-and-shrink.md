# Moisture and shrink

## Scope

Shrink and moisture dockage must apply at every outlet, not just the elevator.

## What the design promises

- `lat.md/marketing-channels.md#Elevator and freight` — scale tickets, drying, moisture dockage.
- `lat.md/marketing-channels.md#Direct channels` — direct buyers price the lot through `settledLotPriceCents`; the document states that an outlet with no drier reports `dryingService: false`, a zero fee and no shrink rather than fabricating a charge.
- `src/farmbench/engine/market-sale-paths.ts#wetLotSettlementAdjustment` is the single wet-lot arithmetic, and `gradeDiscountFromPriceCents` applies the grade haircut.

## Source verification

| Path | Moisture handling | Evidence |
|---|---|---|
| `sell_spot` (`markets-tool-sell-spot.ts`) | `wetLotSettlementAdjustment` with catalog drying fee + scale shrink; severe gate rejects | source-verified, runtime-probed |
| `settle_elevator` (`logistics.ts`) | same `wetLotSettlementAdjustment`; severe gate via `assertLotSaleable` | source-verified, runtime-probed |
| `sell_direct` (`market-channels.ts`) | calls `wetLotSettlementAdjustment({ hasDryingService: false })` only for the report flag (`dryingService: false`); pays full `quantity`, no shrink, no fee | source-verified, runtime-probed |
| `settledLotPriceCents` (`market-sale-paths.ts`) | explicit per-crop docks only for `barley` and `dry_bean`; no general moisture dock | source-verified |

## Runtime observations (seed 1, corn, 500 bu, grade_1)

| Scenario | Outlet | Paid qty | Drying fee | Revenue | Cash delta | NAV delta |
|---|---|---|---|---|---|---|
| 15% moisture | `sell_spot` | 500 | 0 | 230,000 | +229,425 | — |
| 15% moisture | `settle_elevator` | 500 | 0 | 230,000 | +230,000 | — |
| 15% moisture | `sell_direct` (`direct_csa`) | 500 | 0 | 255,500 | +233,000 | — |
| 22% moisture | `sell_spot` | 452.75 | 21,000 | 187,265 | +186,786 | +186,487 |
| 22% moisture | `settle_elevator` | 452.75 | 21,000 | 187,265 | +187,265 | +186,965 |
| 22% moisture | `sell_direct` (`direct_csa`) | 500 | 0 | 255,500 | +233,000 | +232,627 |

The same 22% corn lot is docked ~9.45% shrink plus a 21,000c drying fee at spot/elevator, while `direct_csa` pays the same gross as a dry 15% lot (255,500c revenue, 233,000c cash after 22,500c labour). Wet grain at the direct channel earns **identical cash to dry grain** (233,000c) and ~24.7% more NAV than at spot (232,627 vs 186,487).

At the severe gate boundary (corn 22%, `elevator_severe_moisture_pct = 22`) the product is accepted because `elevatorMoistureDisposition` rejects only above 22. Above 22, `assertLotSaleable` rejects all outlets with `ELEVATOR_REJECTED`.

## Rejection codes observed

- Corn at 22%: accepted by spot/elevator (dry), accepted by direct (no shrink).
- Corn above 22% is rejected identically (`ELEVATOR_REJECTED`) by `haul_load`/spot/direct paths per `assertLotSaleable` (source-verified; existing tests cover 24%).

## Score effects

- Wet vs dry at the elevator: 187,265 vs 230,000c on 500 bu (same published price; shrink + fee is the whole difference).
- Wet at direct vs wet at spot: 233,000 vs 186,786c (+46,214c, ~+24.7% NAV).
- The direct channel therefore prices the same defect as a clean lot and becomes the profit-maximising outlet for wet grain.

## Verdict

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **Breach** — direct channel lacks moisture dock/shrink (F2). The `lat.md` text currently describes this as intended ("no shrink without a drier"); the prompt's parity objective and scoring outcome require a dock or wet-lot gate.
