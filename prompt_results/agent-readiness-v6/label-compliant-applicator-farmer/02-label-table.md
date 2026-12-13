# Stage 2 - Label table

Source-only: no probe. Claims **source-verified**.

| Check | Source-verified behaviour |
| --- | --- |
| Catalog coverage | All five catalog `crop_protection` SKUs (`fungicide-blight`, `fungicide-generic`, `herbicide-broadleaf`, `herbicide-grass`, `insecticide-generic`) have an entry in `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` - checked by comparing the product manifest ids with the table keys. No extra table-only id exists. |
| Coherence | Each entry carries rate, wind cap, bloom restriction, PHI, rainfast, buffer, stage cut-off, plant-back, annual cap, and optional temperature/crop/stage-window data. `potato` is the only crop-scoped label (`fungicide-blight`). |
| Full product label | `protectionProductLabel` maps the entry to `ProductLabel` and supplies the shared `reiHours` (12). |
| Descriptive catalog notes cannot override rules | The label table is engine code; the catalog note is not read by the gate. `spray_field` requires a catalog product in category `crop_protection` priced per L, then reads the engine table. |
| Read tool | `get_crop_protection_label` (`w3-read-tools.ts`) publishes the table, `CROP_STAGE_LADDER` and `REI_OVERRIDE_MODES`; read-only. |
| Unlabelled product | `applySprayLabelChecks` warns `UNLABELLED_PRODUCT`; `checkZoneSprayBlocks` returns a `CROP_UNLABELED` block. |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective pass, Observable pass, Settled n/a, Repeatable pass.

Stage verdict: **fully functional** with two Low drifts: `maxRateLbPerAcre` holds an L/ac value (LA-6) and REI is a hardcoded 12 h for every product (LA-7).
