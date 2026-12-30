# 05 — Sufficiency

Trace how soil pH becomes nutrient quality and yield, and whether the pH change
is persisted truth rather than a recommendation echo.

## Public surface traced

| Item | Exact value |
|---|---|
| Read tools | `get_nutrient_status` (observe, order 1.93, `*`, read-only), `get_field_status` (order 1.5), `get_soil_report` / `get_soil_status` |
| Engine path | `soil.ts#phQualityFactor(ph)` → `agronomy.ts#createAgronomySystem` daily quality → `phenology.ts#dailyQualityProduct` → `yield.ts#biologicalYield` → `crop-completion-harvest.ts` grading/`soilGradingQualityFactor` |
| Per-tick caller | `src/farmbench/engine/agronomy.ts` field loop: `nutrientQuality: cropNutrients.nutrientQuality * phQualityFactor(cropNutrients.soil.ph)`; zone loop: `nutrientQuality: phQualityFactor(zoneSoil.ph)` (line ~2343) |
| Harvest caller | `src/farmbench/engine/crop-completion-harvest.ts` `soilGradingQualityFactor({... lime: limeStaleStatus(...)})` → multiplies `settledValueFactor` |
| Persisted state | `field.soil.ph`, `field.zoneSoils[zoneId].ph`, `field.cropStand.cumulativeQuality`, `field.lime` |
| Invariants | `assertStateInvariants` (no pH-specific invariant) |
| Observation | `get_nutrient_status.sufficiency` from `nutrientSufficiencyBand(...)` with `phQuality`; `get_field_status.soil.ph`; `get_soil_report.lime` staleness |
| Ledger / NAV | none directly (yield and harvest value carry it) |
| Evidence | `source-verified` |

## Exact quality channel

- `phQualityFactor(ph)` (`src/farmbench/engine/soil.ts`): returns 1 inside
  `PH_OPTIMAL_BAND = {min: 6, max: 7}`; linear drop of 0.3 per pH unit outside,
  floored at 0.7 (so pH 5.0 or 8.0 → 0.7). It is a monotone channel in
  `nutrientQuality`.
- There is **no double application**: `crop-nutrients.ts#applyCropNutrientUptake`
  returns `nutrientQuality` from Liebig nutrient sufficiency only; `agronomy.ts`
  multiplies by `phQualityFactor` once. The zone path applies it once to the
  zone's own soil.
- The soil-class ceiling is a separate channel:
  `soilClassYieldMultiplier` multiplies `yieldPotential` at planting
  (`crop-completion.ts`, `soilClassYieldMultiplier(field.soilClass)`) and is
  not combined with `phQualityFactor`. Liming cannot raise a class-B 0.85
  ceiling; it only lifts pH sufficiency below 6.0.
- `soilGradingQualityFactor` also carries a separate stale-lime factor
  (`limeStalenessYieldFactor` = 0.97 when `ceilingDragRetained`) and compaction
  / stone / rooting, applied at harvest settlement via `gradingFactor`.
- `applyLime` response: `shift = min(1, tonsPerAcre / 2)`,
  `ph += (6.8 - ph) * shift`, capped at 8.5. A surface pass (incorporation
  false) credits 30% of the rate. For a zone-scoped order the engine scales by
  `order.acres / field.acres`.

## Observed gap (read truth vs applied truth)

- Zoned lime writes `field.zoneSoils[zone.id].ph` via `writeZonePlots`; the
  agronomy zone loop reads `field.zoneSoils?.[zone.id] ?? field.soil` (line
  ~2210) and applies `phQualityFactor(zoneSoil.ph)`.
- The field scalar `field.soil.ph` is **not** recomputed by the zoned path, and
  `get_field_status`/`get_nutrient_status` read the field scalar. After a zoned
  lime pass the agent sees the old field pH and `limeStatus: 'none'`, even
  though the zone quality uses the new pH. (`F-LP-04`)
- Opening pH is 6.5, so the starting `phQualityFactor` is 1.0 and there is no
  sufficiency headroom to recover. (See `07-profit.md`.)

## Gate results

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_nutrient_status` reads pH/sufficiency; agronomy + harvest consume pH |
| Reachable | Pass | daily agronomy always runs |
| Executed | Pass | `phQualityFactor` is wired into field and zone daily quality and harvest grading |
| Effective | Partial | zone pH changes quality and `field.zoneSoils`; the field-level observables do not update |
| Observable / recoverable | Partial | sufficiency read exists; per-zone pH hidden; stale-lime unreachable on default path |
| Settled / durable | Partial | soil pH persists in `zoneSoils`; no `field.lime` stamp |
| Repeatable / economical | Not established | pH headroom absent at opening |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| pH factor band/curve | source-verified | `src/farmbench/engine/soil.ts#PH_OPTIMAL_BAND`, `#phQualityFactor` |
| No double application | source-verified | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `src/farmbench/engine/agronomy.ts` field/zone quality lines |
| Class ceiling separate from pH | source-verified | `src/farmbench/engine/crop-completion.ts` (`soilClassYieldMultiplier` at planting), `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor` |
| Lime response curve / surface 30% | source-verified | `src/farmbench/engine/soil.ts#applyLime`, `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` |
| Zone pH feeds zone quality | source-verified | `src/farmbench/engine/agronomy.ts` (`zoneSoil = field.zoneSoils?.[zone.id] ?? field.soil`), `#phQualityFactor(zoneSoil.ph)` |
| Harvest stale-lime factor | source-verified | `src/farmbench/engine/crop-completion-harvest.ts` (`gradingFactor` → `settledValueFactor`) |
| Reads only expose field scalar pH | source-verified | `src/farmbench/tools/registry/observability.ts` (`get_field_status`, `get_nutrient_status`), `get_zone_detail` |
