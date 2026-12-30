# Stage 6 — Production and sale

**Scope:** the solo farm's crop path to a sellable lot; delivery or direct sale; cash/receivable;
inventory reduction; NAV; all applicable sale gates and rejection recovery.

**Stage status: Functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Check | Source evidence | Class |
|---|---|---|---|
| Exposed | `plant_field` (`fieldWorkToolEntries`, order 11) | `src/farmbench/tools/registry/field-work.ts:251` | source-verified |
| Exposed | `harvest_field` (order 18/19), `spray_field`, `fertilise_field`, `irrigate_field` | `field-work.ts:251` | source-verified |
| Exposed | `manage_storage` (`action: dry_batch`), `store_grain` | `src/farmbench/tools/registry/storage.ts` | source-verified |
| Exposed | `sell_spot` (`phase: 'E'`) | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:123` | source-verified |
| Exposed | `sell_direct` (market-channels), `sell_product` (markets), `settle_elevator` (logistics), `sell_bulk_lot` (manure) | `market-channels.ts:499`; `markets.ts:1372`; `logistics.ts:1486`; `manure.ts:957` | source-verified |
| Exposed | `haul_load` + `schedule_delivery` + `settle_elevator` delivery path | `logistics.ts:1486`; `tools/registry/logistics.ts` | source-verified |
| Reachable | `sell_spot` has no domain prerequisite; `sell_product` is `*` and opens once a product lot exists; `sell_direct` requires the lot | `registry.ts:1092` (LIVESTOCK_ONLY_TOOLS exception) | source-verified |
| Executed | `sell_spot` → `sellSpotLot`; validates lot/product, quantity, lien, grade/shelf life, moisture/drying, buyer standing, delivery enforcement | `markets-tool-sell-spot.ts:123`–`880`; `markets.ts:951`–`1160` | source-verified |
| Executed | `settle_elevator` uses one-posting ticket guard (`elevatorSettlementTicketId` + `ALREADY_SETTLED`), requires elevator lot or hauled grain, applies drying/shrink/grade/mycotoxin | `logistics.ts:1486`–`1700` | source-verified |
| Effective | `sellSpotLot` consumes inventory via `consumeInventoryQuantity`, posts `cash`/`receivables` + `crop_sales` balanced entry, computes drying fee (storage debit) | `markets.ts:1080`–`1140` | source-verified |
| Effective | Lot quality is read from the persisted lot (`effectiveGradeForLot`, `gradedLotSettlementBlock`, `mycotoxin`) at every outlet | `markets.ts:1013`–`1045` | source-verified |
| Effective | Caller price is rejected (not silently accepted) for spot: `CALLER_PRICING_IGNORED`; `sellSpotLot` uses `authoritativePriceCents` | `markets-tool-sell-spot.ts:225`–`240`; `markets.ts:1035`–`1075` | source-verified |
| Effective | Lien/pledge gate: `lienSaleGuard`/`lienSaleStatusForLot` blocks pledged lots with `SALE_REQUIRES_LIEN_RELEASE` | `markets-tool-sell-spot.ts:192`–`215`; `markets.ts:1019` | source-verified |
| Effective | Delivery gate: without haul/elevator location, `sell_spot` either rejects or schedules a haul (`scheduleHaul`) | `markets-tool-sell-spot.ts:330`–`380` | source-verified |
| Observable | Rejection data carries `enablingTool`, `nextTool`, quantity, lot ids; `ALREADY_SETTLED` on retry | `logistics.ts:1580`–`1605`; `markets-tool-sell-spot.ts` | source-verified |
| Settled/durable | `ledger` balanced; `finance.cashCents` recomputed from ledger; inventory reduced; `crop_sales` credited | `markets.ts:1095`–`1145`; `ledger.ts:150` | source-verified |
| NAV | `scoreFarmRun` / `computeNav` reads inventory + cash + receivables; crop sale moves inventory to cash (no NAV double count) | `scoring.ts:1141`, `:1408` | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tool / action | `plant_field` → (work order completes) → `harvest_field` → `manage_storage` dry_batch → `sell_spot` (or `haul_load` → `settle_elevator`, or `sell_direct`) |
| Schema | `sell_spot`: `crop`/`cropId`, `quantity`, `lotId`, `scheduleHaul`, `enforceDelivery`, `signalRef`; `settle_elevator`: `lotId`/`ticketId` |
| Registration / availability | markets / logistics groups; `sell_spot` `phase: 'E'`; `sell_direct`/`settle_elevator` `M/A/E` |
| Dispatcher | schema validation, dry-run wrapper on `markets`/`storage`; `invokeToolCore` validates result code known |
| Handler | `sellSpotToolEntries`, `sellDirectToolEntries`, `settleElevator`, `sell_product` handler |
| Engine mutation | inventory consumption, ledger posting, finance.cashCents, buyer standing/reputation, elevator settlement record |
| Scheduler / Night caller | harvest completion via scheduler (`applyHarvestCompletion`); storage drying via `dry_batch`; elevator settlement via tool (synchronous) |
| Persisted state & invariants | `inventory[]` quantities, `ledger` journal, `elevator.settlements[]`, `marketSalePaths`; invariants assert non-negative quantities and balanced ledger |
| Observation / alert | `alerts` (market/price), `deadlines` (contracts), `inventory`, `get_profit_levers` sell levers, `settlementBasis` (persisted ids) |
| Ledger / NAV | `crop_sales` credit, `cash` debit, storage drying debit; NAV reads ledger + inventory valuation |
| Source symbol | `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` |
| Evidence class | source-verified |

## Notes for the solo persona

- Every crop sale outlet requires delivered product (or `scheduleHaul: true`), so the solo
  farmer must budget haul/booking time and diesel (`haul_load` require a same-day
  `schedule_delivery` booking). This is a real operational step, not a hidden gate: the
  rejection names `haul_load` / `enablingTool`.
- The engine-owned quote means the persona cannot negotiate a higher price by passing an
  argument; `priceCentsPerBu` on `settle_elevator` is echoed as ignored.
- A wet harvest lot must be dried (`manage_storage` `dry_batch`) before an elevator accepts it;
  the moisture/drying gates are state-derived.
- No hulling/storage requirement forces a hire; all these steps are owner-executable.

## Gate summary

- **Exposed:** yes.
- **Reachable:** yes (no crew gate on sale paths).
- **Executed:** yes.
- **Effective:** yes (inventory/cash/NAV and gates; caller-price ignored).
- **Observable & recoverable:** yes (codes with `enablingTool`/`nextTool`).
- **Settled & durable:** yes (one-posting ticket guard; balanced ledger).
- **Repeatable & economical:** yes — the same path repeats each year; second-cycle behaviour is
  unverified at runtime (no probe).

