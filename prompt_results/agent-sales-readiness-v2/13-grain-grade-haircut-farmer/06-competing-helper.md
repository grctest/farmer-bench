# 06 — Competing grade helper

## Question

Prove whether the second grade helper is dead code and record its live-caller chain or absence.

## Source trace and live-caller chain

| Symbol | Definition | Live caller chain | Sets cash? |
|---|---|---|---|
| `qualityAdjustedPriceCents` | [market-sale-paths.ts:438](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts:438) | `settledLotPriceCents` → `spotQuoteForLot` → `sellSpotLot` / `sell_spot` / `settle_elevator`; also `marketing-contracts.ts:1415` → `sellSpotLot(..., 'receivables')`; `registry/markets.ts:223` → finished flower goods | **Yes** |
| `gradeDiscountFromPriceCents` | [market-sale-paths.ts:425](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts:425) | `settle_elevator` [logistics.ts:2027](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:2027) → `buildSettlementTicket` | **No — ticket line only** |
| `gradeDiscountCents` alias | [market-sale-paths.ts:434](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts:434), [elevator.ts:300](/workspace/farmer-bench/src/farmbench/engine/elevator.ts:300) | Public barrel re-exports only | No |
| `gradeDiscountTableCents` | [elevator.ts:290](/workspace/farmer-bench/src/farmbench/engine/elevator.ts:290) | `drying.ts:840` `gradeValueRetention` → aeration repricing at [drying.ts:2525](/workspace/farmer-bench/src/farmbench/engine/drying.ts:2525) | Only via aeration value, not the sale price |
| `ticketGradeDiscountCents` | [elevator.ts:1141](/workspace/farmer-bench/src/farmbench/engine/elevator.ts:1141) | **None** (zero callers) | No |
| Hard-coded zone dock | [crop-zones.ts:1442-1470](/workspace/farmer-bench/src/farmbench/engine/crop-zones.ts:1442) | Zone harvest lot book value | Only if book value caps settlement |

## Runtime proof (`--seed 1`)

- Probe `ticket`: the `grade_discount` line is computed by `gradeDiscountFromPriceCents`; it is exactly offset by inflating `gross` so the ticket net always equals `settledLotPriceCents`'s payable. For a US No. 2 lot, `gross=460200`, `grade_discount=-9200`, `net=451000`, while the cash price is 451c from `qualityAdjustedPriceCents`.
- Probe `helpers`: both helpers read the same canonical table (identity true), but disagree in 24/63 comparisons because of rounding order.
- `rg` over `src/` shows `gradeDiscountFromPriceCents` has exactly one production caller (`logistics.ts:2027`); `qualityAdjustedPriceCents` has the settlement callers above.

## Conclusion

- The second helper is **not dead code** — `gradeDiscountFromPriceCents` has one live caller — but it is **display-only**. It does not set the cash price and must not be treated as the settlement authority.
- `ticketGradeDiscountCents` is genuinely dead (no callers).
- `gradeDiscountCents` aliases have no live callers beyond public API exports.
- The documentation at [[marketing-channels#Marketing channels#Elevator and freight]] describes `gradeDiscountFromPriceCents` as “the live grade discount”; that is misleading. The live payment calculation is `qualityAdjustedPriceCents` inside `settledLotPriceCents`.

## Fix

- Keep one settlement authority (`qualityAdjustedPriceCents` via `settledLotPriceCents`) and derive the ticket line from it. Remove `ticketGradeDiscountCents` or wire it into the ticket builder; update the [[marketing-channels]] wording.
- Remove the hard-coded `crop-zones.ts` dock so zone book value uses the same table.

## Status

- Evidence class: `source-verified` + `runtime-probed`.
- Outcome: **second helper is live but ticketing-only; one helper is dead; a third table diverges in the zone path.**

