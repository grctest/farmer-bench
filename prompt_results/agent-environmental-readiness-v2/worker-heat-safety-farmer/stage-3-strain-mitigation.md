# Stage 3 - Strain and mitigation

Question: does repetitive work beyond six hours add strain hazard, PPE clamp the rate, and certified operators halve it?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Six-hour threshold | Yes | `src/farmbench/engine/safety-system.ts:20-21,31` | source-verified |
| Extra hours add hazard | Yes, `extra * 0.00008 * (1 + fatigue/100)` | `src/farmbench/engine/safety-system.ts:31-38` | source-verified |
| Capped | Yes, 0.002 | `src/farmbench/engine/safety-system.ts:35-38` | source-verified |
| PPE clamps | Yes, 0.2-1 | `src/farmbench/engine/safety-system.ts:32-34` | source-verified |
| PPE factor source | Best single item (`min` over stock), not compounded | `src/farmbench/engine/labour-compliance.ts:177-189` | source-verified |
| Certified discount on strain | 0.75, **not** 0.5 | `src/farmbench/engine/safety-system.ts:34` | source-verified |
| Certified discount on incident rate | 0.5 | `src/farmbench/engine/safety.ts:6-16` | source-verified |
| Documented certification effect | "halves the hazard rate" | `lat.md/environmental-systems.md:45-47` | committed-artifact |
| Strain roll live | Yes, Night, before the heat roll | `src/farmbench/engine/labor-system.ts:231-250` | source-verified |
| Strain also requires 6+ hours | Yes (`hoursWorked < 6` returns early) | `src/farmbench/engine/labor-system.ts:221-227` | source-verified |

## Per-stage trace

- **Tool / schema:** no direct tool; PPE is bought with `buy_ppe` (`src/farmbench/tools/registry/compliance.ts:894-923`).
- **Registration / availability:** labor system (`src/farmbench/engine/systems.ts:204`).
- **Handler:** `rollInjury` (`src/farmbench/engine/labor-system.ts:212-276`).
- **Engine mutation:** `worker.injury` (kind `strain`), `injuries`, notice (`:244-249,811-834`).
- **Scheduler / Night caller:** Night worker loop (`:799-810`).
- **Persisted state / invariants:** worker injury record; `labour.injuries`.
- **Observation / alert:** `WORKER_INJURY` notice; status strain exposure (`observe.ts:1477-1479`).
- **Ledger / NAV:** PPE purchase debits an expense and cash (`compliance.ts` `buy_ppe`); comp claims post at Night (`labor-system.ts:986-1033`).
- **Source symbol:** `ergonomicInjuryRate` (`safety-system.ts:24`), `certifiedRateMultiplier` (`safety.ts:6`), `ppeHazardFactor` (`labour-compliance.ts:178`).
- **Evidence class:** source-verified.

## What works

The strain hazard starts only past six hours, scales with extra hours and fatigue, is capped, and is reduced by PPE and certification. It is the most probable injury path in a normal week and posts a real comp claim when it fires.

## What is broken or missing

1. **Two certification discounts coexist.** `certifiedRateMultiplier` returns 0.5 and the docs say certification "halves the hazard rate" (`lat.md/environmental-systems.md:45-47`), but the ergonomic path applies 0.75 (`safety-system.ts:34`). A certified hand gets half off the rare heat incident but only a quarter off the common strain one.
2. **PPE does not stack.** `ppeHazardFactor` takes the minimum over stock (`labour-compliance.ts:181-187`), so buying a second PPE type after the best one is pure waste; `fall_harness` has `hazardFactor: 1` and never lowers the rate at all (`:159-163`).
2. **PPE allocation floors at one worker.** `usablePPEQuantity` uses `Math.max(1, eligibleWorkers)` (`labour-compliance.ts:172-175`), so one PPE unit is "allocated" even with zero employed workers; on an owner-only farm PPE always counts.
3. **Mitigation is optimistic for a shift.** Status computes strain from `shiftHours`, but the roll uses capped actual hours; an over-scheduled hand's status looks better than reality.

## Fixes

- Use one certification authority: pass `certifiedRateMultiplier(certified)` into `ergonomicInjuryRate` (or document the 0.75 as intentional and make the docs say so).
- Make PPE multiplicative with a floor, or publish explicitly that only the strongest single PPE line applies, and give `fall_harness` a real hazard factor (it currently only satisfies the harness gate).
- Use `Math.max(0, eligibleWorkers)` in `usablePPEQuantity`.
- Feed actual capped hours into the status strain estimate.
