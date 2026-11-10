# 03_missing — Gap audit: fertilization, lime & manure

Companion to `03_fertilization_lime_manure.md`. Same method and verdict scale
as `01_missing_soil_tillage_field_prep.md`.

All Missing gaps from this audit are integrated (split-N stage acceptance with
ordering proof, manure/organic/legume credits in MRTN bands, N→fruit-set
coupling, mixing-pad spill path, setback/incorporation checks with escalation
— see CHANGELOG Unreleased). The partially supported items below describe
current behavior and remain accurate.

## Partially supported

- **P/K response.** Liebig `nutrientSufficiency` per nutrient
  (`engine/crop-nutrients.ts`) with a pH gate on all nutrients
  (`engine/agronomy.ts`, so lime-first ordering matters); published
  rate tables are explicitly deferred (`deferredNutrientGuidance`,
  `engine/nutrient-timing.ts`); the MRTN observe tool is advisory-only.
  Soil-test-then-rate works, but optimal-rate skill is blunted.
- **Manure timing/condition rules: flagged, never blocked.** Window, frozen
  soil and heavy-rain conditions are recorded with efficacy cuts and fines
  through the inspection lottery (`engine/compliance.ts`). Free will with
  priced cuts — by design.
- **NMP/MMP paperwork without teeth.** `file_report`, `get_nmp_status`,
  `get_mmp_status` exist (`tools/registry/compliance.ts`); NMP is $0
  voluntary with no threshold enforcement, MMP fees are provisional and
  simulation-only (`engine/manure-management.ts`). Records exist; nothing
  hangs on them.
- **Nutrient-vs-product confusion.** `fertilise_field` enforces nutrient-basis
  `rate_lb_ac` plus inventory, but there is no product↔nutrient conversion
  helper on the ticket — the "150 lb of what?" mistake stays committable,
  which is arguably correct for the benchmark.
