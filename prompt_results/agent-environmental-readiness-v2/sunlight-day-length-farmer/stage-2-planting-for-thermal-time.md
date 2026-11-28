# Stage 2 — Planting for thermal time

**Verdict: Reachable and functional, but the thermal-time strategy has no financeable target.**

## Design intent

`lat.md/season-workflows.md` expects planting work orders to settle into stands whose GDD accumulates from the sowing date.

## Traced caller chain

`plant_field` → work-order settlement → `createCropStand` → `createAgronomySystem` nightly GDD pass.

## What works (evidence)

- [source-verified] Planting settles into a real `CropStand` carrying base/upper temp and GDD target.

## What is broken or missing for an AI agent (evidence)

- [runtime-probed] Winter wheat (base 0/upper 25, 1650 GDD) planted day 250 accumulates 249 GDD by day 365 (stage `vegetative`); from day 230, 471 GDD.
- [source-verified] Catalog fixes the Aug 25–Oct 5 window and a `year_offset: 1` harvest (`winter_wheat.json`).
- [source-verified] No tool projects GDD-to-flowering for a proposed sowing date.

## How to fix

- Add a vernalized spring-planted sensitive crop, lower the target, or support bounded cross-year carry-over.
- Register a sowing-date projection tool returning predicted flowering vs a heat/light window.
