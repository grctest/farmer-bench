# 04 — Livestock detail levels, caps, and paging

**Result: REACHABLE. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/livestock.md#Detail levels`, `lat.md/nutrient-herd-detail.md#Cohort and animal limits`: individual/cohort detail is capped and observation never dumps unbounded tables.

## Observed implementation

- `src/farmbench/engine/livestock-cohorts.ts:62` — `FULL_INDIVIDUAL_TABLE_CAP = 2_500`; `:64` `SENTINEL_SAMPLE_CAP = 250`; `:68` `ANIMAL_PAGE_LIMIT = 50`.
- `src/farmbench/engine/livestock-cohorts.ts:229-266` — `ensureIndividuals` materialises full individuals up to `FULL_INDIVIDUAL_TABLE_CAP`, and above it emits at most `SENTINEL_SAMPLE_CAP` sentinels (`:262-266`).
- `src/farmbench/engine/livestock-cohorts.ts:523` — `advanceAnimalsSeir`; `:902` `pedigreeInbreedingPct`; `:906` `expressEpd` (also `:1253`).
- `src/farmbench/engine/livestock-detail-tick.ts:107` — `advanceHerdDetail`; `src/farmbench/engine/state/invariants-livestock.ts` present.
- `src/farmbench/engine/observe.ts` does not contain the cap constants (they are owned by `livestock-cohorts.ts`), so paging is enforced at the cohort layer before observation.

## Assessment

All caps and detail functions cited by the prompt exist in the cited file. No runtime probe confirmed that an observation of a >2,500-head herd stays bounded to the sentinel sample and one 50-row page.
