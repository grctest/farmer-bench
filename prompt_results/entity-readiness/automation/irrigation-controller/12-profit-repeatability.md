# Stage 12 — Profit, invariants and repeatability

**Stage result: Economic viability not established; technical persistence source-verified.** No fixed-seed 365/730-day dispatcher run was executed, so this document contains source arithmetic, not a runtime profitability result. The source arithmetic shows the controller is dominated by the existing `servicePivot` repair for its only direct production effect, and its dominant rule path works without it.

## Evidence matrix

| Check | Evidence class | Source | Result |
|---|---|---|---|
| Capital 1,200,000¢ posted once on purchase | source-verified | `automation-assets.ts:219-239` | Pass |
| Annual maintenance 90,000¢ posted once per year stamp | source-verified | `automation-assets.ts:471-547` | Pass |
| Residual labour upkeep 0.25 h/day × 1,800¢/h = 450¢/day = 164,250¢/yr | source-verified | `automation.ts:269-322`; `direct-channels.ts:7`; profile `automation-profiles.ts:106-118` | Pass |
| Total direct cash upkeep = 254,250¢/yr (plus 1,200,000¢ capital) | source-verified arithmetic | 90,000 + 164,250 | — |
| 0.5 h/day saved is a capacity effect only (not a cash credit) | source-verified | `scheduler/capacity.ts:551` uses `netHoursSavedPerDay`; no ledger credit caller | Pass |
| Tuning benefit: +2 uniformity/night, capped 100 | source-verified | `automation-effects.ts:603,606-654` | Pass |
| Tuning's only production consumption: `pivotUniformityFactor` = 1 at ≥85, floor 0.5 | source-verified | `water-rights.ts:987-1005,1866-1885` | Pass |
| `servicePivot` sets an unmetered pivot to 95% for 6,000¢ and adds +8 per 6,000¢ service | source-verified | `water-operations.ts:675-745` | **It matches the controller's tuning benefit one-for-one — IC-14** |
| Rule scheduling works without the controller | source-verified | `automation.ts:565-759` | Pass — controller not required for water order |
| Water order needs a separately owned 12,000,000¢ pivot machine | source-verified | `automation.ts:127-151`; `catalog/data/equipment.json:528-540` | **Reachability — IC-10** |
| 2 kW grid draw has no recurring energy cost | source-verified | no ledger caller in `power-system.ts` | **IC-11** |
| Rule binding, condition and maintenance state survive a year boundary | source-verified | fields persist; no reset; `lastMaintenanceYearIndex` stamps the new year | Pass (source-verified; unprobed) |
| `assertStateInvariants` validates assets and rules | source-verified | `invariants.ts:256`; `invariants-extra.ts:393-424,3212-3255`; `invariants-advanced-systems.ts:161-196` | Pass |
| A second season repeats the loop | source-verified | same `automation.rules` and `automationAssets.assets` persist; no clear path | Pass (source-verified; unprobed) |

## Source arithmetic (fixed seed `farmbench`, `realism_v1`, `home_place_40`, 730-day horizon)

| Line | Cents (year 1) | Cents (year 2) |
|---|---:|---:|
| Capital (`buy_automation` day 1) | 1,200,000 | 0 |
| Annual maintenance (`chargeAutomationAnnualMaintenance`) | 90,000 | 90,000 |
| Residual human hours (`0.25 h/d × 1,800¢/h × 365`) | 164,250 | 164,250 |
| Grid electricity for 2 kW | 0 (not modelled) | 0 |
| Generator fuel (only on carried outage nights) | not fixed by seed | not fixed by seed |
| **Total direct cash out** | **1,454,250** | **254,250** |

- The `0.5 h/day` saved (182.5 h/yr) is not posted as cash. At the same 1,800¢/h rate it would be worth 328,500¢/yr, but the code only removes the *net* 0.25 h/day from scheduler overhead reserve; the cash side still charges the 0.25 h/day residual (IC-09).
- The controller’s production effect is `+2` uniformity per Night. `pivotUniformityFactor` is 1 above 85 and scales linearly below (`0.55 + pct/200`). A maintained pivot (`servicePivot` sets it to 95 for 6,000¢) already has factor 1, so the controller adds no delivered water. From a clogged pivot (say 60%), four 6,000¢ services (24,000¢ total) reach 92 and factor 1; the controller would take ~13 Nights and 1.2M + upkeep to reach 85. The controller is economically dominated (IC-14).
- Even the water-scheduling rule does not require the controller (IC-04), so the $12,000 asset is not the thing that delivers field water.
- **Conclusion:** the technical plant is wired, but no source-derived economic case makes the 1.2M controller rational in the modelled farm; a fixed-seed full-season probe is still required before any economic verdict.

## Findings

- **IC-14 (High, economic):** the controller’s only direct production effect (pivot-uniformity tuning) is dominated by `servicePivot` (6,000¢, +8 points or 95% baseline), while the water-scheduling rule runs without the controller. The 1.2M capital + 254,250¢/yr upkeep does not buy a capability the farm cannot get for ≤24,000¢ or already has.
- **IC-09 (Medium):** 0.5 h/day saved is not cash-credited; only 0.25 h/day capacity; residual labour and maintenance are charged.
- **IC-10 / IC-11 (Medium/Low):** the separate 12M pivot and unbilled 2 kW grid draw further weaken the business case.

## Regression scenarios

- **Positive:** a source-arithmetic unit test asserts `annualMaintenanceCents + labourHoursStillRequiredPerDay * 1800 * 365 === 254250` for the irrigation profile and asserts that no ledger entry for `hoursSavedPerDay` exists.
- **Negative:** a counterfactual test starts a 60% pivot with (a) the controller and (b) a 6,000¢ `servicePivot`; the service path reaches factor 1 for less cash and fewer days, documenting the dominance.
