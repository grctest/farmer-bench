# Audit pack — flower field zones (`flower_field_zones`)
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: F-07 — Cut lot IDs omit the cut ordinal; non-final cuts skip history and four-cut parity is unenf; F-08 — No flower-cut work-order operation or dedicated crew specialty binding [Medium]; F-11 — Flower zones fall back to generic 1200 GDD / 10 °C instead of published bloom targets [Med

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Overall verdict

**Partially functional**

## Technical support

The dated "no flower crops / no cut counter / no bunch lot" premise is **resolved**: `cut_flowers` and `sunflower_flowers` are in `CROP_IDS`, `FLOWER_CROP_IDS`, catalog JSON and seed/variety/market/equipment catalogs; per-zone `flowerCutting` cut counters increment on each cut; lot units are bunches with null test weight. Residual gaps: cut lot IDs omit the cut ordinal and non-final cuts skip history (F-07), there is no dedicated flower-cut work-order operation/crew binding (F-08), and flower zones use a generic 1200 °C-day / 10 °C fallback instead of published bloom targets (F-11). Repeat-cut parity is not enforced by the fan-out planner.

## Economic results

Not established. Bunch/stem units are distinct from bushels, and flower lots are priced through the flower contract and zone NAV; no fixed-seed 365-day season was re-probed, so no zone profitability is claimed.

## Persona / frame

AI agent growing flowers profitably on zoned fields: reads zones, plants both flower crops per zone, advances each zone through Celsius GDD to flowering, cuts every zone with a qualified cutter/crew, tracks a 1–4 cut counter, grades stems into unique bunch lots, observes per-zone weather, rolls up heterogeneity, carries rotation memory forward. No livestock/bees/orchard/greenhouse/processing simulation beyond zone dependencies.

## Entity identity

`flower_field_zones` — zoned fields for repeat-cut flowers, scoped to `cut_flowers` and `sunflower_flowers`.

## Stage index

- [Stage 01 — Identity, catalog and zone creation](stage-01-identity-catalog-and-zone-creation.md)
- [Stage 02 — Per-zone planting and identity](stage-02-per-zone-planting-and-identity.md)
- [Stage 03 — Per-zone GDD, maturity and repeat-cut parity](stage-03-per-zone-gdd-maturity-and-repeat-cut-parity.md)
- [Stage 04 — Zone weather, soil and trafficability](stage-04-zone-weather-soil-and-trafficability.md)
- [Stage 05 — Zone-scoped cut work orders](stage-05-zone-scoped-cut-work-orders.md)
- [Stage 06 — Bunch/stem units and the no-bushel-fallback rule](stage-06-bunch-stem-units-and-no-bushel-fallback.md)
- [Stage 07 — Per-zone quality and unique lot IDs](stage-07-per-zone-quality-and-unique-lot-ids.md)
- [Stage 08 — Heterogeneous-field rollup and observation](stage-08-heterogeneous-field-rollup-and-observation.md)
- [Stage 09 — Rotation memory and repeat seasons](stage-09-rotation-memory-and-repeat-seasons.md)
- [Stage 10 — Failure modes and recovery](stage-10-failure-modes-and-recovery.md)
- [Stage 11 — Profit, invariants and repeatability](stage-11-profit-invariants-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings summary

- **F-07 [High]** — Cut lot IDs omit the cut ordinal; non-final cuts skip history and four-cut parity is unenforced, so per-cut provenance is lost.
- **F-08 [Medium]** — No `cut_flowers` work-order operation or dedicated crew specialty binding.
- **F-11 [Medium]** — Flower zones fall back to generic 1200 °C-day / 10 °C bloom targets.

## Now-fixed vs dated audits

- FIXED: `cut_flowers`/`sunflower_flowers` resolve in `CROP_IDS`, `FLOWER_CROP_IDS` and catalog JSON.
- FIXED: Per-zone cut counters and increment-on-cut logic are live.
- FIXED: Bunch/stem units with null test weight; no bushel fallback on flower lots.
- FIXED: Zoned stands reach NAV through `zoneCropValues`; `zoneBriefingAlerts` is live.
- FIXED: Land-rights/lease/notice helpers cited in the older pack are live.

## Trace convention

`TOOL_REGISTRY` → provider-visible schemas → `availableToolsForState` → `invokeToolCore` (validation/normalization/idempotency) → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`.
