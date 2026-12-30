# 12. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for `auto_scraper` (4,000,000¢ capital,
240,000¢ annual service basis, 2 kW, 1 h/day saved, 0.25 h/day still required)
against the effect it produces; verify invariants hold and that a second season
keeps condition, service due and rule binding. Technical support and economic
viability are reported separately.

## Source-derived arithmetic

The following is source-derived arithmetic, not a runtime result.

| Line | Value | Source |
|---|---:|---|
| Capital | 4,000,000¢ | `AUTOMATION_ASSET_PROFILES.auto_scraper.capitalCents` |
| Annual maintenance (one charge per crop year) | 240,000¢ | `chargeAutomationAnnualMaintenance` |
| Wear | 1 condition point per working Night | `useAutomationAsset` |
| 365 working Nights → condition points lost | 365 | arithmetic |
| Repair price per 100 condition points | 240,000¢ | `automationRepairCostCents(profile, 100)` |
| Repair cost for 365 nights of wear, serviced at the 10% threshold | ≈ 876,000¢ | 4.06 × ~216,000¢ (`serviceAutomationAsset`) |
| Still-required labour charged nightly | 0.25 h × 1,800¢ × 365 = 164,250¢/yr | `chargeAutomationLabourNight`, `DIRECT_LABOUR_CENTS_PER_HOUR = 1_800` |
| Net capacity credit (hours saved − still required) | 0.75 h/day | `automationLabourHoursForState` → `overheadReserveHoursForState` |
| Nominal value of that credit at direct labour rate | 0.75 × 1,800 × 365 = 492,750¢/yr | arithmetic; a capacity benefit, not cash |
| Power cost (grid up) | 0¢/yr | no per-kWh automation tariff in the normal path |
| Power cost (outage nights with backup) | generator fuel only | `advancePowerNight` |
| Total first-year cash burden (capital + annual + repairs + residual labour) | ≈ 5,280,250¢ | sum of the rows above |

**Economic result: not viable in a single 365-day season** at the 60-head
minimum under current pricing. The scraper's 1 h/day saving is a schedulable-
capacity credit (0.75 net), not cash; the 0.25 h/day residual labour is charged
as 450¢/night cash; and the wear model re-bills the annual maintenance basis
≈3.65× per working year (AS-M2). The manure effect moves 40% of the existing
housing pool into storage each worked Night; it does not create new manure
mass, and the storage Night already credits daily herd-pool growth. The
scraper's economic value is therefore the earlier/faster transfer and reduced
housing accumulation (plus storage headroom usage), not a separate yearly
revenue stream.

Payback under the most generous direct-labour valuation of the capacity credit
alone exceeds ten years (≈5.28M first-year burden ÷ ≈0.49M/yr), well beyond the
365-day horizon.

## Invariants and repeatability

- `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:256`)
  runs the domain hub including `assertLeverageState` (automation asset cap and
  fields) and `assertManureStorageState` /
  `assertManureStorageMassConservation` (storage mass balance).
- `assertLeverageState` admits `installedYearIndex <= clock.yearIndex` and
  `lastMaintenanceYearIndex <= clock.yearIndex`, so an asset installed in year 0
  remains valid in year 1. `lastAutomationNight` is validated by
  `assertAutomationAndAnimalSeams`.
- `runTick` advances the clock across day 365 → year+1 without clearing
  `extendedSystems.automationAssets` or `state.automation.rules`. Condition,
  `installedYearIndex/Day`, the maintenance stamp and rule bindings therefore
  persist into a second season; the annual maintenance pass charges again at
  the new year because the stamp is compared against `clock.yearIndex`.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| Capital, maintenance, wear, residual labour and capacity credit are profile-driven | source-verified | `automation-profiles.ts`; `automation-assets.ts`; `automation.ts` |
| 365-night wear implies ≈876,000¢ repairs on a 240,000¢ basis | source-verified arithmetic | `useAutomationAsset`; `automationRepairCostCents` |
| 1 h/day saving nets 0.75 h/day of capacity, not cash | source-verified | `automationLabourHoursForState`; `overheadReserveHoursForState` |
| Scraper moves existing mass, not new production | source-verified | `autoScraping`; `advanceManureStorageNight` |
| Invariants cover automation assets and storage mass | source-verified | `invariants.ts`; `assertLeverageState`; `assertManureStorageMassConservation` |
| State persists across the year boundary | source-verified | `clock.ts`; no year-boundary reset of automation seams |
| First-year burden exceeds one-year benefit | source-verified arithmetic | table above |

## Judgement

**Technical support: yes — end to end in source, with the two High defects
AS-M1/AS-M2 and the smaller findings.** **Economic viability: no — not within
one 365-day season at the 60-head minimum under current pricing.** A standing
rule with no executed effect is not counted as profitability; the executed
effect is a storage transfer whose maintenance/repair economics dominate.

## Validation status

- Evidence class: `source-verified` (arithmetic); no runtime probe
- Runtime probe: not performed
- Stage verdict: technically functional / economically not viable
