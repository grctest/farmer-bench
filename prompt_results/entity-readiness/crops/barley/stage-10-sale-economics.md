# Stage 10 - Sale economics by quality grade

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

The feed bid reference is 450¢/bu with a premium for `malting`. `GRADE_DISCOUNTS`, `settledLotPriceCents`
and `buildSettlementTicket` must be applied by **every** outlet, not just `sell_spot`. The buyer must not
use a caller-supplied price, freight/shrink/moisture dockage must be charged by every outlet, and a `feed`
or wetter lot must earn less cash than a `malting` lot. `contractSettlementMode` and
`CONTRACT_FALLBACK_FACTOR = 0.8` must handle a rejected malting lot without minting money, and a
Fusarium/DON rejection must not still be paid at the malting price.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Feed reference 450¢/bu | `catalog/data/crops/barley.json` (`base_price.amount_cents: 450`, `basis: feed_bid_reference`) | source-verified |
| Malting premium in the grade table | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (`malting: 0`, `feed: 0.12`, `sample: 0.15`, `high moisture: 0.12`, `light test weight: 0.08`) | source-verified |
| Shared settlement price | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Outlets call it | `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `markets-specialty.ts`, `market-channels.ts`, `logistics.ts`, `src/farmbench/engine/lease-engine.ts`, `src/farmbench/engine/flower-enterprise.ts`, `src/farmbench/engine/animal-enterprises.ts`, `src/farmbench/tools/livestock/registry-livestock-sales.ts` | source-verified |
| Caller price cannot override | `market-sale-paths.ts#settledLotPriceCents` (lot value is a cost basis capped by the quote; state factor only when `stateDerivedValueFactor`); `src/farmbench/engine/markets.ts#sellSpotLot` (engine quote; caller price above 2x overridden unless state-derived) | source-verified |
| Barley-specific moisture dock | `market-sale-paths.ts` (`barleyMoistureDockCentsPerBu`), `src/farmbench/engine/crop-quality.ts#BARLEY_MOISTURE_DOCK_ROWS` | source-verified |
| Severe-moisture sale gate at every outlet | `src/farmbench/engine/elevator.ts#assertLotSaleable` called from `logistics.ts`, `market-channels.ts`, `markets-specialty.ts`; `sell_spot` enforces the same disposition inline in `markets-tool-sell-spot.ts` | source-verified |
| Contract fallback 0.8 | `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` includes `barley`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR` (0.8); consumed in `crop-completion-harvest.ts` and `crop-zone-commit.ts` | source-verified |
| Malting contract settlement | `src/farmbench/engine/specialty-contracts.ts#maltingContractClaimStatus`, `#maltingBarleySettlementCents`; `src/farmbench/tools/registry/markets-specialty.ts` (`MALTING_SPEC_REQUIRED`, `specsMet` requires harvested grade `malting`) | source-verified |
| DON/Fusarium cannot be paid malting | `market-sale-paths.ts#settledLotPriceCents` (DON >= 50 -> sample); `src/farmbench/engine/crop-quality.ts#cropQualityRefusal` (barley DON -> sample, zero payable); `specialty-contracts.ts#maltingContractClaimStatus` rejects on DON/fusarium | source-verified |
| Elevator ticket | `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `#elevatorSettlementTicketId` (one row per payment; retry refused) | source-verified |

## End-to-end trace

- **Public tool/action:** `sell_spot`, `sign_marketing_contract` + specialty delivery, `settle_elevator`,
  `sell_direct`, `haul_load`/`schedule_delivery`.
- **Schema/registration/availability:** `marketsToolEntries`, `specialtyMarketToolEntries`,
  `marketChannelsToolEntries`, `logisticsToolEntries`.
- **Handler:** spot tool -> `sellSpotLot`; specialty handler -> claim + `maltingBarleySettlementCents`;
  elevator -> `buildSettlementTicket`.
- **Engine mutation:** inventory lot consumed; cash and receivables posted.
- **Scheduler/Night caller:** `src/farmbench/engine/market-system.ts` settles deliveries and processing.
- **Persisted state/invariants:** ledger, inventory, elevator tickets, contract state.
- **Observation/alert:** `get_elevator_matrix`, `get_inventory` quality, named deadlines for signed
  specialty deliveries.
- **Ledger/NAV settlement:** one posting per ticket keyed by `elevatorSettlementTicketId`; malting premium
  posts only on an in-spec claim.

## Discrepancies

- **BAR-01 (High):** because harvest grade can rarely be `malting`, the malting contract's `specsMet`
  (which requires the harvested grade) is rarely reachable, so the premium is effectively locked out even
  though every outlet prices correctly once the grade exists.
- No caller-controlled price was found in the spot, specialty or elevator paths.
