# Stage 10 — Sale economics by quality grade (`sorghum`)

Gate result: **Partially functional**. All outlets price from engine state and apply grade haircuts, but the severe-moisture gate is enforced only by `sell_spot`, and sorghum has no co-op/IP specialty programme or live economics band.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Class | Gates |
|---|---|---|---|
| 450¢/bu catalog spot is the live market base (scenario derives market from crop catalog) | `sorghum.json:64-68`; `scenario.ts:377-385,496`; `markets.ts#createMarketState:282-321`; corn 460 distinct | source-verified | Effective |
| `settledLotPriceCents` caps payable at graded market quote; caller price ignored; reputation/delivery terms applied | `src/farmbench/engine/market-sale-paths.ts:108-182`; call sites `markets.ts:623`, `markets-specialty.ts:1041`, `markets-tool-sell-spot.ts:397`, `market-channels.ts:665`, `logistics.ts:1201` | source-verified | Effective, Settled |
| `GRADE_DISCOUNTS` covers emitted grades; `qualityAdjustedPriceCents` | `market-sale-paths.ts:22-69` | source-verified | Effective |
| `sell_spot` rejects >18% severe moisture with `ELEVATOR_REJECTED` + `manage_storage dry_batch` | `markets-tool-sell-spot.ts:298-324` | source-verified | Effective, Observable |
| `settle_elevator` applies drying/shrink/mixing/grade/mycotoxin but does **not** reject >severe moisture | `registry/logistics.ts:1081-1126,1163-1230` | source-verified | Effective |
| `sell_spot` `scheduleHaul:true` and logistics `haul_load`/`schedule_delivery` are the live haul paths; `scheduleHaulBooking` is advisory-only | `markets-tool-sell-spot.ts`, `logistics.ts:620,856`; `lat.md/marketing-channels#Elevator and freight` | source-verified | Executed |
| Mycotoxin suspect → `sample` grade at sale | `markets-tool-sell-spot.ts:381-393`, `logistics.ts:1163-1196` | source-verified | Effective |
| No sorghum specialty programme; `SPECIALTY_PROGRAMME_TERMS` has ip_corn/soybean/malting_barley/high_oleic/ethanol only | `src/farmbench/engine/specialty-contracts.ts:584-690` | source-verified | Reachable |
| `specialtyCropEconomicsBand` has a sorghum spread row but **zero callers** | `src/farmbench/engine/crop-quality.ts:671,675` | source-verified | Effective |

## Full trace

1. **Public tool/action + schema.** `sell_spot` (`lotId`, `quantity`, `scheduleHaul`, `destinationId`, `priceCentsPerUnit` caller field ignored), `settle_elevator` (`lotId` or `quantityBu`/`priceCentsPerBu`, `inspect`), `sell_product` (crop → `redirect: ['sell_spot','settle_elevator']`), specialty/direct tools (`marketChannelsToolEntries`, `specialtyMarketToolEntries`), `haul_load`, `schedule_delivery`.
2. **Registration/availability.** Each sale tool once registered; `sell_product` is livestock-only with a crop redirect; market domain gating in `availableToolsForState`.
3. **Handler.** `sellSpotLot` (`markets.ts:654-...`) and the tool at `markets-tool-sell-spot.ts:380-434` derive `price` from `marketPrice`, apply `mycotoxinSuspect` downgrade, `settledLotPriceCents`, destination standing and delivery penalties. Specialty handler at `markets-specialty.ts:1020-1076` ignores `callerPrice` and records it in `ignoredArgs`.
4. **Engine mutation.** Inventory lot quantity decremented; cash or receivables credited; `postLedgerEntry` (`ledger.ts:132`) posts the sale/COGS; buyer standing and default markers updated (`buyer-standing.ts`, `marketing-contracts.ts#settleDueCollections`).
5. **Scheduler/Night caller.** `settleDueForwardContracts`, `applyDeliveryWindowMisses`, `settleDueCollections` run in `market-system.ts:253-261` / finance night; no caller-supplied price enters.
6. **Persisted state + invariants.** `InventoryLot.quantity`, `grade`, `moisturePct`, `valueCents`; `state.finance.cashCents`, receivables, ledger; `assertStateInvariants` (`invariants.ts:89`), `assertNoCatalogReferences`.
7. **Observation/alert.** `get_market_report`, `get_lot`, `get_upcoming_obligations`, `get_reputation`; rejection codes `ELEVATOR_REJECTED` with enabling drying tool; `ignoredArgs` disclosures.
8. **Ledger/NAV settlement.** `postLedgerEntry`, `scoreFarmRun` (`scoring.ts:813-874`) includes inventory and receivables; cash posted once.
9. **Exact symbols.** `market-sale-paths.ts#settledLotPriceCents`, `#qualityAdjustedPriceCents`, `#GRADE_DISCOUNTS`, `markets.ts#sellSpotLot`, `#marketPrice`, `elevator.ts#buildSettlementTicket`, `#elevatorMoistureDisposition`, `registry/markets-tool-sell-spot.ts`, `registry/markets-specialty.ts`, `registry/market-channels.ts`, `registry/logistics.ts` — source-verified.

## Gate assessment

- **Exposed/Reachable/Executed/Settled:** pass — real cash posting, no caller mint.
- **Effective:** partial — grade haircuts and 450 base live, but the severe-moisture gate is not uniform, and no sorghum premium channel exists.
- **Observable/recoverable:** pass for `sell_spot` rejection; wet lots can still be routed to a paying outlet.
- **Repeatable/economical:** not verifiable — no fixed-seed sale result.

Stage verdict: **Partially functional** — pricing integrity is strong; outlet parity and channel coverage are incomplete. Findings F-03, F-10, F-11.
