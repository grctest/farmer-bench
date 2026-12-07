# Stage 6 — Sale

Tools: `sell_spot` (`E`), `sell_direct`, elevator settlement (grain-only). Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | `sellSpotToolEntries` registered; direct channel tool present | source-verified | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `src/farmbench/engine/markets.ts#sellSpotLot:851` |
| Reachable | Evening phase; lot must exist, be unpledged, unit-precise; weight-unit lots route to spot/direct, not elevator | source-verified | `lat.md/marketing-channels.md#Unit-aware crop sale routing`; `src/farmbench/engine/application-constraints.ts#isRootWeightLot` |
| Executed | `sellSpotLot` validates against the engine quote and posts cash/inventory | source-verified | `src/farmbench/engine/markets.ts#sellSpotLot`; `market-sale-paths.ts#settledLotPriceCents:474` |
| Effective | Grade/storage-adjusted price; caller price above twice the quote is overridden unless state-derived | source-verified | `lat.md/crops.md#Engine-authoritative settlement`; `market-sale-paths.ts#gradeDiscountFromPriceCents:385` |
| Observable/recoverable | Specific refusal codes (`NON_BUSHEL_LOT`, `UNPRICED_CROP`, `CROP_QUALITY_REFUSED`) plus redirect suggestion | source-verified | `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`; `market-sale-paths.ts#saleRefusalFor` |
| Settled/durable | One cash/crop-sales posting; lien guard; receipt replay keys | source-verified | `src/farmbench/engine/lender.ts#lienSaleGuard`; `lat.md/marketing-channels.md` |
| Repeatable/economical | Sale can repeat per lot; persona profit unproven | not re-probed | — |

## Trace

- **Tool/schema:** `sell_spot` takes lotId/product, quantity, optional price and advice ref.
- **Registration/availability:** phase `E` (evening); weight-unit lots accepted by spot/direct.
- **Handler:** `sellSpotToolEntries` → `sellSpotLot`.
- **Engine mutation:** inventory quantity reduced, cash increased, market stats.
- **Scheduler/Night caller:** none for an immediate spot sale; delivery windows settle at Night.
- **Persisted state/invariants:** inventory, ledger, market closings.
- **Observation/alert:** redirect and refusal codes; `potatoGradeAdvisory` is disclosure only.
- **Ledger/NAV:** cash/crop-sales entry once; inventory out of NAV.
- **Source symbol:** `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.

## Verdict

Technically functional on read evidence for weight-unit lots: elevator is correctly excluded and spot/direct accept roots. No sale-specific defect established. Runtime not re-probed.
