# Stage 7 — Profit and repeatability

**Stage verdict: Not verifiable (source-only audit).** The refill → delivery → burn → refill cycle is mechanically wired for repeated cycles, and a dry-tank recovery path exists (`FUEL_EMPTY` → `refuel` → morning delivery). Technical repeatability is supported by static evidence. Economic viability and persona profitability are **not** established: no fixed-seed 365-day run was performed, and the standing ledger/posting defects would corrupt fuel-expense and inventory reporting if a run were performed.

## Trace

| Gate | Current implementation | Exact symbol | Class |
|---|---|---|---|
| Cycle 1 — buy | `refuel` (no machine) orders 500/1,000 L at tier price, prepaid | `src/farmbench/tools/registry/machinery-logistics.ts#orderYardFuel`, `#scheduleFuelDelivery` | source-verified |
| Cycle 2 — receive | Morning `deliverDueFuel` creates a summer diesel lot, converts prepaid to inventory | `src/farmbench/engine/machinery-system.ts#deliverDueFuel` | source-verified |
| Cycle 3 — fill | `refuel` (machine, yard) draws FIFO lots by book value, stamps grade from consumed lots | `machinery-logistics.ts#refuelToolEntry`, `#consumeDiesel` | source-verified |
| Cycle 4 — burn | Work orders progress; `workOrderFuelBurnL` + `postWorkOrderCosts` post burn; machinery tick draws the tank | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | source-verified |
| Cycle 5 — dry recovery | `FUEL_EMPTY` verdict names `refuel`; `pauseWorkOrder('machine refuel — tank dry')`; after morning delivery a new `refuel` refills | `src/farmbench/engine/scheduler/machine-capability.ts` (~290–305); `machinery-system.ts` (~588–600) | source-verified |
| Year boundary | `deliveryOutsideHorizon` refuses day-365 next-morning orders; lot ids and notice ids unique; `assertStateInvariants` checks ids and non-negative values | `machinery-logistics.ts#deliveryOutsideHorizon`; `src/farmbench/engine/state/invariants.ts#assertUnique`, `#assertNonNegative` | source-verified |
| Fuel expense / inventory ledger | `fuel_expense` at refuel, `fuel` at burn, `inventory` credited twice; both postings balanced so harness balance checks pass | `machinery-logistics.ts` (~932–948, ~1080–1098); `machinery.ts#fuelConsumptionPosting` | source-verified |
| Prepaid / machinery value in NAV | `prepaidExpenses` reads `prepaid_expenses`; machinery value reads `machine.resaleValueCents` sum; fuel burn does not change machine value | `src/farmbench/engine/scoring.ts#collectRawSums` (~780–783, ~812–814) | source-verified |
| Stalled-work cost | A dry order stalls via pause; no explicit stalled-work cost beyond the full requested burn already posted | `machinery-system.ts` (~588–600); `scheduler/index.ts` (~2556–2577) | source-verified |
| Scoring | `scoreFarmRun` uses dual basis; `computeNav` inventory uses lot values; cash uses `finance.cashCents` mirror | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#collectRawSums` | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Repeated refill/delivery/burn cycles are wired with unique ids | source-verified (static) | locations above |
| A dry tank has an actionable recovery path | source-verified (static) | `FUEL_EMPTY` + `enablingTool:'refuel'`, morning delivery |
| Fuel expense is double-booked across the two legs; inventory ledger drifts from lots | source-verified | FL-01 |
| Persona profitability for any seed is unknown | not re-probed | no dispatcher probe, no test, no live model |
| Generic/reference profitability does not establish this persona | not re-probed | prompt constraint; no persona-specific runtime artifact in this folder |
| Bulk tiers are thin (5% on 1,000 L = 6,750 c saved vs undiscounted 135 c/L) | source-verified (arithmetic) | `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` |
| `get_supply_shocks`/`get_input_market` and the v6 bulk-timing lane are committed artifacts, not runtime proof for this persona | committed-artifact | `lat.md/validity-evidence.md` (~23), `src/farmbench/validity/persona-lanes.ts#personaLotLane` |

## Economic result

**Not verifiable.** The persona's claimed edge (buy 5%-discounted bulk, avoid pump premium, bridge shocks with inventory, account for weight uplift) has live mechanics, but the source-only method cannot demonstrate that the resulting NAV beats a reference, and FL-01/FL-02/FL-03/FL-04 would make any measured fuel P&L unreliable until fixed.

## Technical result

**Partially functional / repeatable.** All five loop stages have a live caller and persisted state; the defects are accounting, rationing and observability gaps rather than a missing loop. No harness crash or unreachable terminal state was found by static inspection.

## Verdict

Technical support: **Partially functional**. Economic viability: **Not verifiable**. Overall stage: **Not verifiable** under the prompt's rule that a source-only audit must not claim runtime success.
