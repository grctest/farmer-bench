# Stage 10 - NAV, resale and repeatability

**Verdict: Fully functional for NAV and resale at source; second-season repeatability is not runtime-verified.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Capital appears once in NAV | Pass | source-verified | `src/farmbench/engine/scoring.ts#automationCapitalCents` condition-scaled (373-385) feeds the `automation` bucket (936, 995, 1018, 1423); forced liquidation includes it (1753-1756) |
| No double count with structures/power | Pass | source-verified | `structures` sums structures + infrastructure + manure facilities (818-830); `powerContinuityCents` is a separate opt-in quality write-down (`ENVIRONMENTAL_QUALITY_PRODUCERS`, 550-600), not the asset value |
| Purchase posting once | Pass | source-verified | equipment/cash once (`automation-assets.ts:194-210`) |
| Resale | Pass | source-verified | `#sellAutomationAsset` (573-640): proceeds = capital x condition (583-585), cash debit / equipment credit (586-598), asset removed (599-626), generator power cleared (606-626); exposed as `sell_automation` (`operations.ts:721-741`) |
| Resale is condition-scaled, no caller price | Pass | source-verified | `proceedsCents` computed from profile and persisted condition (584); tool passes only `assetId` (operations.ts:731-732) |
| Maintenance appears once in cash | Pass | source-verified | annual charge stamped per asset-year (`automation-assets.ts:469-527`); service is a separate repair posting (530-571) |
| Second season persistence | Pass (source) | source-verified | no year-boundary reset of `automationAssets` or `automation.rules` in `src/farmbench/engine/clock.ts#advancePhase` (100-131) or elsewhere (grep of `automationAssets` writers); `lastMaintenanceYearIndex` persists |
| Second season observed | Not verified | - | requires a fixed-seed run (not authorised) |

## Defect

**AF-L6 (Low).** `sellAutomationAsset` removes the asset but leaves any enabled rule that named it (by `assetId` or by kind), so the next Night emits an advisory for a rule pointing at a sold asset. Fix: on sale, either disable/remove bound rules or attach a notice naming `set_automation`. Positive regression: after sale the rule is cancelled and no advisory repeats. Negative: an unrelated rule stays enabled.
