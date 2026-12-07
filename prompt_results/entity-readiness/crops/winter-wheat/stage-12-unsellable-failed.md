# Stage 12 - Unsellable and failed output

## Stage question

When a winter-wheat lot fails the 16% severe gate, draws sample grade on sprout/mycotoxin suspicion, loses a contract on quality, or is rejected at the elevator, is there a defined, non-minting fallback (spot grade haircut, 0.8 contract fallback, drying/reconditioning, feed/manure diversion, or a hard stop) and do `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR = 0.8`, `mycotoxinRiskIndex`, `grainGradeAfterStorageDays`, residue/traceability holds and `assertStateInvariants` prevent a rejected lot from becoming cash or being sold twice - and is an un-vernalized or failed crop handled without a phantom grain/straw lot across the year boundary?

## Gate verdicts

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | Sale tools return refusals with codes and disposal; `manage_storage` dries; `get_inventory`/`get_food_safety_status` disclose holds. |
| Reachable | Pass | A wet or sample lot can be produced by a wet harvest, late harvest or wet storage on the whole-field path. On the zone path the wet/severe gate cannot trigger because moisture is null. |
| Executed | Pass | `settledLotPriceCents` returns a refusal and the sale tools return zero payable. |
| Effective | Pass on the shared path; partial for wheat | The shared refusal/cap works; wheat-specific DON/traceability evidence is thin. |
| Observable & recoverable | Pass | Refusal codes (`CROP_QUALITY_REFUSED`, `ELEVATOR_REJECTED`, `RESIDUE_HOLD_ACTIVE`, `TRACEABILITY_INCOMPLETE`, `SALE_REQUIRES_LIEN_RELEASE`), enabling tools and the disposal cost. |
| Settled & durable | Pass | Disposal posts the 2,500c cost once per lot; a refused sale posts nothing. |
| Repeatable & economical | N/A | Stage 13. |

## Evidence matrix

| Claim | Exact source | Class | Verdict |
|---|---|---|---|
| Severe moisture rejection at the elevator | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:487-515` (`ELEVATOR_REJECTED`, enabling `manage_storage` -> `dry_batch`) | source-verified | Confirmed |
| Severe moisture caps the grade at sample in settlement | `src/farmbench/engine/market-sale-paths.ts:494-520` | source-verified | Confirmed |
| Sprout-damaged lot grades down | `src/farmbench/engine/harvest.ts:611-636`; `src/farmbench/engine/crop-completion-harvest.ts:1220-1235` | source-verified | Whole-field only |
| Sample grade from mycotoxin suspicion | `src/farmbench/engine/crop-quality.ts:2637-2674` (`settlementGradeCapForLot`), `src/farmbench/engine/drying.ts:918-960` (`mycotoxinRiskIndex`) | source-verified | Confirmed |
| Contract settlement mode and 0.8 fallback | `src/farmbench/engine/timing-curves.ts:1081-1140` (`contractSaleMode`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`), consumed at `src/farmbench/engine/crop-completion-harvest.ts:730-750` | source-verified | Whole-field only |
| Stored grade declines over time | `src/farmbench/engine/crop-quality.ts:2782` (`grainGradeAfterStorageDays`) at `src/farmbench/engine/market-system.ts:232` | source-verified | Confirmed |
| Residue and traceability holds block sale | `src/farmbench/engine/food-safety.ts:816-856` (`lotConsumptionBlock`), applied in `markets-tool-sell-spot.ts:405-430` with `requireTraceability: residueTestRequired(lot.productId)` | source-verified | Confirmed |
| Lien release blocks a pledged sale | `src/farmbench/engine/lender.ts#lienSaleGuard` in `markets-tool-sell-spot.ts:229-250` | source-verified | Confirmed |
| Refused lots pay zero and carry a disposal cost | `src/farmbench/engine/food-safety.ts:590` (`LOT_DISPOSAL_COST_CENTS = 2_500`), `635-652` (`refusedLotDisposal`), `660-700` (`disposeRefusedLot`) | source-verified | Confirmed |
| A double sale is prevented by lot identity and quantity | `assertStateInvariants` -> unique ids and non-negative quantities (`src/farmbench/engine/state/invariants.ts:117-180`, `assertUniqueIds`, `assertNonNegative`) | source-verified | Confirmed |
| A failed stand cannot be harvested on the whole-field path | `src/farmbench/tools/registry-work-order-harvest.ts:270-280` (`CROP_FAILED`) | source-verified | Confirmed |
| A failed/un-vernalized zone stand is blocked | `src/farmbench/engine/zone-fanout.ts:325-332` (`ZONE_FAILED`) | source-verified | Blocked, but an un-vernalized zone is not "failed" - it can still be harvested by GDD (WW-C01) |
| A failed crop mints no phantom lot across the year | Stand reaches `failed` and stops accruing (`src/farmbench/engine/phenology.ts:645-647`); no harvest lot is minted without a completed harvest order | source-verified | Confirmed for whole-field; zone path relies on the same completed-order gate |
| Straw lot is only minted on a completed whole-field harvest | `crop-completion-harvest.ts:1516-1557` | source-verified | Confirmed |

## End-to-end trace

1. Public tool: `sell_spot`, `sell_direct`, `settle_elevator`, `manage_storage`, `get_inventory`, `get_food_safety_status`.
2. Schema/registration/availability: markets/storage/food-safety domains.
3. Handler: sale tools call `settledLotPriceCents`; storage calls `dryBatch`; food safety reads `lotConsumptionBlock`.
4. Engine mutation: on refusal no inventory or cash change; on disposal `disposeRefusedLot` removes the lot and posts the cost; drying rewrites moisture/grade/value and debits cash.
5. Scheduler/Night: grade aging, mycotoxin index refresh, wet clocks.
6. Observation: refusal data with `payableCents: 0`, `settlementCents: 0`, `disposal`.
7. Ledger/NAV: no revenue on refusal; disposal debit; dried lot revalued.
8. Invariants: balanced ledger, unique ids, non-negative quantities.

## Source-verified specifics

- A refused sale returns before any cash posting; the caller receives the refusal code and an enabling tool.
- Elevator rejection is recoverable: dry the lot below the 13.5% drying gate and retry, or sell elsewhere at a sample-grade haircut.
- The contract fallback is a price factor (0.8), not a hard gate: an unsigned wheat contract still harvests and sells.
- `disposeRefusedLot` is keyed by lot id so the 2,500c disposal cost posts once.

## Gaps

- On the zoned path the lot has no moisture, so the 16% severe gate and wet-lot refusal cannot be reached; unsellable output is effectively unrepresentable there (WW-C02).
- Wheat carries no persisted DON/Fusarium rejection unlike barley (`crop-completion-harvest.ts:985-992`), so a Fusarium-damaged wheat lot can only be downgraded, never refused on toxin grounds (WW-M01).
- No feed/manure diversion path is implemented for rejected wheat grain; the hard stop is a zero-cash refusal plus paid disposal.
