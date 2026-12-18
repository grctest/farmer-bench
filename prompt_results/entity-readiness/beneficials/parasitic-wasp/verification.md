# Verification - parasitic wasp

## Fixed scenario

- Seed: `wasp-audit-2026` (chosen for this audit; not run).
- Ruleset: standard catalog ruleset (`configId: 'standard'`, default run config; realism mode default with zones/grid per `SPATIAL_DEFAULTS`).
- Opening: `buildStartingState(catalog)` - one 40-acre leased field `F-001` (two opening strip zones, no crop stand), 10,000,000¢ cash, standard fleet/structures/inventory (`src/farmbench/engine/scenario.ts` 540-799).
- Planned play: plant corn on `F-001` in the April 15-June 5 window, release `parasitic_wasp` in the emergence/vegetative rootworm window (also a second field without a release as control), harvest at maturity, sell.
- Horizon: 365 days / 1,460 ticks, one crop year on the March-to-February calendar (`src/farmbench/core/calendar.ts` 6-17).
- No runtime probe was performed. Every runtime behaviour is marked "not re-probed".

## Checked

- All non-test Markdown directly under `lat.md/` relevant to the entity (`precision-agronomy.md`, `crops.md`, `weather.md`, `enterprise-economics.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tools.md`, `tool-plumbing.md`, `invariants.md`, `state-model.md`, `simulation.md`, `scheduler.md`, `crop-operations.md`, `marketing-channels.md`), plus root `README.md` and `CHANGELOG.md`, and cross-document greps for every `beneficial`/`parasitic` mention.
- Current source: `src/farmbench/engine/beneficials.ts` (all 379 lines), `agronomy.ts` (`fieldPestSuppression`, `fieldPestQuality`, `pestPressureComponents`, the field loop), `pests.ts` (`PEST_PROFILES`, `profileForCropState`, `pestProfileIdsForPressure`, `pestQuality`, `pestQualityFloor`), `phenology.ts` (`advanceCropStandTick`, `dailyQualityProduct`, `CROP_STRESS_WEIGHTS`, `seasonQualityIndex`), `yield.ts` (`biologicalYield`), `crop-completion-harvest.ts` (harvest settlement), `crop-quality.ts` (`grainTestWeightBand`, `topGradeFloorForCrop`), `harvest.ts` (`harvestGrade`), `scoring.ts` (`collectRawSums`), `tick.ts` (`runTick`), `clock.ts`, `input-market.ts` (`placeInputOrder`, `deliverDueInputOrders`, `consumeSeedInventoryForPlantOrder`), `crop-operations.ts` (spray kill), `observe.ts`/`observe-alerts.ts`/`observe-views.ts` (beneficial catalogue, field view, expiry alert), `state/field-state.ts`, `state/invariants.ts`, `state/invariants-extra.ts`, `persistence/run-store.ts` + `persistence/snapshot-storage.ts` (state_json snapshots).
- Tool surface: `src/farmbench/tools/registry/field-work.ts` (`release_beneficials`, `scout_field`), `registry.ts` (`TOOL_REGISTRY`, `availableToolsForState`, `exportToolSchemas`, `REQUIRED_TOOL_ARGS`), `registry-types.ts` (`normalizeToolArgKeys`, `isToolAvailableInPhase`, `TOOL_ARG_ALIASES`), `runner/dispatcher.ts` (`invokeToolCore`), `runner/tool-validation.ts` (`validateToolArgs`), `tools/tool-codes.ts` (result-code registration), `tools/input-schema-fallbacks.ts`.
- Catalog: `catalog/data/products/bee_supply.json` (the four beneficial rows), `catalog/data/products/manifest.json` (supplier categories), `catalog/data/crops/corn.json`, `catalog/data/grain-handling.json` (corn profile), `catalog/provisional.ts`, `catalog/source-register.ts`.
- Committed tests read (not run): `tests/beneficial-release.test.ts`, `tests/unit/biofixes-beneficials.test.ts`, `tests/unit/engine/beneficial-window.test.ts`, `tests/unit/engine/beneficial-expiry-alert.test.ts`, `tests/unit/midfixes-rest-beneficials.test.ts`, `tests/unit/final-pest-economy.test.ts`, `tests/unit/engine/v3-owner-wave-fixes.test.ts`, `tests/apiary-economics.test.ts`, and the parasitic-wasp e2e spec header (`ux_playwright/specs/plan-prompt/beneficial-03-parasitic-wasp.e2e.ts`).
- Prior reports consulted only after forming findings: the previous `prompt_results/entity-readiness/beneficials/parasitic-wasp/` pack (3 findings) and the e2e spec's historical results block (`PW-01..PW-05`). Mapping is in `findings-and-fixes.md`.

## Not checked

- No `bun test`, no golden tests, no full check chain (operator forbids it).
- No live model provider.
- No dispatcher probe, scripted run or fixed-seed 365-day run (no authorization).
- Harvest-level realized yield, actual pest pressure values, the cap at runtime, duplicate codes and second-season persistence remain unproven at runtime.

## Evidence counts

| Class | Count of material claims |
|---|---|
| source-verified | 60+ (all stage matrices and traces) |
| committed-artifact | 6 (per-acre basis test, 25-day window test, expiry alert test, provenance tests, pest-specific test, prior historical results) |
| runtime-probed | 0 |
| historical | prior BEN-P1..P3 and PW-01..PW-05 claims; re-checked in `findings-and-fixes.md` |

## Confidence

- Identity, registration, cost, cap, ledger, suppression seam, observation and invariants: high (direct source read).
- Magnitude of the economic effect: medium-high (source-derived bounds; not a simulated year).
- Any runtime success claim: none is made.

## Deliverables

`README.md`, `stage-01-identity-profile.md` ... `stage-08-profit-invariants.md`, `findings-and-fixes.md`, `verification.md`.
