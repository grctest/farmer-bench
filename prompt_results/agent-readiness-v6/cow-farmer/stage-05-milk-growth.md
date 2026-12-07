# Stage 5: Milk / growth

Milking, cooling, components/SCC, tank dump, dry-off, plus beef growth and age class.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `manage_livestock collect|set_milking|dry_off|growth_curve|age_class`, `manage_dairy get_dairy_status|cool_tank|service_cooler`. |
| Reachable | Partial | Parlor or serviced robotic-milker gate (`engine/scheduler/capacity.ts#parlorHoursForState`, `assetForRule('set_milking')`); parlor/tank lead times per `lat.md/livestock.md:89`. |
| Executed | Verified (symbol) | `engine/dairy-operations.ts#dailyMilkKg`, `#dairyTankTick`, `#milkComponentPricing`; `engine/calibrated-livestock.ts#woodLactationYieldLbPerDay`, `#dairyDryOffDue`. |
| Effective | **Partial/failed** | Production stops at the 245-day dry-off (`dairyDryOffDue`, `livestock-tick-helpers.ts:511`) but the dry-off alert fires at 305 (`observe-alerts.ts:1728`) — COW-A. `lactationCurveFraction` is a second, unused curve (COW-C). |
| Observable | Partial | `tankDumpNotice` flags failed cold chain; dry-off alert is late (COW-A). |
| Settled | Partial | Milk lots priced from persisted tank/SCC via `bulkTankObservation`; not re-probed. |
| Repeatable | Verified (doc) | 305-day lactation with 60-day dry-off. |

## Trace

- Public tool/action: `manage_livestock collect|set_milking|dry_off`, `manage_dairy ...`.
- Registration/availability: dairy group; requires parlor/robot for collection.
- Handler: `registry-livestock.ts#manageLivestock`.
- Engine mutation: `productUnits`, tank temperature, SCC, lactation day.
- Scheduler/Night caller: `dairyTankTick` on Night; `shouldDryOff` in `engine/livestock-breeding.ts:278`.
- Persisted state/invariants: lactation day, tank temp, SCC, components.
- Observation/alert: dairy dump alert, dry-off alert (`observe-alerts.ts:1719-1736`).
- Ledger/NAV: milk sale posting; tank dump disposal cost.
- Source symbol: `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `src/farmbench/engine/calibrated-livestock.ts#dairyDryOffDue`.
- Evidence class: source-verified.

## Verdict

Partially functional. The calibrated Wood curve and cold-chain checks are live, but the observation and production dry-off thresholds disagree by 60 days, and a redundant lactation curve has no caller.
