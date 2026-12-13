# Stage 10 - NAV, resale and repeatability

**Verdict: Fully functional at source; second season not runtime-verified.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Capital once in NAV | Pass | source-verified | `scoring.ts#automationCapitalCents` (373-385) in the `automation` bucket (936, 995, 1018, 1423); forced liquidation (1753-1756) |
| No double count | Pass | source-verified | structures bucket separate (818-830); power continuity is an opt-in quality write-down (550-600) |
| Purchase posting once | Pass | source-verified | `automation-assets.ts:194-210` |
| Resale | Pass | source-verified | `#sellAutomationAsset` (573-640); `sell_automation` tool (`operations.ts:721-741`); condition-scaled proceeds (583-585) |
| Maintenance once in cash | Pass | source-verified | year stamp (469-527); repair separate (530-571) |
| Second-season persistence | Pass (source) | source-verified | no year reset of assets/rules (`clock.ts#advancePhase` 100-131) |
| Second-season observed | Not verified | - | requires a fixed-seed run |

## Defect

**AS-L4 (Low).** A sold scraper leaves its enabled rule behind (`automation-assets.ts:573-640`). Fix: cancel/disable bound rules on sale. Positive regression: no repeated advisory after the sale. Negative: an unrelated rule stays enabled.
