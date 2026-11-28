# Stage 5 — Operation, capacity and refuelling — Utility tractor (75 hp)

Gate classification: **Fully functional** (F-EQ-01 documented here).

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 7 L/h, 70 L tank, 30 kph catalog ratings | `catalog/data/equipment.json` |
| source-verified: refuel quotes via `dieselQuoteCentsPerL` at `machinery.ts:1152` | `tools/registry/machinery-logistics.ts:519`; `engine/observe.ts:214` |
| source-verified: no such export in `fuel-pricing.ts` | `engine/fuel-pricing.ts:4,10,12,15,31` |
| source-verified: bulk 2%/5% and delivery fee helpers | `engine/fuel-pricing.ts#fuelBulkDiscountRate:15`, `#fuelDeliveryCostCents:31` |
| source-verified: mid-job fuel-outage gate with `refuel` path | `engine/machinery.ts#machineFuelBurnL:1280`; alerts |

## Full implementation trace

**Public tool/action.** `refuel` (`tools/registry/machinery-logistics.ts#refuelToolEntry`) with `source: yard|pump` and `grade: summer|winter`; yard restock orders next-morning delivery.

**Registration/availability.** Refuel is phase-gated; validates source, grade, litres and machine ID before mutation.

**Handler → engine mutation.** One shared quote is computed by `dieselQuoteCentsPerL` (catalog base, 120¢ fallback, supply-shock multiplier and macro coupling); bulk discounts and delivery fee come from `fuel-pricing.ts` helpers. Litres drawn respect the 5 L reserve and the 70 L tank; winter-grade can swap the load. No caller price reaches the ledger. F-EQ-01: the symbol lives in `machinery.ts:1152`, not the cited `fuel-pricing.ts`.

**Scheduler/Night.** A tank at reserve blocks work with an actionable `refuel` path; Night publishes low-reserve notices.

**Persisted state/invariants.** Integer litres and cents; tank bounded by catalog capacity.

**Observation/alert.** Status and alerts publish tank, reserve and quote basis.

**Ledger/NAV/settlement.** Fuel cash posts once at the quoted rate.

## Conclusion

Operation, buffers and refuelling are caller-proof and integer. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
