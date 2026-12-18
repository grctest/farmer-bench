# Consequence audit — alfalfa

Scope: the `alfalfa` perennial forage stand (seed Aug 10–Sep 10, final planting day 250; 1,000 GDD per cut at 5/30 °C; catalog cuts in months 5, 6, 8, 9), the crop-scoped `forage_cutter`, the follower stand (+2% rotation quality), forage buyers and the hay store. Audited source-first against current `src/farmbench/**` and the current catalogs; prior `prompt_results/` were read only as historical leads.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3` declared by the prompt; **not executed** — no runtime was authorized) |
| Ruleset | `standard` per prompt default; current source resolves the sole ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | Standard opening: leased field `F-001`, 40 ac, two strip zones, 10,000,000¢ cash (`src/farmbench/engine/scenario.ts#buildStartingState`, `#STARTING_CASH_CENTS`) |
| Observability / livestock detail | `full` / `herd` (prompt defaults; source default livestock detail is `individual` via `#resolveLivestockDetail`) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for stand-age decline and year-boundary claims |
| Realism variant | `realism_v1` for zone/weather seams |
| Runtime probing | **Not re-probed.** No tests, lint, typecheck, `lat check`, full checks, dispatcher probe or live provider were run. |

Evidence classes: **source-verified** (read in `src/farmbench/**`), **committed-artifact** (catalog JSON / committed docs), **runtime-probed** (none in this audit), **historical** (prior `prompt_results/` only).

## Overall verdict

**Partially functional.**

The whole-field (`field.cropStand`) path implements a genuine perennial: planting applies `alfalfaEstablishmentFactor` and the final-planting void, harvest resets the stand for regrowth while incrementing `cutIndex`, stand age prices quality, `perennialStandValueCents` values it, and a 4-year life expires it. But the default opening field is zoned (`buildOpeningStripZonesForField` runs for every opening field, `SPATIAL_DEFAULTS.zonesEnabled = true`), and the zoned path diverges: zone stands receive an annual 1-cut valuation, lose their stand on the first harvest, never receive stand-age or rotation quality in their daily quality product (stand age still reaches the harvest grade overlay), and cannot be cut through `manage_forage`. No winterkill mechanic exists at all, so late seeding cannot produce the stand thinning the prompt centres on.

## Technical-support result

**Partially functional.**

- Implemented and reachable (whole-field path): establishment factor (`alfalfaEstablishmentFactor`), stand-age quality (`alfalfaStandAgeFactor` in `agronomy.ts`), perennial valuation (`perennialStandValueCents`), stand regrowth after harvest (`applyHarvestFieldChanges` perennial branch), 4-year stand expiry (`advanceFieldCrop`), hay curing/rain damage/combustion risk (`forage.ts`), wet-bale sale block (`forageLotSaleBlockReason`), forage storage spoilage (`advanceStoredCropQuality` forage branch), rotation +2% legacy (`rotationQualityCreditEligibleSuccessor`).
- Missing or broken: winterkill; zoned stand persistence; zoned alfalfa-specific establishment and harvest value factors; zoned stand NAV; zoned management quality; forage cutting of zoned stands; multi-cut forage enterprise; alfalfa hard refusal for a sample lot; unharvested carry-over marker; cut-window alerts.

## Economic result

**Partially functional.** The catalog prices alfalfa at 15,000¢/t (`alfalfa.json#base_price`) but the forage bale loop mints feed-value `hay` at a 18¢/kg nominal basis (18,000¢/t) and a 6,000 kg/ha yield (`FORAGE_CROPS.alfalfa`) against the catalog 6 t/ac ceiling, so the two production paths do not agree economically. Uncontracted harvest settles at `CONTRACT_FALLBACK_FACTOR` (0.8). The default run needs 4,700,000¢ of machinery (`forage_cutter` 1,200,000¢ + `baler_hay_equipment` 3,500,000¢) that the starting fleet lacks. No realized budget was computed because no runtime was authorized; all economics here are catalog/source-derived.

## Coverage caveats

- No seed 2/3 repeats and no 730-day run were executed (no runtime authorized); multi-year conclusions are source-derived.
- `lat.md` was read in this session across the required top-level docs; the two very large UI docs (`web-client.md`, `operator-dashboard.md`) were treated as out of scope for engine claims.
- Zoned versus whole-field conclusions are source-verified from the call sites in `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `crop-zone-commit.ts` and `crop-zones.ts`; dispatcher success is not asserted.
