# Findings and fixes - three-enterprise shared capacity farmer

Resolved items in the prompt (scheduler arbitration/pause/resume, state-derived capacity, shared ancillary caps, land-enterprise NAV) are not re-reported.

## TESC-01 - No per-enterprise allocation of shared costs (Medium)

- **Evidence class:** source-verified (absence of an allocation field) + committed-artifact (settlement is farm-level).
- **Where:** `src/farmbench/engine/automation.ts#runNightAutomations` and `#applyAutomationEffect`, `src/farmbench/engine/power-system.ts#powerAvailable` post fuel/wear/energy as single farm-level ledger entries; `src/farmbench/engine/diversified-enterprises.ts` settlement has no `enterpriseId` split.
- **Why:** with three enterprises contending for one cooler/generator/power budget, the books cannot show which enterprise is profitable; shared costs are debited once but not attributed.
- **Fix:** stamp an optional `enterpriseId`/`costCenter` on shared-asset ledger memos and publish a read-only allocation (by kWh, cooler-hours or bunch/head activity) in `get_enterprise_status`; never duplicate the cash posting.
- **Positive regression:** two enterprises using the generator produce one cash debit and two allocation rows summing to it.
- **Negative regression:** a single-enterprise farm shows one allocation equal to the debit and the same NAV.

## TESC-02 - `DEFAULT_CAPACITY_RESOURCES.crew` is ignored (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (343) accepts `base` but recomputes crew from employed hands, so the default crew value can never act as a floor.
- **Fix:** either use `Math.max(base.crew, derivedCrew)` or remove the crew member from the default and document it.
- **Positive regression:** with zero hands the derived crew equals the documented floor.
- **Negative regression:** hiring one hand raises the slot count by exactly one.

## TESC-03 - Three-enterprise profitability unproven (High, economic)

- **Evidence class:** committed-artifact (absence).
- **Where:** no fixed-seed multi-enterprise attempt; mixed reference unprofitable on seeds 1-3.
- **Fix:** add a three-enterprise lifecycle driver with paired evidence and a provisional band.
- **Positive regression:** 365-day attempt completes with invariants holding.
- **Negative regression:** no-op golden hash unchanged.
