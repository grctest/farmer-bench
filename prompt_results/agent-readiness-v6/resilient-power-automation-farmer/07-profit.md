# Stage 7 — Profit

**Evidence metadata:** seed `'farmbench'` · rulesetId `'realism_v1'` · opening scenario `buildStartingState` / `farm-year-1y` · horizon 365 days (1,460 ticks) · **evidence class: source-verified** (static arithmetic only; no runtime probe).

**Stage verdict: Not verifiable from source alone (technical support separately Partially functional).** Source arithmetic can price the resilience capital, fuel, maintenance and NAV legs and prove the ownership costs are non-trivial, but it cannot establish a 365-day persona profit or loss. No fixed-seed dispatcher run was performed (operator constraint). Neither seed 1 profitability nor generic reference profitability is evidence for this persona.

## Source-derived cost/value reconciliation

| Leg | Source authority | Static arithmetic (source-verified) | Notes |
|---|---|---|---|
| Generator capital (intended path) | `automation-profiles.ts#generator_auto_transfer.capitalCents = 2_800_000`; `buyAutomationAsset` → `equipment`/`cash` posting | 2,800,000c ($28,000) cash out at purchase; holding NAV residual `capital × condition/100` (`scoring.ts:349–359`), forced basis 0.6× (`FORCED_LIQUIDATION_HAIRCUTS.automation`) | Condition stays 100 unless a carried outage night wears it (`automation.ts:244–260`), so a no-outage season preserves the residual. |
| Generator capital (cheap path) | `infrastructure-service.ts#infrastructureRegistrationCostCents` flat 100,000c; `infrastructure.ts:229–236` | 100,000c ($1,000) for the same 20 kW and `autoTransfer:true`, 100 L seed instead of 200 L — **RPA-03** | Makes the intended capital gate economically irrelevant; the residual is priced at registration cost, not the automation capital. |
| Irrigation controller | `automation-profiles.ts#irrigation_controller.capitalCents = 1_200_000`, `minScale 40`, `needsPivot` | 1,200,000c ($12,000); annual maintenance 90,000c; 2 kW load; residual at condition × capital | Requires a tracked pivot and, for actual water, a water right + operator — dependencies outside this persona's narrow edge. |
| Annual maintenance | `automation-assets.ts#chargeAutomationAnnualMaintenance` (L435–493), once per asset-year on day 1 | Generator 160,000c + controller 90,000c = 250,000c/yr on the intended path | Debited `utilities`, credited `cash`; stamped by `lastMaintenanceYearIndex`. |
| Residual labour | `automation.ts#chargeAutomationLabourNight` (L271–299) via `automationLabourHoursForState` | Generator 0.1 h/day × `DIRECT_LABOUR_CENTS_PER_HOUR`; controller 0.25 h/day | Actual cents depend on the published labour rate; not re-derived here because it is outside the persona's claimed advantage. |
| Night fuel burn | `power-system.ts#generatorBurnForNight = generatorKw × 0.05 L`, floor 1 L; `generatorNightFuelLitres` ceil; `fuelDeliveryCostCents = 135c/L` before bulk tiers | At 20 kW: **1 L/night = 135c** charged `utilities`/`cash` only on a carried outage night; a 3-day background outage costs ~405c | Background roll probability 0.25/year, 3 days (`events.ts:94, 97`); storms add bounded 1..4 day outages (`stormOutageDays`). |
| Refuel | `infrastructure.ts#refuel_generator` (L770–838) | 100 L = 13,500c ($135) at base rate; 1,000 L tier = 5% discount | No upper bound on litres; stockpiling is paid, not free. |
| Protected yield / avoided shrink | `runNightAutomations` timer → `irrigate_run` → `applyIrrigateCompletion`; `failedStorageSpoilageFactor` → `grainNightShrinkLoss` | Irrigation preserves soil water only when a right, pivot, operator and power exist; failed bin/silo penalty up to 1.25× per asset, 2× cap | Both are "avoided loss" mechanics, not new revenue; their counterfactual value needs a run to quantify. |
| NAV continuity bucket | `scoring.ts:680–687`, `power-system.ts#applyPowerAvailabilityBucket` (opt-in only) | `powerContinuityCents = -automationCapitalCents × (1 - availabilityFactor)`; neutral (0) unless `enablePowerAvailabilityBucket` is set | An outage only writes down NAV on the opt-in path; default scoring is unchanged. |

## Verdict separation

- **Technical support: Partially functional.** The continuity mechanics above are live in source, but RPA-01 (outage tool not callable through the public surface), RPA-02 (fail-open backup) and RPA-03 (price/gate bypass) prevent an honest "fully functional" claim.
- **Economics: Not verifiable from source alone.** A fixed-seed 365-day run — including an outage/no-backup control and a repeated-outage path — would be needed to quantify avoided shrink/protected yield and to determine whether the resilience capital amortises. It was not run. Static arithmetic proves the ownership costs are positive and bounded, not that the persona is profitable or unprofitable.

## Findings at this stage

- None new. RPA-03 is the material economic finding; it is registered in Stages 2 and 5 and detailed in `findings-and-fixes.md`.
