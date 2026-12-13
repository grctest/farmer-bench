# Stage 10 - NAV, resale and repeatability

**Verdict: Fully functional at source; second season not runtime-verified.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Capital once in NAV | Pass | source-verified | `src/farmbench/engine/scoring.ts#automationCapitalCents` condition-scaled (373-385) in the `automation` bucket (936, 995, 1018, 1423); forced liquidation (1753-1756) |
| No double count | Pass | source-verified | structures bucket separately sums structures/infrastructure/manure facilities (818-830); `powerContinuityCents` is an opt-in quality write-down (550-600) |
| Purchase posting once | Pass | source-verified | `automation-assets.ts:194-210` |
| Resale | Pass | source-verified | `#sellAutomationAsset` (573-640) condition-scaled proceeds (583-585), cash/equipment posting (586-598), asset removed (599-626); `sell_automation` tool (`operations.ts:721-741`) |
| Annual maintenance once | Pass | source-verified | year stamp (`automation-assets.ts:469-527`) |
| Second-season persistence | Pass (source) | source-verified | no year reset of assets/rules (`src/farmbench/engine/clock.ts#advancePhase` 100-131; no automation reset writer found) |
| Second season observed | Not verified | - | needs a fixed-seed run |

## Defect

**RM-L5 (Low).** A sold milker leaves its enabled rule behind. Fix: cancel/disable bound rules on sale or attach a `set_automation` notice. Positive regression: no repeated advisory after the sale. Negative: an unrelated rule stays enabled.
