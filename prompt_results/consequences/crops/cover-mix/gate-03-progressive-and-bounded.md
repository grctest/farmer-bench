# Gate 3 — Progressive and bounded (cover mix)

Verdict: **Partial** (source-verified).

Bounded quantities that exist:

- Biomass is bounded by `COVER_MIX_FULL_BIOMASS_KG_HA = 6178` (`src/farmbench/engine/phenology.ts:511`) and the whole-field N credit is clamped by `biomassFraction = min(1, biomass/6178)` (`src/farmbench/engine/crop-operations.ts:1462-1472`).
- Weed seedbank is clamped 0..1 in `advanceWeedSeedbank` (`src/farmbench/engine/soil.ts:1249`): growth `+0.06/day` on escape, `-0.18` on control, `-0.05/day` with cover.
- Grazing is bounded by `MAX_GRAZING_RECORDS = 8`, the `800 kg/ha` floor and the `PADDOCK_REST_DAYS_REQUIRED` interval (`intercropping.ts:91-102`, `:288-343`).
- Service credit is once per field-year via the `(cover_mix, yearIndex)` history watermark and `serviceCreditPostedYearIndex` (`crop-operations.ts:1490-1553`; reader `scoring.ts:1187`).

Gaps:

- `terminateIntercrop` banks the flat `INTERCROP_PROFILES.cover_mix.nitrogenCreditKgHa = 43` kg/ha (`intercropping.ts:459`) with **no biomass factor**, so a late-seeded or grazed-down stand receives the same N as a full canopy. The quantity does not progress with biomass on this path.
- Nothing advances `weedSeedbank` when a cover is left to set seed or terminated late: the only cover-linked seedbank write is the `×0.85` suppression on whole-field termination (`crop-operations.ts:1502-1507`). There is no escape increment.
- Frost hardiness for `cover_mix` is `-8 °C` (`src/farmbench/engine/crop-kill-gates.ts:68`), a switch constant rather than a catalog/provisional disclosure.

Exact source symbols: `coverMixGddFraction`, `COVER_MIX_FULL_BIOMASS_KG_HA`, `terminateIntercrop`, `advanceWeedSeedbank`, `hardinessThresholdC`.
Evidence class: source-verified.
