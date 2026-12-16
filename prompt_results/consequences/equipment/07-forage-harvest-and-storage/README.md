# Consequence audit - forage harvest and storage

Source-first audit of neglected, delayed, mistimed, weather-damaged,
contaminated or broken forage harvest equipment.

## Scope

- `baler_hay_equipment` - `bale_straw`/`bale_forage`, tractor mount, 75 hp,
  1.5 m, 7-day lead, 3,500,000c. Not opening.
- `forage_cutter` - `harvest`/`terminate_cover`/`mow_forage`/`rake_forage`,
  75 hp, 4.6 m, 5.5 ac/h, scope alfalfa/cover_mix, 7-day lead. Not opening.
- `roller` - `roll`, 75 hp, 6.1 m, 0-day lead. Not opening.
- `mulcher` - `mulch`/`terminate_cover`, 75 hp, 4.6 m, 8 ac/h, 0-day lead. Not opening.
- Coupling: `utility_tractor_75` (opening), `row_crop_tractor_150` (opening),
  forage lots/storage, herd rations.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`, `3` specified, not executed |
| Ruleset | `standard` declared; resolves `realism_v1` |
| Opening scenario | canonical `standard` |
| Observability | `full` |
| Livestock detail | `herd` declared; `individual` resolved |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 for multi-season legacy |

## Evidence classes

source-verified (all), committed-artifact (reference baseline), runtime-probed
(none), historical (none).

## Overall verdict

**Partially functional.**

- Technical support: strong for cutting, baling, moisture, rain grade loss,
  storage rot, lab tests, combustion spread, cover termination and calibration
  debits.
- The material gap is that an unsafe (combustion-risk) bale is blocked for sale
  and charged a Night disposal duty but is still consumable by the herd ration
  path.

## Top findings

1. **High** - `isUnsafeForageLot`/`unsafeForageConsumptionBlock` are consulted
   only inside `waste-system.ts`. `livestock-nutrition.ts#consumeStoredForage`
   consumes any `hay` kg lot without that gate, so a wet/heated bale refused at
   sale can be fed to livestock.
2. **Medium** - wet-bale combustion is capped at a single-night 20% loss
   (`FORAGE_COMBUSTION_MAX_LOSS_SHARE`) and then settles; repeated heating is not
   cumulative across nights for the same lot unless the flag is re-derived.
3. **Low** - all four forage implements are non-opening, so every forage chain
   requires acquisition plus a compatible tractor before it is reachable.

## Coverage caveats

All four implements are acquisition-gated. Runtime not re-probed.
