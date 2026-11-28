# Stage 5 — Operation, capacity and refuelling — Combine (used class 7)

Gate classification: **Fully functional** (F-EQ-01 documented).

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 32 L/h, 500 L tank, 350 bu grain tank | `catalog/data/equipment.json` |
| source-verified: quote from `machinery.ts#dieselQuoteCentsPerL:1152` | `tools/registry/machinery-logistics.ts:519`; `engine/observe.ts:214` |
| source-verified: no such symbol in `fuel-pricing.ts` | `engine/fuel-pricing.ts:4,10,12,15,31` |
| source-verified: grain-tank-full / fuel-outage gate with `unload_grain`/`refuel` | `engine/storage-logistics.ts#storageCapacityAvailable:481`; `engine/machinery.ts#machineFuelBurnL:1280` |

## Trace

`refuel` validates source/grade/litres/machine; one quote from `dieselQuoteCentsPerL` (catalog base, 120¢ fallback, supply shocks, macro coupling) plus bulk discounts and 15¢/L delivery. The 5 L reserve and 500 L tank bound draws. A full 350 bu grain tank or fuel outage gates the pass with an actionable `unload_grain`/`refuel` path; bushels and cents are integers and no caller price is accepted (F-EQ-01 is citation drift only). Evidence class: **source-verified**; no dispatcher probe.
