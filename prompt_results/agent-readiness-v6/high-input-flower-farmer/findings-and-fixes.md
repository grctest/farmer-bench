# Findings and fixes

## HI-1 (Medium) — No flower-specific NAV line

- **Where:** `src/farmbench/engine/state/nav.ts#detailedNavSync`; `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- **Why:** flower lots, stands and cooler value flow through generic inventory, growing-crop and structure buckets.
- **Effect:** premium-flower capital and inventory cannot be read as an enterprise NAV; payback analysis is blind.
- **Fix:** add an optional flower bucket (lots + stands + cooler) and publish it in the enterprise observation.
- **Positive regression:** flower-only opening shows the flower bucket equal to its parts.
- **Negative regression:** other enterprises' NAV is unchanged.

## HI-2 (Medium) — Documented flower holding action absent

- **Where:** `lat.md/flowers.md` (holdFlowers); `src/farmbench/tools/registry/storage.ts#hold_produce` (3090); `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop` (717).
- **Why:** ornamental flower lots have no produce profile, so the only holding tool refuses them; no setpoints or `holdingMode` are written.
- **Effect:** "cool aggressively" cannot be expressed as an action; decay uses the default or no-cooler model.
- **Fix:** add an ornamental branch to the holding tool and have `advanceFlowerQuality` read the recorded conditions.
- **Positive regression:** a held bunch lot decays slower at 2 C than at 24 C.
- **Negative regression:** an unheld lot keeps the default.

## HI-3 (Low) — Stale AUD-02 note

- **Where:** `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` (1717-1749); `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` (657, 666).
- **Why:** the prompt lists AUD-02 as still open, but current source routes both flower ids and defines both heat rules.
- **Fix:** update the audit note; keep the tuned-climate finding only if a separate climate-to-flower seam is missing.
- **Positive regression:** a hot bloom day lowers flower grade.
- **Negative regression:** a neutral day does not.

## HI-4 (Low) — One graded shelf life for all crops

- **Where:** `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (199).
- **Fix:** derive from the crop handling profile and cooler temperature.
- **Positive regression:** flowers expire on vase life.
- **Negative regression:** grain keeps the default.
