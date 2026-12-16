# Findings and fixes

## FF-1 (Medium) — No flower-specific NAV line (prior FF-05)

- **Where:** `src/farmbench/engine/state/nav.ts#detailedNavSync`; `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- **Why:** flower inventory and growing stands are valued through the generic inventory and growing-crop buckets; there is no flower bucket or readout.
- **Effect:** the enterprise's assets are scored, but an agent or report cannot see flower NAV separately; a flower-only farm's economics are opaque.
- **Fix:** add an optional flower NAV bucket fed by flower lot value and flower stand value, or publish a flower line in the enterprise observation that reconciles to NAV.
- **Positive regression:** flower-only opening shows a flower NAV line equal to lots plus stands.
- **Negative regression:** other crops' NAV is unchanged.

## FF-2 (Medium) — Documented cooler-holding action does not exist

- **Where:** `lat.md/flowers.md#Quality, storage, and postharvest` names `holdFlowers`; `src/farmbench/engine/enabling-tool-aliases.ts` maps `hold_flowers` to `hold_produce`; `src/farmbench/tools/registry/storage.ts#hold_produce` (3090) requires a produce profile; `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop` (717) filters `handling_class === 'produce'`.
- **Why:** ornamental flower lots carry `handling_class: 'ornamental'`, so the only reachable holding tool refuses them.
- **Effect:** an agent following the docs or the enabling-tool hint cannot record cooler conditions for flower lots; cooler setpoints are never stamped on the lot.
- **Fix:** extend the holding profile lookup to ornamental flowers (or add a flower branch) and update the docs to the real tool name.
- **Positive regression:** holding a flower lot records setpoints and Night decay uses them.
- **Negative regression:** a corn lot still uses its produce profile.

## FF-3 (Low) — Stale scenario-index caveat

- **Where:** `prompts/scenario-prompts/README.md:108`.
- **Why:** it says there is no flower crop id, stem/bunch unit, cooler or florist channel; current source has all of them (`catalog/schemas.ts:69`, `flower-contract.ts:25-26`, `infrastructure-assets.ts:368`, `markets.json:101`).
- **Fix:** replace the caveat with the current gaps (no flower NAV line, no flower holding tool).
- **Positive regression:** the index matches source.
- **Negative regression:** real gaps remain listed.

## FF-4 (Low) — One graded shelf life for all crops

- **Where:** `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (199).
- **Why:** 7 days applies to every graded line, while flowers already have a separate vase-life decay.
- **Effect:** a flower lot can be valid for the graded sale gate after its vase life forced a cull (or vice versa), so the two clocks can disagree.
- **Fix:** derive graded shelf life from the crop's handling profile (flower vase life for ornamental lots).
- **Positive regression:** a flower graded lot expires with its vase life.
- **Negative regression:** grain lots keep 7 days.
