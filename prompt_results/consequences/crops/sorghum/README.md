# Consequence audit — sorghum

Scope: the `sorghum` crop path and its corn/rotation comparisons. I read the catalog entry, the
explicit drought curve, the Night water-stress call site, the heat-dome rule and the storage and
settlement helpers in current source. Runtime behaviour was **not re-probed**.

## Run identity

- seed `1` (repeat seeds `2`, `3` not run), ruleset `standard`, opening scenario "standard diversified farm",
  observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`,
  stance `pragmatist`, horizon 365 days (730 for year-boundary claims), `realism_v1` for hot/dry and
  frost-tail seams.
- Evidence classes used: **source-verified** (file:line in current source), **committed-artifact**
  (catalog JSON), **historical** (prior audit text only as a lead). No **runtime-probed** claims.

## Overall verdict

**Partially functional -> Partially functional (unchanged).** Technical support: the explicit
drought curve, the 38 °C heat rule and the grain-handling profile are wired to live callers.
Economic result: the drought-hedge direction versus corn is provable from source arithmetic, but
the realised dollar outcome cannot be asserted without a dispatcher probe. Several consequence
gates (harvest, storage settlement, replay) were only partially traced in this pass.

Enhancement pass: 2 findings re-verified - 2 confirmed, 0 corrected, 0 invalidated, 1 new
(NEW-01, High: the "multi-day" heat dome kills sorghum after a single hot day,
`HEAT_DOME_REQUIRED_HOT_DAYS = 1`; canonical `heat-dome-extreme/H-01`). No runtime re-probe.

## Key source-verified anchors

- Catalog: `src/farmbench/catalog/data/crops/sorghum.json` (GDD 10/38/1300, plant May 15–Jul 5,
  opt May 25–Jun 20, harvest Sep 15–Oct 31, 110 bu/ac, 450¢/bu, N ref 100, flags
  `stubble_crop`/`storage_sensitive`, water peak `boot`).
- Explicit Ky: `WATER_STRESS_KY.sorghum = { overall: 0.65 }` at `src/farmbench/engine/yield.ts:207`,
  versus corn `{ overall: 1.3, VT_R1: 1.5 }` at `yield.ts:196`.
- Live consumer: `etDeficitYieldFactor` (`yield.ts:308`) via `etWaterQualityCounterfactual`
  (`src/farmbench/engine/agronomy.ts:202`) and `etWaterQualityFactor` (`agronomy.ts:166`), called from
  the Night agronomy pass at `agronomy.ts:1939`. The legacy `waterStressFactor` is advisory only
  (`src/farmbench/validity/authority-map.ts:136`).
- Heat: sorghum flowering-heat rule (38 °C) at `src/farmbench/engine/crop-zones.ts:1484`; heat-dome
  stand kill at `agronomy.ts:1903`.
- Grain handling: sorghum's own `grain` profile in `src/farmbench/catalog/data/grain-handling.json:115`,
  resolved by `grainHandlingCropIdFor` (`src/farmbench/engine/drying.ts:108`).
- Storage: `grainNightShrinkLoss` (`drying.ts:388`), `mycotoxinRiskIndex` (`drying.ts:918`).
- Settlement: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:474`),
  `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:916`).

## Technical vs economic

- Technical: **supported** for the drought/heat/handling core; **partial** for harvest-to-storage and
  replay paths.
- Economic: **plausible, not re-probed**. The explicit 0.65 curve is strictly flatter than corn's 1.3
  for any ET deficit, so the drought-hedge direction is source-derived; no cash outcome is asserted.

## Files

- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`
