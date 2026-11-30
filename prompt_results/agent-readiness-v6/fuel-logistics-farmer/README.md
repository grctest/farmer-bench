# fuel-logistics farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional — `refuel`, bulk tiers, yard capacity with incoming orders, scheduled delivery, burn/weight uplift and shock pricing are live; work-order burn still prices the on-board-tank regime from a constant basis rather than the purchase quote, `refuel` bypasses rationing, the yard order sets cash outside the ledger authority, and no yard reserve floor is enforceable**. Economic viability is **Not verifiable without a fixed-seed season**.

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

## Persona
A fuel quartermaster buying bulk on tier breaks, refuelling the yard tank before windows, never breaching reserve, and timing delivery against fieldwork. Fuel logistics are the whole edge.

## Scope
Fuel supply, price and burn only. Machine repair, work scheduling, non-fuel input purchasing and marketing are out of scope except where a fuel decision directly changes them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| Orientation | stage-1-orientation.md | Fully functional |
| Bulk tiers and purchase | stage-2-bulk-tiers-and-purchase.md | Partially functional |
| Yard and machine reserves | stage-3-yard-and-machine-reserves.md | Partially functional |
| Delivery | stage-4-delivery.md | Partially functional |
| Burn accounting | stage-5-burn-accounting.md | Partially functional |
| Shock cover | stage-6-shock-cover.md | Partially functional |
| Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with open/resolved status, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `FUEL_BULK_DISCOUNT_TIERS / fuelBulkDiscountRate / fuelDeliveryCostCents` | `src/farmbench/engine/fuel-pricing.ts (:10, :31-43)` |
| `dieselQuoteCentsPerL / machineFuelBurnL / machineWeightFuelUpliftPct / fuelBurnAgainstReserve / lowFuelReserveObservation / refuelTank / YARD_TANK_CAPACITY_L / FUEL_TANK_RESERVE_L` | `src/farmbench/engine/machinery.ts (:1115, :1152-1164)` |
| `refuelToolEntry` | `src/farmbench/tools/registry/machinery-logistics.ts (:519, :888-957)` |
| `machineryToolEntries / inputsToolEntries / placeInputOrder` | `src/farmbench/tools/registry/machinery.ts, inputs.ts, src/farmbench/engine/input-market.ts (:673)` |
| `createMachinerySystem / deliverDueFuel` | `src/farmbench/engine/machinery-system.ts` |
| `postWorkOrderCosts / deliveredFuelPriceCentsPerL` | `src/farmbench/engine/scheduler/index.ts (:1602-1607, :1715-1735)` |
| `supplyShockPriceMultiplier / rationedSupplyQuantity` | `src/farmbench/engine/supply-shocks.ts (:180)` |
| `buildObservation / postLedgerEntry / scoreFarmRun / assertStateInvariants` | `src/farmbench/engine/observe.ts (:2702), ledger.ts (:141), scoring.ts (:968), state/invariants.ts (:115)` |

## Re-run summary
Open findings carried forward (source-verified): **4**. Now-fixed/resolved since `b22a8a34`: **0** (none). Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: High 1, Medium 2, Low 1. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
