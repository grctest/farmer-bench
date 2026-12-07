# Stage 7 - Interaction with the enterprise it serves

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Scoping | `autoScraping` targets herds with `manureKg > 0`, optionally one linked herd | source-verified |
| Control Night | no asset/no power -> no state change (advisory/power paths) | source-verified |
| Downstream read | the persisted delta is a lower `manureKg`, read by storage/application tools - but it is a loss, not a service (AS-F01) | source-verified |
| Silent disservice | a failed/unpowered scraper leaves manure on the herd, which is the safe default | source-verified |

## Findings

- AS-F01 is the material issue: the downstream read sees less manure, not a cleaner pen.
