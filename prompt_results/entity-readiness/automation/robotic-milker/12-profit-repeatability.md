# Stage 12 — Profit, invariants and repeatability

**Verdict: Not verifiable (no 365-day run).** Technical support is partial; economic viability is **not established** and the labour-saving line is arithmetically negative as wired (RM-04).

## Recorded frame

Seed `1`, ruleset `realism_v1`, opening `buildStartingState` (10,000,000¢ cash, 60 layer head, no dairy herd), horizon 365 days (year 0). No run was executed, so no seed-level profitability is claimed.

## Recurring cash arithmetic (40 dairy head, 2× milking)

| Line | Cents per year | Exact source |
|---|---|---|
| Capital (one-time) | 18,000,000 | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES.robotic_milker` |
| Annual maintenance | 900,000 | same |
| Hands-on labour: 1.5 h/day × 1,800¢/h | 985,500 | profile; `direct-channels.ts#DIRECT_LABOUR_CENTS_PER_HOUR`; `automation.ts#chargeAutomationLabourNight` |
| Condition repair at ≤10%: 810,000¢ per 90 wear points = 9,000¢/point | up to 3,285,000 if executed nightly | `automation-profiles.ts#automationRepairCostCents`; `automation-assets.ts#serviceAutomationAsset` |
| Grid electricity for 6 kW | 0 (unpriced) | no consumer of `POWER_BUY_CENTS_PER_KWH`; RM-17 |
| Generator fuel during outage | ~1 L per carried outage night | `power-system.ts#generatorBurnForNight`, `#advancePowerNight` |

Recurring cost is therefore about **1.89M¢/yr** with no Night execution, or about **5.17M¢/yr** if executed nightly and serviced at the due threshold, before capital.

## What the asset returns

- **Capacity.** `overheadReserveHoursForState` subtracts `automationLabourHoursForState().netHoursSavedPerDay` = 4 − 1.5 = 2.5 h/day, worth 4,500¢/day = 1,642,500¢/yr at the direct-labour rate if the hours are fully used.
- **But RM-04 reverses it.** For a 40-cow 2× herd with a robot and no parlor, `parlorHoursForState` adds `parlorMilkingHours(40, 2)` = `40 × 2.5 × 2 / 40` = **5 h/day** to the crew reserve (`PARLOR_HOURS_PER_40_COWS = 2.5`), while the overhead reserve is reduced by only 2.5 h/day. Net reserved hours **increase by 2.5 h/day** versus no robot (5 − 2.5), i.e. −4,500¢/day of capacity. With a parlor already owned, the 5 h reserve is paid anyway and the robot's net effect is +2.5 h/day.
- **Milk.** The robot mints no milk lot (RM-02). Its only production influence is to keep `missed` at 0, avoiding `missedMilkingFactor` (15% per session, capped 3) and missed-milking mastitis. That matters only on days without a collect, and RM-05 makes it stop working after the herd's first collect.
- **Parlor bypass.** Without a parlor, the robot is the only way to collect milk at all (the parlor costs 9,000,000¢ and needs workers), so part of the 18M is an alternative to a 9M parlor plus its wage hours.

Arithmetic conclusion: on the labour-saving justification alone the asset is negative (about 5.17M¢/yr cost against at most 1.64M¢/yr of capacity value, before the parlor-reserve inversion). It can only turn positive if it replaces a parlor **and** a hired milker **and** the avoided missed-milking/mastitis losses are large; source alone cannot settle that, and the stamp defect works against it. This is an arithmetic result, not a run result.

## Invariants

`assertStateInvariants` includes `assertLeverageState` (automation cap, kind, condition bounds) and `assertAutomation` (unique rule ids, known rule kinds, boolean enabled, date, trigger/amount bounds), and `assertPowerAvailabilityParity` (opt-in). Automation assets survive the next tick and the year boundary: the year roll changes only clock fields (`clock.ts#advancePhase`). No invariant validates `linkedId`, `assetId` references or `lastMaintenanceYearIndex` (Low robustness gap folded into RM-10/RM-15).

## Repeatability

A second season keeps condition, `serviceDue`, `lastMaintenanceYearIndex`, power state and rule bindings, so the same robot can run again. Whether a fixed-seed 365-day run reaches terminal state without harness faults is **not verifiable** without a run; the opt-in power-bucket invariant (RM-12) is the one source-derived path that can reject a legitimate action.

## Technical vs economic result

| Axis | Result |
|---|---|
| Technical support | **Partially functional** — profile, gate, rule, Night pass, wear/service, power, observation, NAV/resale are wired; RM-04, RM-05, RM-08 High plus schema/observation gaps. |
| Economic viability | **Not established** — negative on labour arithmetic; depends on parlor replacement and avoided losses; no run. |

## Findings

- **RM-04 (High)** — parlor reserve inversion.
- **RM-15 (Low)** — annual-maintenance timing and unguarded cash posting.
- **RM-17 (Low)** — unpriced grid energy.
