# Stage 8 - Products and quality grading

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `harvestApiaryHoney`, honey sale outlets, `get_apiary_quality` | source-verified | pass |
| Reachable | Harvest requires evening phase and excludes colonies rented for pollination | source-verified | pass |
| Executed | `honeyGrade` assigns A/B/C/processing from moisture, purity, crystallization, residue, smoke taint | source-verified | pass |
| Effective | Multipliers 1 / 0.9 / 0.72 / 0.4 apply at sale outlets | source-verified (table) / not re-probed (outlets) | partial |
| Observable | Grade and issues published; buyer channel gate | source-verified | pass |
| Settled | One successful harvest per apiary day; partial harvests allowed at capacity | source-verified | pass |

**Verdict.** Partial: the grade authority is state-derived; the multiplier-to-cash link was not re-probed. Residue or >=25% smoke taint forces `processing`.
