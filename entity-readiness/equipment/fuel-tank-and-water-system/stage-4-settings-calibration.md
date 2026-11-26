# Stage 4 — Settings and calibration

Persona: seed `farmer-bench-audit-ftw-37`, `standard`, opening `standard`, 365 days / 1460 ticks. Runtime not re-probed.

## Evidence matrix

| Claim | Class | Symbol / location | Gate |
|---|---|---|---|
| 120¢/L base is a **fallback constant**, not the live quote | source-verified | `fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L:10`; `machinery.ts#dieselQuoteCentsPerL:843-874` | Effective — FAIL vs intent |
| Live catalog base is 118¢/L | committed-artifact + source-verified | `catalog/data/products/fuel.json:9`; quote reads `catalogProduct.base_price` at `machinery.ts:844-850` | Effective |
| 15¢/L delivery fee is a live constant | source-verified | `fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L:12`; `machinery-logistics.ts:552,624,636` | Effective |
| 2%@500 / 5%@1000 tiers live and order-size derived | source-verified | `fuel-pricing.ts#fuelBulkDiscountRate:15-23`, tiers `:4-7` | Effective |
| +20¢/L elevator premium live for `source:'pump'` | source-verified | `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L:816`; `machinery-logistics.ts:263` | Effective |
| Next-morning scheduling via `nextMorning` | source-verified | `machinery-logistics.ts#nextMorning:496-503`, `#scheduleFuelDelivery:548-551` | Effective |
| Caller cannot self-assign a bulk discount | source-verified | discount computed only from `litres` (`fuel-pricing.ts:15-23`); no `discountRate` arg in refuel schema | Effective — PASS |
| Caller **can** self-assign water repair/test/thaw price | source-verified | `registry-livestock.ts#waterLivestock:1034,1114,1149-1151,1204` | Effective — FAIL |
| Caller can set `heated:true` on free water fill | source-verified | `registry-livestock.ts:1278-1282` | Effective — FAIL |

## Full trace

- **Public tool/action + exact schema.** `refuel` keys: `litres`, `source`, `grade`, `machineId` (fallback JSON). `manage_water` keys: `herdId`, `mode`, `quantityL`, `heated`, `hours`, `costCents`, `feeCents`, `tMinC` (COMMON keys at `input-schema-fallbacks.ts:422-530`). `manage_water_ops` keys: `herdId`, `fieldId`, `mode`, `verb`.
- **Registration / availability predicate.** As stage 2; no extra predicate. Dispatcher calls `validateToolArgs` (`runner/tool-validation.ts:39`) against the closed generated schema, then `normalizeToolArgKeys` (`tools/registry-types.ts:276`) before `tool.invoke` (`runner/dispatcher.ts:1385-1389`).
- **Handler.** `refuelToolEntry.invoke` quote chain `machinery-logistics.ts:217-225`; `orderYardFuel:613-666`; `scheduleFuelDelivery:531-610`. Water settings handler `waterLivestock` (`registry-livestock.ts:1005-1304`), heater `water-operations.ts#installTroughHeater:217-249`.
- **Engine mutation.** `dieselQuoteCentsPerL` applies supply-shock multiplier + macro coupling (`machinery.ts:851-873`); `fuelDeliveryCostCents` applies delivery fee and tier (`fuel-pricing.ts:30-42`). Water heater stamps `extendedSystems.waterOps.heatedTroughs`.
- **Scheduler / Night caller.** Delivery is a `scheduled` item consumed by `deliverDueFuel` (`machinery-system.ts:536-609`); no scheduler binding for trough heater.
- **Persisted state + invariants.** `scheduled` item carries `amountCents`, `quantity`, `inventoryLotId`, `dueDay`, `dueYearIndex` (`machinery-logistics.ts:584-598`); `uniqueNoticeId` dedups ids (`core/ids.ts`). `assertStateInvariants` (`invariants.ts:89`) checks non-negative money/id uniqueness but no fuel-price/tier invariant.
- **Observation / alert.** No diesel quote tool (`tools/registry/quotes.ts` exposes spot/cull/auction, not fuel); price is published only in `refuel` result data `quotedDeliveryCents`/`discountRate` (`:448,657-658`).
- **Ledger / NAV settlement.** Prepaid expense at order, inventory debit at receipt (balanced, `ledger.ts#postLedgerEntry:132`). Water `repair` posts caller-chosen `costCents` to `repairs`/`cash` (`registry-livestock.ts:1212-1223`); `fill` posts nothing.
- **Evidence class.** `source-verified` except catalog price `committed-artifact`.

## Stage verdict

**Partially functional.** Bulk tiers, delivery fee, elevator premium and next-morning scheduling are live and caller cannot self-assign a discount. The 120¢/L base and the water-side settings are not trustworthy: the live quote is 118¢/L catalog-derived (`FTW-05`) and water cost/temperature/heater flags are caller-controlled (`FTW-02`).
