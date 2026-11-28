# Stage 5 — Operation, capacity and refuelling — Self-propelled sprayer

Gate classification: **Fully functional** (F-EQ-01 documented).

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 12 L/h, 400 L tank | `catalog/data/equipment.json` |
| source-verified: quote from `machinery.ts#dieselQuoteCentsPerL:1152` | `tools/registry/machinery-logistics.ts:519`; `engine/observe.ts:214` |
| source-verified: no such symbol in `fuel-pricing.ts` | `engine/fuel-pricing.ts:4,10,12,15,31` |
| source-verified: chemical plus fuel gates a pass | `engine/crop-operations.ts:577`; `engine/machinery.ts#machineFuelBurnL:1280` |

## Trace

`refuel` validates source/grade/litres/machine; one quote from `dieselQuoteCentsPerL` (catalog base, 120¢ fallback, supply shocks, macro coupling) plus bulk discounts and 15¢/L delivery. The 5 L reserve and 400 L tank bound draws. A mid-pass fuel or chemical outage blocks work with an actionable `refuel`/reorder path; litres, cents and chemical are integers and no caller price is accepted (F-EQ-01 is citation drift only). Evidence class: **source-verified**; no dispatcher probe.
