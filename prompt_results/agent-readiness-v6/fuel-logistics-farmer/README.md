# fuel-logistics farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional — `refuel`, bulk tiers, yard capacity with incoming orders, scheduled delivery, burn/weight uplift and shock pricing are live; work-order burn uses a different price formula than purchase, rationing does not apply to `refuel`, and the yard order sets cash outside the ledger authority**. Economic viability is **Not verifiable without a fixed-seed season**.

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Persona
An agent buying bulk on tier breaks, refueling the yard tank before windows, never breaching reserve, and timing delivery against fieldwork. It does not tune machines, schedule work, or trade.

## Scope
Fuel supply, price and burn only. Machine repair, work scheduling, input purchasing beyond fuel and marketing are out of scope except where a fuel decision changes them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| 1 Orientation | stage-1-orientation.md | Fully functional |
| 2 Bulk tiers and purchase | stage-2-bulk-tiers-and-purchase.md | Partially functional |
| 3 Yard and machine reserves | stage-3-yard-and-machine-reserves.md | Partially functional |
| 4 Delivery | stage-4-delivery.md | Partially functional |
| 5 Burn accounting | stage-5-burn-accounting.md | Partially functional |
| 6 Shock cover | stage-6-shock-cover.md | Partially functional |
| 7 Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- `findings-and-fixes.md` — ranked findings, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage, and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `FUEL_BULK_DISCOUNT_TIERS / fuelBulkDiscountRate / fuelDeliveryCostCents` | `src/farmbench/engine/fuel-pricing.ts (:4, :15, :31)` |
| `dieselQuoteCentsPerL / machineFuelBurnL / machineWeightFuelUpliftPct / fuelBurnAgainstReserve / lowFuelReserveObservation / refuelTank / YARD_TANK_CAPACITY_L / FUEL_TANK_RESERVE_L` | `src/farmbench/engine/machinery.ts (:1152, :1048, :495, :1221, :1115, :1121)` |
| `refuelToolEntry` | `src/farmbench/tools/registry/machinery-logistics.ts` |
| `machineryToolEntries / inputsToolEntries` | `src/farmbench/tools/registry/machinery.ts / inputs.ts` |
| `placeInputOrder` | `src/farmbench/engine/input-market.ts` |
| `createMachinerySystem / deliverDueFuel` | `src/farmbench/engine/machinery-system.ts` |
| `postWorkOrderCosts` | `src/farmbench/engine/scheduler/index.ts:1691` |
| `supplyShockPriceMultiplier / rationedSupplyQuantity` | `src/farmbench/engine/supply-shocks.ts` |

## Re-run summary
Findings carried forward (all re-verified source-verified): 4. Now-fixed/resolved: see `findings-and-fixes.md`. Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).
