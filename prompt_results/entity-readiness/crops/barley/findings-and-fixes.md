# Findings and fixes - barley

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| BA-01 | Low | Seed rate provenance is `fs25_reference`; it must not override the canonical population. | Keep `seed_rates` canonical and treat the fs25 value as display-only. | Positive: population equals the catalog rate. Negative: the fs25 number is not applied. |
| BA-02 | Medium | 0.85 final-stand fraction does not reach yield (`crop-completion.ts`). | Apply the stand fraction for barley or remove the field. | Positive: realised yield reflects stand. Negative: canola unchanged. |
| BA-03 | Medium | Malting grade is decided on the lot's moisture at the quality check with no post-drying re-check; a wet-at-harvest lot may be locked to feed. | Re-run `maltingBarleyQuality` after a moisture-removing dry batch, or document grade finality. | Positive: a dried lot can earn malting. Negative: a DON-tainted lot still cannot. |
| BA-04 | Low | Plan states an 11.5-13.5% malting moisture spec; source enforces only <=13.5%. | Reconcile the document with `maltingBarleyQuality`. | Positive: one published band. Negative: a 13% lot is still accepted. |
| BA-05 | Low | No fixed-seed barley economics lane. | Add one. | Positive: careful arm clears cost. Negative: neglect arm does not. |

## Not re-reported (resolved in current source)
Nitrogen-driven protein is wired (`barleyProteinPctFromNitrogen` feeds
`maltingBarleyQuality`); `publishedTestWeightBandForCrop` is exported.
