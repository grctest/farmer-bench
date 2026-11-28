# Stage 5 — Operation, capacity and refuelling — Row-crop tractor (150 hp)

Gate classification: **Fully functional** (F-EQ-01 documented).

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 14 L/h, 250 L tank, 30 kph | `catalog/data/equipment.json` |
| source-verified: quote from `machinery.ts#dieselQuoteCentsPerL:1152` | `tools/registry/machinery-logistics.ts:519`; `engine/observe.ts:214` |
| source-verified: no such symbol in `fuel-pricing.ts` | `engine/fuel-pricing.ts:4,10,12,15,31` |
| source-verified: bulk 2%/5% and delivery fee | `engine/fuel-pricing.ts#fuelBulkDiscountRate:15`, `#fuelDeliveryCostCents:31` |

## Trace

`refuel` validates source (`yard|pump`), grade (`summer|winter`), litres and machine ID. One quote is derived by `dieselQuoteCentsPerL` (catalog base, 120¢ fallback, supply shocks, macro coupling), with bulk discounts and 15¢/L delivery from `fuel-pricing.ts`; the 5 L reserve and 250 L tank bound the draw. No caller price reaches the ledger (F-EQ-01 is citation drift only). A mid-job fuel outage blocks work with an actionable `refuel` path; litres and cents are integers. Evidence class: **source-verified**; no dispatcher probe.
