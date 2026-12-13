# Stage 6 - Recovery

Question: does power restore and automation resume after the outage ends, with fuel accounted?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **The outage counts down once per Night and restores the grid.** `advancePowerNight` (`src/farmbench/engine/power-system.ts:363-446`) computes `remaining = max(0, outageDaysRemaining - 1)`, sets `gridUp: remaining === 0`, clears the stored cause when it reaches zero, and applies the availability bucket.
- **Fuel is accounted in the ledger.** Each carried night posts `utilities` debit / `cash` credit at `fuelDeliveryCostCents(litres)` and reduces `generatorFuelL` by the same litres (`power-system.ts:390-410`), so the reserve, the alert and the posting share one litre count (`generatorNightFuelLitres`, `:349-361`).
- **Automation resumes by re-check.** Rules re-read `powerAvailable` each Night (`src/farmbench/engine/automation.ts:525,586,713,767`), so no stale pause survives the restore.
- **Exhaustion is noticed.** If the outage outlives the reserve the agent gets `OUTAGE_FUEL_EXHAUSTED` with `enablingTool: 'refuel_generator'` (`power-system.ts:412-440`).
- **Refuel is a tool.** `refuel_generator` buys fuel into the reserve; `buy_automation` installs the generator/transfer switch. Both are in the operations/machinery surface.

## What is broken or missing

1. **The restore is not a distinct, observable event.** No `GRID_RESTORED` notice is emitted when `gridUp` flips true; the agent only sees the absence of an outage in the next `get_power_status`. The `OUTAGE_FUEL_EXHAUSTED` notice is the only recovery-path notice (`power-system.ts:395-440`).
2. **Fuel is burned on the last night too**, and the grid is restored at Night after automation already ran under the outage; this is consistent (one night decrement) but the `outageDaysRemaining` semantics ("nights") differ from the reported calendar days in the tool description (`operations.ts:842-844`), which says "nights" but accepts days 1..30.
3. **A generator that cannot carry the load still burns fuel every night** during the outage (`carrying` ignores the load, see [03-fuel-burn.md](03-fuel-burn.md), SOA-03), so recovery can be paid for without delivering continuity.
4. **The fuel ledger has no reconciliation readout** of total litres/cost for the year; `get_power_status` shows only the current reserve.

## Fixes

- Emit a once-per-outage `GRID_RESTORED` notice (with nights served and litres burned) when `gridUp` flips.
- Align the tool wording with the engine (one decrement per Night) or document the day/night mapping explicitly.
- Fix load-based burn.
- Add a per-year outage summary (nights, litres, cost, rules skipped) to `get_power_status` (see SOA-02).
