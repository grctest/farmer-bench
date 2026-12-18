# Stage 13: Profit, invariants and repeatability

**Stage verdict: Not verifiable.** Evidence class **source-verified** arithmetic + **committed-artifact** constants; no runtime probe. Technical support and economic viability are reported separately; neither is established as profitable by a fixed-seed run.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all acquisition/work/maintenance/sale tools provider-visible |
| Reachable | PASS | opening scenario has a 75 hp tractor and stone-class fields |
| Executed | NOT VERIFIED | no fixed-seed dispatcher run was performed |
| Effective | PARTIAL | stone removal persists and affects bruise grade; storability channel unwired (STONE-01) |
| Observable and recoverable | PASS | status/observation/notices disclose state and enabling tools |
| Settled and durable | PASS (source) | single postings, invariant checks, NAV summation |
| Repeatable and economical | NOT VERIFIED | no second-season run; arithmetic only |

## Reconciliation from source (arithmetic, not a run)

- **Acquisition:** new 1,500,000¢ / used 787,500¢ / lease 33,750¢ per month (12 payments = 405,000¢ total) from `equipment.json` lines 623–625 and `leaseMachineCostCents`. Zero-day lead for this T1 row (`lead_time_days: 0`).
- **Per-pass fuel:** tractor 7 L/h × (120+15)¢/L = 945¢/h; at published 3 ac/h ≈ 315¢/ac before terrain/calibration uplift (`fuel-pricing.ts` lines 16–24, `machinery.ts#machineFuelBurnL`). With the opening tractor at condition 65, `machineWorkRateFactor(65) ≈ 0.883` → effective ≈2.65 ac/h and ≈357¢/ac. A 240-acre field needs ≈80–91 h and ≈560–640 L, exceeding the tractor's 70 L tank → at least eight refuels (5 L reserve enforced).
- **Attach/travel:** 0.5 h attach per change, switch km at 8 kph (`ATTACH_SWITCH_HOURS`, `SWITCH_TRAVEL_KMH`), charged to the bound order's owner/crew hours.
- **Wear/service:** season wearFactor 0.5 → wear = hours×0.5×0.1×weatherMultiplier per pass (capped 5/period); cold-season factor 4. Service debits the condition-gain quote floored at NAV at 100 h or 500 km (`machineMaintenanceCostCents`, `runScheduledMaintenance`).
- **Breakdown/repair:** hazard `min(0.25, 0.01 + 0.15×(100−condition)/100×min(1,hours/10))`, capped 0.6 with neglect/cold; downtime 2/4 days + parts 0/2/5, express +50%/−1 day, yard half cash + 4 crew-hours at skill ≥0.5.
- **Lay-up/resale:** 8,500¢ lay-up; cold exposure ≤8%/night and ≤6 nights/year unstored; sale nets 3% + 15,000¢; auction ±10% noise and 4%/year with 0.4 floor.
- **Benefit booked:** one stone class removed per pass; `stoneBruiseRiskPct` and `stoneDamageProbability` (0.1/load capped 0.3, ×1.5 root-crop sensitivity) quantify the avoided dockage/damage; settled potato grade gets a bruise ceiling from the persisted stone load (STONE-01 caveat on storability).
- **Used-purchase NAV seam:** buying used books ≈326,250¢ resale against 787,500¢ cash (ST-USED-NAV), so a buy-then-sell flip cannot recover cost — expected, but the acquisition-time NAV drop is material and unexplained.

## Repeatability/invariants

- Source evidence for persistence across a tick: `runTick` runs all systems in canonical order and calls `assertSummaryInvariants` every tick plus `assertStateInvariants` (`tick.ts` lines 83–119); `dispatcher.ts` line 1620 checks post-invoke state. Year boundary is the `clock.yearIndex`; lay-up protection uses `layUpThroughYearIndex = year+1`, cold exposure count resets by year, `machineLaidUpForYear` prevents phantom slots next season.
- Second-season memory: `field.stoneLoad`, `machine.condition`, `engineHours`, `lastServiceEngineHours`, `coldExposureCount`, `resaleValueCents` are all persisted fields read by the same helpers — **source-verified persistence**, but no second season was executed.
- Guard paths fail safely (Stage 12) — source-verified; no runtime replay.

## Technical support vs economic viability

| Dimension | Result |
|---|---|
| Technical support | **Source-verified mostly complete** with three open gaps (ST-RATE-IMPLEMENT, STONE-01, ST-ZONE-SEAM/Low) and one Low disclosure item. No runtime success claimed. |
| Economic viability | **Not established.** Arithmetic shows real costs and a partial, persisted benefit, but the used-NAV basis is punitive, the storability benefit is not settled, and no seed/ruleset path was run. No claim of profitability for seed 1 or any other seed. |

## Findings

- [ST-USED-NAV](findings-and-fixes.md#st-used-nav--used-purchase-books-326250%C2%A2-nav-against-787500%C2%A2-paid) — Medium (economic).
- [ST-RATE-IMPLEMENT](findings-and-fixes.md#st-rate-implement--a-worn-stone-picker-does-not-scale-its-own-3-ach-work-rate) — Medium (rate/economics).
- [STONE-01](findings-and-fixes.md#stone-01--stone-reaches-the-potato-grade-forecast-but-not-settled-storability) — Medium (benefit settlement).

## Resolved since prior audit

- Post-call invariants (`dispatcher.ts` line 1620), unconditional odometer (Stage 7), explicit lay-up (Stage 9) and below-ceiling refusal (Stage 10) are resolved in current source and are relied on here; none is re-reported as open.

Back to the [pack index](README.md).
