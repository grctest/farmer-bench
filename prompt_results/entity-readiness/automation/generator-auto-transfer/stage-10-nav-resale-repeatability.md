# Stage 10 - NAV, resale and repeatability

**Verdict: Fully functional at source; second season not runtime-verified.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Capital once in NAV | Pass | source-verified | `scoring.ts#automationCapitalCents` (373-385) in the `automation` bucket (936, 995, 1018, 1423); forced liquidation (1753-1756) |
| No double count with structures/power | Pass | source-verified | the generator's power seam is state fields, not a NAV bucket of its own; structures bucket separate (818-830); `powerContinuityCents` is an opt-in quality write-down (550-600) |
| Purchase posting once | Pass | source-verified | `automation-assets.ts:194-210` |
| Resale | Pass | source-verified | `#sellAutomationAsset` (573-640); for this kind it also clears `generatorKw`, `generatorFuelL` and `autoTransfer` (606-626), so no free backup remains; `sell_automation` tool (`operations.ts:721-741`) |
| Maintenance once in cash | Pass | source-verified | year stamp (469-527); repair separate (530-571) |
| Second-season persistence | Pass (source) | source-verified | no year reset of assets/rules (`clock.ts#advancePhase` 100-131) |
| Second season observed | Not verified | - | requires a fixed-seed run |

## Defect

**GN-L5 (Low).** Sale leaves the enabled rule pointing at the removed asset. Fix: cancel/disable bound rules on sale. Positive regression: no repeated advisory after the sale. Negative: an unrelated rule stays enabled.
