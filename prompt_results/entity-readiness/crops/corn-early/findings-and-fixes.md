# Findings and fixes — corn early hybrid (re-run 3)

All findings were re-derived from the current `src/` tree. Evidence classes: **source-verified** = direct read of current symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated file, not runtime proof; **historical** = prior-report pointer only; **runtime-probed** = fixed-seed dispatcher probe (none run). No runtime success is claimed.

## Current findings

| ID | Severity | Stages | Finding |
|---|---|---|---|
| CE-02 | Medium | 1, 6 | Early hybrid inherits full-season corn planting slopes instead of its own earlier optimum. |
| CE-03 | Medium | 6, 12 | Provisional RMA profile contradicts the prompt's "explicitly non-RMA" claim. |
| CE-04 | Low | 1 | −8-day maturity claim is a catalog GDD delta, not an RM-day field. |
| CE-05 | Low | 1 | Published magnitudes carry `confidence: low` provenance. |

### CE-02 — Inherited full-season corn planting slopes (Medium)

**Evidence (source-verified).** `PLANTING_SLOPES` has no `corn_early` key (`timing-curves.ts:36-42`); `TIMING_CROP_ALIASES.corn_early='corn'` (:183-185) routes it to optimum day 121 with 0.004/0.009 per-day losses. The catalog optimum is Apr 15–May 5 (midpoint ~day 115) in `catalog/data/crops/corn_early.json:22-31`. **source-verified**.

**Fix (exact file/symbol).** Add a distinct `corn_early` row to `PLANTING_SLOPES` at the catalog optimum midpoint with a steeper late penalty; keep `TIMING_CROP_ALIASES` only for genuinely shared curves.

**Positive regression scenario.** Planting at the catalog optimum yields the highest factor for the hybrid, not for full-season corn.

**Negative regression scenario.** Planting 10 days late is penalised more than 10 days early for `corn_early`.

### CE-03 — Provisional RMA profile contradicts the "non-RMA" claim (Medium)

**Evidence (source-verified).** `calibrated-finance.ts#RMA_CROP_PROFILES.corn_early:148-160` exists with `finalPlantingDay:155`, APH 187.2 and prevented-planting factor 0.55 described as a "provisional alias profile". `FINAL_PLANTING_DAYS` merges RMA profiles (`timing-curves.ts:931-940`), so coverage is available — contradicting the prompt's "explicitly non-RMA" claim. **source-verified**.

**Fix (exact file/symbol).** Update the design/prompt text to say "provisional RMA alias profile" rather than "explicitly non-RMA", or remove the alias if non-RMA is intended (`calibrated-finance.ts:148-160`, `timing-curves.ts:931-940`).

**Positive regression scenario.** A timely prevented-planting claim on `corn_early` resolves against day 155.

**Negative regression scenario.** Planting after day 155 yields `void_uninsured` unless overridden (`timing-curves.ts:969-979`).

### CE-04 — −8-day maturity claim is a catalog GDD delta (Low)

**Evidence (source-verified).** `corn_early_95rm.relativeMaturityDays=92` vs `corn-95rm=95` (a −3-day variety delta); catalog GDD 1,250 vs 1,425 (−175) and variety GDD 1,150 vs 1,250 (`varieties.ts:32-51`, `corn_early.json:4-9`). Yield 0.96, disease 0.55 and cost 9,408/9,800 (−4%) are present. **source-verified**.

**Fix (exact file/symbol).** Publish the maturity advantage as the 175 °C-day catalog delta (and −3 RM-day variety delta), or add a dedicated `maturityDaysEarlier:8` field.

**Positive regression scenario.** `get_crop_guide` reports both the GDD delta and the RM delta without conflating them.

**Negative regression scenario.** A test asserting `relativeMaturityDays` is 87 for the hybrid fails against current data.

### CE-05 — Published magnitudes carry `confidence: low` provenance (Low)

**Evidence (source-verified).** `catalog/data/crops/corn_early.json:73-102` marks calendar/GDD/seeding/economics as `estimate` or `fs25_reference` with `confidence: low`. **source-verified**.

**Fix (exact file/symbol).** Keep provenance surfaced in `get_crop_guide`; do not present these magnitudes as calibrated local measurements.

**Positive regression scenario.** `get_crop_guide` returns the provenance band alongside the number.

**Negative regression scenario.** A test treating the ceiling or price as calibrated fails against the published metadata.

## Now-fixed / resolved items (no longer reproduce on current source)

### CE-01 — Catalog `storage_sensitive` flag ignored by the engine mirror — FIXED (High)

**Evidence (source-verified).** `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS:250-261` now includes `corn_early`; `parseCropCatalog` enforces the mirror at `:133-140`; `crop-quality.ts:1201,1227` and `market-system.ts:132,424` apply the multiplier. The stale High finding no longer reproduces and is retained as a labelled now-fixed item.

### Alias mechanics re-verified as functional

- **Grain-handling profile resolves to `corn`** (`postharvest.ts:167`, `crop-completion.ts:374,425`); no missing-profile default.
- **`MULCH_BONUS_CROPS` includes `corn_early` and is consumed** (`timing-curves.ts:1074`, `crop-completion.ts:894`).
- **Every outlet calls `settledLotPriceCents`** (`market-sale-paths.ts:205`); caller-controlled pricing fixed.
- **1,250 GDD, 195 bu/ac ceiling, 150 lb/ac N, −4% seed premium, 0.96 yield and 0.55 disease** are present in `corn_early.json`/`varieties.ts` and reach the live crop path.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks. Seeds 1-3 are referenced only via committed baseline artifacts and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
