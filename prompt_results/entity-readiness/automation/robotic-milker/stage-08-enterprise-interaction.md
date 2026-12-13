# Stage 8 - Interaction with the enterprise it serves

**Verdict: Partially functional.** The stamp reaches real yield/mastitis formulas; the robot gate and the Night gate disagree on power/condition.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Control Night, no asset | Pass | source-verified | no rule/asset -> no milker effect; with a rule only the advisory notice (`automation.ts:694-711`) |
| Control Night, no power | Pass | source-verified | power gate prevents execution (713-728) |
| Control Night, no herd | Pass | source-verified | `dairy.length === 0` -> state unchanged, no notes (`automation-effects.ts:314`) |
| Downstream read of the stamp | Pass | source-verified | `livestock-tick.ts:1027-1044` (missed, mastitis risk); `livestock-tick-helpers.ts:525` (yield factor); `dairy-operations.ts:171-180` |
| Milk still needs collect | Pass | source-verified | `registry-livestock.ts:1282-1285` parlor-or-robot gate; further withdrawal/SCC/tank/residue gates in the same collect path |
| Robot scope disclosed | Partial | source-verified | unlinked milker applies to every dairy herd (`automation-effects.ts:81-90`); the asset's `linkedId` is shown in status (`operations.ts:800-801`) but no tool explains the scope |
| Collect gate and Night gate agree | **Fail** | source-verified | collect treats a condition>0 robot as a parlor substitute without checking power (`registry-livestock.ts:1285`), while Night requires power but not condition (`automation.ts:688-728`) |
| Failure not silent | Partial | source-verified | advisory/power notices exist; a herd with no dairy cows produces nothing and no note |

## Trace

Night stamp -> same-Night livestock recompute -> daily productUnits accrue at `dailyMilkKg * missedMilkingFactor(0)` -> the agent collects through the parlor/robot-gated path that prices components, SCC, tank temperature, withdrawal and residue -> sale posts cash. The robot removes the missed-milking yield penalty but not the collect gates.

## Defects

- **RM-L1 (Low):** document the unlinked scope in `buy_automation`/`get_automation_status`, or require/encourage `linkedId` like the feeder.
- **RM-L2 (Low):** use one predicate for both gates (power + condition) so a collect cannot rely on a robot the Night pass would refuse.
