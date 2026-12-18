# Stage 2 — Delivery pricing

Question: do `fuelBulkDiscountRate` and `fuelDeliveryCostCents` apply only to
delivered volume, and can they reduce the price below the published floor?

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| E — Exposed | Pass | `refuel` with no `machineId` is the next-morning yard-delivery path. |
| R — Reachable | Pass | 10,000,000c opening cash, 2,000 L yard cap, summer clean opening lot. |
| X — Executed | Pass | `scheduleFuelDelivery` posts one cash expense and stamps one scheduled delivery with a unique id. |
| F — Effective | Pass for delivered litres; **partial overall** | Floor and tiers are volume-bound; the shortfall leg can throw (D-02) and the catalog fee leg is advisory (D-09). |
| O — Observable | Pass | Tool result discloses `costCents`, `discountRate`, `discountCents`, `quotedDeliveryCents`, `delivery`; `get_observation` publishes tiers/fee. |
| S — Settled | Pass | One `prepaid_expenses`/`cash` posting at order; one `inventory`/`prepaid_expenses` posting at arrival. |
| P — Repeatable | Pass | Unique `FUEL-`/`FUEL-LOT-` ids; lot existence guard prevents double-credit. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Tiers are 1,000 L→5%, 500 L→2%, first-match/no stacking | `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS:16-19`, `#fuelBulkDiscountRate:27-35` | source-verified |
| Delivered cents = `litres × max(120, quote) + 15`, minus the tier discount | `fuel-pricing.ts#fuelDeliveryCostCents:42-55` | source-verified |
| Floor is `Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)`; sub-floor quote clamped | `fuel-pricing.ts:52`; `tests/fuel-pricing.test.ts:23-29` | source-verified + committed-artifact |
| Yard restock rejects over-yard-capacity with `TANK_CAPACITY` | `tools/registry/machinery-logistics.ts#orderYardFuel:1343-1363` | source-verified |
| One cash expense at order: `prepaid_expenses` debit / `cash` credit | `machinery-logistics.ts#scheduleFuelDelivery:1273-1285` | source-verified |
| Unique lot and delivery ids; one scheduled `fuel_delivery` item | `machinery-logistics.ts:1265-1272`, `:1294-1308` | source-verified |
| Arrival adds litres once under the unique lot id; skips if already present | `engine/machinery-system.ts#deliverDueFuel:1125-1207` (guard `:1149-1155`) | source-verified |
| Arrival is a Morning system pass | `machinery-system.ts#createMachinerySystem:264-268` (and internal `phase !== 'morning'` guard at `:1127`) | source-verified |
| Fractional `litres` throws `RangeError` in the pricing helper | `fuel-pricing.ts:46-48` (`Number.isSafeInteger`) | source-verified |
| Test pins `fuelDeliveryCostCents(1000) === 128_250` | `tests/fuel-pricing.test.ts:16-21` | committed-artifact |
| Prior audit recorded volume-only tiers and floor as live | prior `findings-and-fixes.md` | historical |

## Complete trace

- **Public tool:** `refuel` (`tools/registry/machinery-logistics.ts:796-804`), yard branch when `machineId` is empty (`:857-864`).
- **Handler:** `orderYardFuel` (`:1323-1398`) validates horizon and yard cap, calls `fuelDeliveryCostCents` (`:1364`), then `scheduleFuelDelivery` (`:1376-1381`). Machine shortfall branch calls `fuelDeliveryCostCents` at `:1013`.
- **Mutation:** one scheduled item (`kind: 'fuel_delivery'`, `productId: 'diesel'`, `quantity: litres`, `inventoryLotId: lotId`) and one ledger posting; cash reduced by `costCents` (`:1290-1293`).
- **Night / Morning caller:** `createMachinerySystem.run` → `deliverDueFuel` (`machinery-system.ts:268`, `:1125`), which posts `inventory` debit / `prepaid_expenses` credit and stamps one summer-grade diesel lot (`:1156-1191`) plus a `FUEL_DELIVERED` notice (`:1193-1203`).
- **Observation:** `refuel` result carries `costCents`, `discountRate`, `discountCents`, `delivery`, `quotedDeliveryCents`, `yardCapacityL`; `get_observation.fuel` publishes `bulkTiers` and `deliveryFeeCentsPerL` (`observe.ts:293-301`); `pendingFuelLitres` is visible through the refuel result and observation of scheduled items (`observe.ts:342`).
- **Ledger effect:** at order — `prepaid_expenses` debit, `cash` credit (`machinery-logistics.ts:1278-1284`); at arrival — `inventory` debit, `prepaid_expenses` credit (`machinery-system.ts:1156-1173`). Both balanced through `engine/ledger.ts#postLedgerEntry`.
- **Exact authority symbols:** `fuel-pricing.ts#fuelBulkDiscountRate`, `#fuelDeliveryCostCents`, `machinery-logistics.ts#scheduleFuelDelivery`, `#orderYardFuel`, `machinery-system.ts#deliverDueFuel`.

## Findings touching this stage

- **D-02 (High):** the yard shortfall leg passes a possibly-fractional `shortfall` into `fuelDeliveryCostCents` (`machinery-logistics.ts:995`, `:1013`). The helper requires a safe integer (`fuel-pricing.ts:46-48`) and throws a `RangeError`, which the dispatcher classifies as a harness error. Tank levels are rounded to 2 decimals (`:954`, `:1063-1065`), so `space`, `fill`, `fromYard` and `shortfall` can be fractional after any burn. Exact fix and regression scenarios in `findings-and-fixes.md`.
- **D-09 (Low):** the catalog's `quote_adjustments` are parsed but never consumed; the 15c/20c fees are engine constants.

## Resolved since prior audit

Volume-only tiers, sub-floor clamping, one-time posting with a unique lot id, and
non-destructive `TANK_CAPACITY` refusals on the yard path are all live and were
checked against the current source, not re-reported as open.
