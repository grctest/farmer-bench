# Stage 5: Sufficiency

## Verdict

**Partially functional.** phQualityFactor and nutrientSufficiency feed agronomy growth/yield; pH change reaches persisted soil and production, not only a recommendation.

## Public surface and trace

- **Public tool / action:** get_nutrient_status, get_field_status, createAgronomySystem reads
- **Exact schema / aliases:** Read-only.
- **Registration & availability predicate:** observe registries.
- **Handler:** agronomy.ts:1510 phQualityFactor; crop-nutrients.ts:269 nutrientSufficiency.
- **Engine mutation:** None at read; growth model consumes factors.
- **Scheduler / Night caller:** Agronomy ticks.
- **Persisted state & invariants:** field.soil ph.
- **Observation / alert:** sufficiency in status.
- **Ledger / NAV settlement:** Yield at harvest.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Read tools (source-verified). |
| Reachable | Field state (source-verified). |
| Executed | N/A. |
| Effective | pH change affects production (source-verified). |
| Observable | Status (source-verified). |
| Settled | Yield settlement (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| phQualityFactor consumed in agronomy | source-verified | agronomy.ts:1510 |
| nutrientSufficiency consumed in nutrient-demand | source-verified | nutrient-demand.ts:738 |
| soilGradingQualityFactor separates class/pH/staleness/compaction | source-verified | soil-grading.ts:437-461 |

## Notes

No additional stage-specific notes.
