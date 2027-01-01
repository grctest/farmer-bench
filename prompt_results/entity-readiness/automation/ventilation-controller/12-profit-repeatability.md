# 12 — Profit, invariants and repeatability

## Source-derived economics (fixed parameters)

| Line | Value | Source |
|---|---|---|
| Capital | 1,800,000¢ | `AUTOMATION_ASSET_PROFILES.ventilation_controller.capitalCents` |
| Annual maintenance | 120,000¢/yr | `…annualMaintenanceCents` |
| Power draw | 4 kW | `…powerKw` |
| Hours saved | 0.75 h/day | `…hoursSavedPerDay` |
| Hours still required | 0.25 h/day | `…labourHoursStillRequiredPerDay` |
| Residual-labour cash | 0.25 × 1,800 = 450¢/day ≈ 164,250¢/yr | `direct-channels.ts#DIRECT_LABOUR_CENTS_PER_HOUR` |
| Net capacity relief | 0.5 h/day (0.75 − 0.25) | `scheduler/capacity.ts#overheadReserveHoursForState` |

**What is provable from source:**
- The asset reduces the schedulable overhead reserve by `netHoursSavedPerDay` (capacity, not cash) and charges the still-required 0.25 h/day at 1,800¢/h (`chargeAutomationLabourNight`).
- Its only direct state effect is `+0.5` `healthPct` on frost Nights for non-range herds below 100 (no direct cash revenue). The economic return therefore depends on averted mortality/clinical-sickness and NAV quality, which cannot be valued from source alone.
- Therefore **economic viability is neither established nor refuted by this source-only pass**. It must be measured in a fixed-seed 365-day run.

## Technical support vs economic viability

- **Technical support:** source-verified end to end (purchase → rule → Night → health effect → wear/service → power → observation → NAV/resale). One Low disclosure gap (F-V1).
- **Economic viability:** **not re-probed**; standing rule with no executed frost Night yields zero health effect and is not profitability.

## Invariants

- `tick.ts#runTick` runs `assertSummaryInvariants` on every tick and `assertStateInvariants` (with `assertLeverageState`, `assertAutomation`) at Night close/validate.
- `assertLeverageState`: assets ≤ 20, valid kind, `0 ≤ conditionPct ≤ 100`, install dates within `[1,365]`/`≤ yearIndex`, `lastMaintenanceYearIndex ≤ yearIndex`, power bounds.
- `assertAutomation`: rules ≤ 400, valid kind, boolean `enabled`, valid `createdYearIndex/Day`, trigger/amount in range.

## Repeatability (second season)

- `conditionPct`, `lastMaintenanceYearIndex`, `installedYearIndex/Day` and `state.automation.rules` (with `assetId`) persist.
- `chargeAutomationAnnualMaintenance` charges once per year per asset and does not reset condition.
- `boundAssetIdsForRules` recomputes binding from persisted rules every Night.
- A second season therefore continues wearing the same asset and applying the same rule until serviced; no re-purchase is required.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Profile economics | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` | source-verified |
| Labour cash + capacity seam | `automation.ts#chargeAutomationLabourNight`, `scheduler/capacity.ts#overheadReserveHoursForState` | source-verified |
| Health-only effect | `automation-effects.ts#autoVentilation` | source-verified |
| Invariants hold by construction | `state/invariants-extra.ts#assertLeverageState`, `invariants-advanced-systems.ts#assertAutomation`, `tick.ts#runTick` | source-verified |
| Second-season persistence | `automation-assets.ts#chargeAutomationAnnualMaintenance`, `#boundAssetIdsForRules` | source-verified |
| 365-day run reconciliation | — | **not re-probed** |

**Stage verdict:** Technically supported (source-verified); economic result **not verified** (no runtime probe).

**Post-implementation probe (2026-12-31):** `probes/probe-ventilation-year.ts` ran seed `farmbench`, ruleset `realism_v1` for 365 Nights: 40 frost Nights applied, health 80 → 100 (+0.5 per executed frost Night), condition ended at 89.04%, annual maintenance 120,000¢ and residual labour 164,250¢ posted, invariants passed, resale returned 1,602,740¢. Health points have no direct cash revenue in the probe, so cash profitability remains a valuation of the health gain rather than an asserted profit.
