# 60 Stage 3 — Grazing (`graze_cover_crop`, direct mutation)

Gate verdict: **Partial** (source-verified). Feed/reserve leg live; manure leg unit-broken (High).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `graze_cover_crop` `fieldId/field_id`, `herdId/herd_id`, `days` default 1 (engine integer 1–30) | order 152, `M/A/E`, `available: livestock>0`, prerequisite `livestock` | `grazeCoverCrop` → `coverPaddockFor` (year-aware elapsed rest) → `checkRotation` → `grazePaddock` | forage down to 800 kg/ha floor; herd feed+value up; soil N += manure×0.02; record appended (cap 8) | none (direct; no scheduler capacity) | `coverGrazingPaddock`, grazing/head records | rest/floor refusals with enabling tools | debit `labor`/credit `cash` = round(consumedKgHa×0.4)¢; feed valued at nominal ¢/kg | `tools/registry/intercropping.ts:49-84`; `engine/intercropping.ts#grazeCoverCrop:255`; `engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED:80(21d),#checkRotation:361,#grazePaddock:221,#restPaddockGrowth:298,#PARASITE_DECAY_PER_REST_DAY:92(0.95)` | source-verified | Partial |

Verified gates: 21-day rest (absolute-ordinal math), ruminant species set, herd>0, floor 800 kg/ha, record cap. Finding G60-1 (High): `manureKgHa = 12 × head × days` (:360) is computed from **requested** head-days, while consumed forage is capped (:337-340). Soil N (:378) and herd `manureKg += manureKgHa × areaHa` (:402) therefore grow with requested—not eaten—head-days, and the herd leg double-multiplies by hectares. A large herd × 30 d on a small field mints soil N far beyond the forage actually removed, at labor cost priced per kg/ha (:345, acres-independent — G60-4 Medium).
