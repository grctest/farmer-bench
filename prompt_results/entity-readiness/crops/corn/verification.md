# Verification - corn entity-readiness audit

## Method

Source-first audit of the current tree at `/workspace/farmer-bench`. No `plans/` or `deferred/` documents were read to establish status. Design intent came from the non-test `lat.md/` documents named by the prompt (`crops.md`, `crop-operations.md`, `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `invariants.md`, `state-model.md`) and the source was treated as truth.

The `lat` CLI is not installed in this environment, so semantic search via `lat search` was unavailable. Every named symbol in the prompt was instead resolved by direct repository search (`grep`) and by reading the owning file around the hit. Where a prompt citation had moved, the concept was searched under its new name before being called missing.

## What was read

- Prompt: `prompts/plan-prompt/crops-01-corn.md` (all 104 lines).
- Design docs: the non-test `lat.md/` files listed above (direct reads).
- Catalog data: `src/farmbench/catalog/data/crops/corn.json`, `corn_early.json`, `grain-handling.json`, `markets/markets.json`, `products/seed.json`, `products/fertilizer.json`, `equipment.json`, `varieties/varieties.json`, `certifications/certifications.json`.
- Engine source (read around the cited symbols, not necessarily every line): `agronomy.ts`, `phenology.ts`, `timing-curves.ts`, `yield.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`, `fertilizer.ts`, `soil.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-operations.ts`, `crop-interventions.ts`, `crop-zones.ts`, `harvest.ts`, `harvest-moisture.ts`, `drying.ts`, `crop-quality.ts`, `storage-logistics.ts`, `market-sale-paths.ts`, `markets.ts`, `elevator.ts`, `specialty-contracts.ts`, `machinery.ts`, `machinery-system.ts`, `market-system.ts`, `scoring.ts`, `ledger.ts`, `tick.ts`, `state/invariants.ts`, `state/invariants-extra.ts`.
- Tool plumbing: `tools/registry.ts`, `tools/registry/field-work.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/market-channels.ts`, `tools/registry/markets.ts`, `tools/registry/markets-specialty.ts`, `tools/registry/observability.ts`, `tools/registry/storage.ts`, `tools/registry/community.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-order-harvest.ts`, `tools/registry-work-orders.ts`, `tools/input-schema-fallbacks.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`.
- Opening frame: `src/farmbench/engine/scenario.ts` (opening state construction, starting fleet and inventory).
- Existing deliverable in the output directory (older partial `README.md`/`verification.md`) was read and then overwritten; its one finding (`applyCombineLoss` missing) is now stale and re-checked under "prior-audit items".

## Evidence classes used

- **source-verified** - the symbol and its production caller were read in the current tree during this session. Every "Wired" verdict in the stage matrices is of this class.
- **committed-artifact** - values read from checked-in catalog JSON (`corn.json`, `grain-handling.json`, `markets.json`, `equipment.json`, etc.). These are dated evidence that the data exists, not proof that today's code consumes it identically; consumption is separated as source-verified.
- **runtime-probed** - **none**. No test, dispatcher call, model provider or game run was executed.
- **historical** - used only for prior-audit item status, never for current status.

## Claims not verified

- Any 365-day runtime outcome, profit/loss, or terminal NAV for corn.
- A second-season run proving continuous-corn, rotation and pathogen memory are durable in practice.
- Actual dispatch of a work order through activation to completion (the wiring was read, not executed).
- Realised corn yield, spoilage and sale receipts under a fixed seed.
- Magnitudes labelled provisional (calendar windows, GDD target, yield ceiling, economics, N reference, soil multipliers, storage/spoilage rates, drying fees, premiums) - these are catalog estimates with `confidence: low`, not calibrated results.
- Whether `sell_spot`'s full ranking and delivery path succeeds for every opening seed; only the gates and settlement functions were read.

## Runtime probes not performed

No `bun test`, no full check chain, no `bun run reference:year`, no dispatcher probe and no live model provider were run, per the audit constraints and because no operator authorisation was given. Runtime behaviour is therefore marked **not re-probed** throughout. The stage verdicts in this audit mean "the loop is wired in source", never "the loop was observed to run".

## Prior-audit items checked and their status

| Prior item | Status in current source |
|---|---|
| `applyCombineLoss` missing (older corn audit CR-F01) | **Resolved** - defined at `src/farmbench/engine/machinery-system.ts:1449`, called at `:669`; harvest lot stamped `combineLossApplied: true` at `crop-completion-harvest.ts:1324` |
| Advisory-only legacy stress helper | **Resolved for `waterStressKyDiagnostics`** - called from `observe-alerts.ts:1472`, `observe-views.ts:2441`, `observability.ts:906`. The legacy `waterStressFactor` stays advisory by explicit label (`yield.ts:88-99`) |
| Caller-controlled sale pricing | **Resolved** per current source - `settledLotPriceCents` (`market-sale-paths.ts:474`) is the settlement choke point at every outlet read |
| `MULCH_BONUS_CROPS` location | **Confirmed** - `timing-curves.ts:1141`, consumed at `crop-completion.ts:980,1047` |
| Grain handling resolves corn_early to corn | **Confirmed** - `drying.ts#grainHandlingCropIdFor`; `elevator.ts:483-486` |
| CR-08 (published magnitudes `confidence: low`) | **Still open** - `corn.json:73-102` |

## Uncertainty and reproducibility notes

- Line numbers are from the tree at audit time and may drift after edits; symbols are the durable reference.
- The catalog versus engine variety split (CR-F02) is the only place where two sources deliberately use the same id for different crops; it was verified by reading both registries.
- No run was executed, so nothing in this audit depends on a seed. The fixed frame recorded for a future run is ruleset `realism_v1`, 365-day horizon, canonical opening, standard difficulty; a probe would need an explicit seed and operator authorisation.

## Enhancement pass

Re-verification against the current tree on 2026-12-08. No runtime probe was authorised or performed; runtime behaviour remains "not re-probed".

- **What was re-verified:** all five findings. `greenSnapFactor` still has no production caller (`timing-curves.ts:266`; calibration script only at `scripts/calibration-report.ts:79,628`); the two variety registries still disagree and `get_crop_guide` still lists only engine varieties (`varieties.ts:30-74`, `varieties.json:5-23`, `observability.ts:1767`); `moistureDiscountCents` is still a preview consumed only by report/view paths (`harvest.ts:300`, `observe-views.ts:853`, `logistics.ts:2081`, `observability.ts:1930`, elevator settlement at `elevator.ts:636`); test weight still derives 54-60 from a 56 midpoint (`crop-quality.ts:2698-2748`); the final-stand fraction is still canola-only (`crop-completion.ts:1006-1010`). Prior items: `applyCombineLoss` exists (`machinery-system.ts:1449`, called `:669`), `waterStressKyDiagnostics` reaches observation/view/tool (`observe-alerts.ts:1472`, `observe-views.ts:2441`, `observability.ts:906`), and CR-08 provenance is still `low` (`corn.json:76-100`).
- **What could not be re-verified:** any runtime outcome; no dispatcher probe was authorised.
- **Queries used:** `grep greenSnapFactor`, `grep moistureDiscountCents`, `grep finalStandFraction|typical_final_stand_fraction`, `grep grainTestWeightBand`, `grep varietiesForCrop|rankVarietiesCanonical`, `grep applyCombineLoss`, `grep waterStressKyDiagnostics`, and direct reads around each hit (`timing-curves.ts:250-284`, `crop-quality.ts:2660-2749`, `crop-completion.ts:995-1056`, `observability.ts:1700-1779`, `harvest.ts`/`elevator.ts` moisture hits).
- **Evidence classes:** source-verified for every disposition; committed-artifact where catalog JSON was read; none runtime-probed.
