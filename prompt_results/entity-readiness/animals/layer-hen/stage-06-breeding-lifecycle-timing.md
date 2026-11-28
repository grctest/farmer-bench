# Stage 6 — Breeding and lifecycle timing

Verdict: works. Evidence: source-verified.

`manage_poultry` exposes `set_eggs`, `place`, `light`, `molt`, `status` (`tools/registry/poultry.ts:32-247`). `poultry.ts#INCUBATION_DAYS = 21` (`:23`) is enforced in `advanceHatcheryNight:199-260`; hatching fertility 0.85; `placeChicks:269` respects housing cap; `advanceLayerProgramNight:477` runs Night via `labor-system.ts:694-695`; `#layerProductionFactor:446` drives lay from photoperiod/molt; `#startForcedMolt:368` is a priced (2500¢), timed intervention with `MOLT_RECOVERY_DAYS = 45`.

Growth: `SPECIES_GROWTH_CURVES.layer` 0.04 kg birth → 2.0 kg at 126 days, FCR 2.2, 0.0002/day mortality (`livestock-growth.ts:123-134`); calibrated horizon 540 days is a distinct curve (`calibrated-livestock.ts:70-75`). Too-early placement or molt before lay wastes feed; the 21-day, 126-day and 45-day windows all fit the 365-day horizon. Finding L-F3 is the prompt's 1.8 kg drift; L-F5 is the missing forecast field.
