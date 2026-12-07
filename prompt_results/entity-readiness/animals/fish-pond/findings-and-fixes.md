# Findings and fixes - fish pond

No runtime probe was run.

| ID | Severity | One line |
|---|---|---|
| FP-F04 | Medium | Water-shortfall and feed-quality consequences reach mortality/growth only through unverified fields |
| FP-F01 | Low | Pond season start/end values not re-read, so 120-day-window feasibility is not concluded |
| FP-F03 | Low | Post-harvest residue/nutrient path not established from source |

## FP-F04 - Consequence depth (Medium)

- Where: `src/farmbench/engine/animal-enterprises.ts` aquaculture Night/update helpers.
- Fix: trace and, if missing, add explicit pond-health and weight terms from water/feed state; add an invariant that fish count never exceeds stocked capacity.
- Positive regression: low water or overfeeding lowers survivors/weight at harvest.
- Negative regression: adequate water and feed reach the 1.5 lb target.

## FP-F01 - Season length (Low)

- Where: `POND_SEASON_START_DAY`/`POND_SEASON_END_DAY`.
- Fix: read the constants and assert `end - start >= FISH_GROWTH_DAYS`; if shorter, raise a finding.
- Positive regression: a season at least 120 days admits a full grow-out.
- Negative regression: out-of-season harvest is refused.

## FP-F03 - Residues (Low)

- Where: pond aftermath helpers.
- Fix: document the safe exclusion or add a nutrient credit with once-only accounting.
- Positive regression: residues are either credited once or charged as disposal.
- Negative regression: no double credit.
