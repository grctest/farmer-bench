# Stage 10: Resale, auction and NAV

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_structure`, `sell_machine`/auction tools, `sell_produce`/direct channels |
| Reachable | PASS | structure must exist and pass in-use/lien gates; caller prices ignored |
| Executed | PASS | sale handler posts once and removes the structure |
| Effective | PASS | price from condition/resale truth; storm damage lowers it |
| Observable and recoverable | PASS | `PRECONDITION_FAILED`/`SALE_REQUIRES_LIEN_RELEASE`/`UNKNOWN_STRUCTURE` with enabling tools |
| Settled and durable | PASS | one cash/structures/other_income posting; seams cleared; NAV counts structures only |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Complete trace

- **Valuation authorities.** `machinery.ts#resaleValueAtCondition` (line 506) is the condition-scaled quote from `assetFullConditionValueCents`; `machinery.ts#auctionRealisedGrossCents` (line 1954) is the seeded auction gross; `auctionSettlement` (line 2106) uses it. `structures.ts#structureSaleGrossCents` (line 176) calls `structureResaleValueAtCondition` → `resaleValueAtCondition`. `quotes.ts` and `machinery-auction.ts` are live callers of `auctionRealisedGrossCents`.
- **Live sale.** `sell_structure` (`structures.ts`, domain `machinery`, M/A/E) derives gross from source truth, ignores caller price keys (`IGNORED_STRUCTURE_PRICE_ARGS`/`IGNORED_STRUCTURE_TRANSPORT_ARGS` echoed in `ignoredArgs`), applies 3% commission plus `AUCTION_TRANSPORT_CENTS` via `auctionSettlement`, posts cash/structures/other_income (or losses) once, removes the `state.structures` row, clears `housingId`/`layUpStructureId`, and calls `clearProtectedStructureSeams(structureId)` — which removes the field cover, `greenhouseClimate`, and `extendedSystems.protectedStructures` row together.
- **Storm/flood worth less.** `applyStructureWeatherDamage`/`applyFloodAssetExposure` write condition and resale through `applyStructureConditionWrite`, which recomputes from the stable full-condition basis; a damaged greenhouse therefore quotes below an intact one.
- **NAV.** `scoring.ts#scoreFarmRun` reduces `state.structures` into the `structures` bucket with condition haircuts (`StructureWithBasis`, lines 426-516, 790-842). The `greenhouseClimate` seam has no NAV bucket — correct, since it is not an asset. Protected structures contribute their condition-priced residual; `scoreFarmRun` counts them once.
- **Double sale.** After a sale the id is gone, so a second `sell_structure` returns `UNKNOWN_STRUCTURE` without posting; `structureInUse` blocks a sale while inventory/herd/machinery/work orders still reference it.

## Entity-specific checks

- `resaleValueAtCondition` and `auctionRealisedGrossCents` are live callers for protected structures. **PASS (source).**
- A storm-damaged structure is worth less; disposal removes it and the seam is cleared through the distinct climate-disable path. **PASS (source).**
- `scoreFarmRun` counts structures, not the seam. **PASS (source).**

## Findings

No stage-specific finding. Back to the [pack index](README.md).
