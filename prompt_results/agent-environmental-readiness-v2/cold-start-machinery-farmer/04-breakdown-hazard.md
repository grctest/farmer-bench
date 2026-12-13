# Stage 4 - Breakdown hazard

Question: does the cold-start risk convert into actual breakdowns in the season?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **One hazard stack.** `breakdownHazard(machine, hours)` is `min(0.25, 0.01 + 0.15 * conditionFactor * hoursFactor)` (`src/farmbench/engine/machinery.ts:342-352`); `machineBreakdownProbability` layers the neglect uplift and the cold uplift and caps the combined probability at 0.6 (`machinery.ts:362-380`).
- **The cold uplift is real:** +0.25 for summer diesel below freezing, which doubles a fresh machine's hazard (0.01 -> 0.26) and can push a worn one to the cap.
- **The roll is seeded and phase-keyed.** `rollBreakdown(seed, day, phase, machineId, probability, yearIndex)` (`src/farmbench/engine/machinery.ts:481-499`, called at `src/farmbench/engine/machinery-system.ts:492`) makes a hit take the machine out of service with a ready tick, parts status and workshop job id.
- **Consequences are priced.** A breakdown writes condition/resale, sets `outOfService`, and pauses the order; headers have their own cutterbar hazard and tillage frames their own structural-break curve (`machinery-system.ts:457-500`).
- **PPE discounts the hazard** through `ppeHazardFactor` (`src/farmbench/engine/labour-compliance.ts:194-200`).

## What is broken or missing

1. **Cold risk is applied to every working machine in the freezing season, whether or not the cold is the cause of the hazard.** It is added on top of the base hazard and neglect uplift, so a machine that was already at the 0.6 cap gets no further penalty while a low-hazard machine gets a large relative jump (CS-02).
2. **The cold uplift applies only on ticks where the machine worked (`hours > 0`).** Overnight soak is a separate pass, which is correct, but the agent cannot see the split between "broke from wear" and "broke from cold" - the breakdown record carries no cold attribution even though `coldStartRiskPct` is stamped.
3. **No failure-mode distinction.** A cold-start failure should be a no-start (order refused or delayed) while a wear breakdown is a repair; both land as `outOfService` with the same repair flow.
4. **The cap hides the interaction.** `machineBreakdownProbability` caps at 0.6 after adding cold, so the marginal effect of winter diesel is not monotone in base hazard.

## Fixes

- Attribute the roll: record the hazard components (base, neglect, cold) on the breakdown record so the agent and the audit can tell what caused it.
- Consider a separate cold-start outcome (no-start, order paused until refuel/repair) instead of folding it into the breakdown roll.
- Publish the combined probability and its components in `get_machinery_status` while a cold risk is active.
