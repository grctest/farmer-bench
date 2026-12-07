# Findings and fixes - auto scraper

No runtime probe was run.

| ID | Severity | One line |
|---|---|---|
| AS-F01 | High | The scraper multiplies manure by 0.6 (destroying 40% of nutrient value) with no hygiene, health or storage benefit |
| AS-F02 | Low | Prompt's "test-only callers" suspicion refuted (no fix) |

## AS-F01 - Effect is a cost, not a benefit (High)

- Where: `src/farmbench/engine/automation-effects.ts#autoScraping`.
- Impact: manure is a nutrient asset (2c/kg, land-applicable); the Night handling wage is per head so removal saves nothing; no pen-cleanliness or welfare variable is changed. The agent pays 4,000,000c + 240,000c/yr for a nightly loss.
- Fix: transfer the removed share to manure storage/pasture credit (mass conserved) and add a persisted pen-condition benefit read by welfare/health; or document an intended environmental loss and remove the "benefit" framing.
- Positive regression: scraper on -> manure store increases by the removed kilograms and welfare improves; total manure mass conserved.
- Negative regression: scraper off -> manure stays on the herd with the same handling charge.
