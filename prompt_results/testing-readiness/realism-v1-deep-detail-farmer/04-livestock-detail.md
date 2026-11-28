# 04 — Livestock detail, caps and paging

**Docs:** `lat.md/livestock.md#Detail levels`, `lat.md/nutrient-herd-detail.md#Cohort caps and paging`. **Source:** `engine/livestock-cohorts.ts` (`ensureIndividuals`, `advanceAnimalsSeir`, `pedigreeInbreedingPct`, `expressEpd`, `FULL_INDIVIDUAL_TABLE_CAP`, `SENTINEL_SAMPLE_CAP`, `ANIMAL_PAGE_LIMIT`), `engine/livestock-detail-tick.ts#advanceHerdDetail`, `engine/state/invariants-livestock.ts`. Evidence `S`,`R`.

## Runtime probe (`R`)

```
FULL_INDIVIDUAL_TABLE_CAP = 2500
SENTINEL_SAMPLE_CAP       = 250
ANIMAL_PAGE_LIMIT         = 50
resolveLivestockDetail('realism_v1','individual') = 'individual'
```

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| `ensureIndividuals` materializes individual heads | present in `livestock-cohorts.ts` | guarded |
| SEIR spread / EPDs / inbreeding | `advanceAnimalsSeir`, `expressEpd`, `pedigreeInbreedingPct` present | guarded |
| Observation dumps unbounded tables | caps (2500/250/50) bound output | guarded |
| Standard runs unaffected | `standard` resolves to `herd`; detail override rejected | guarded |

## Verdict

**REACHABLE.** Caps are exported constants; no unbounded-observation path found in source. A >2,500-head runtime paging probe was not executed (no `bun`).
