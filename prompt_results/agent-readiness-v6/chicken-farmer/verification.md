# Verification - chicken farmer

## What was checked this session (source-verified)

- `src/farmbench/tools/registry/poultry.ts` (full file): one `manage_poultry` registration at order 94.93, closed schema, per-action required alternatives with camelCase and snake_case ids, dispatch for `register/set_eggs/place/light/molt/status`.
- `src/farmbench/engine/labor-system.ts:57,537-538`: `advanceHatcheryNight` and `advanceLayerProgramNight` have a live Night caller.
- `src/farmbench/engine/poultry.ts`: constants (`INCUBATION_DAYS` 21, `PULLET_REARING_DAYS` 126, `BROILER_GROWOUT_DAYS` 63, `MOLT_RECOVERY_DAYS` 45, `MOLT_COST_CENTS` 2,500), `registerPoultryCycle`, `layerLayMultiplier`, `layerAgeFactor`, `layerProductionFactor`, `advanceLayerProgramNight` molt recovery.
- `src/farmbench/engine/livestock-tick-helpers.ts:350,545-560`: registered layer production multiplies the base by factors `<= 1`; unregistered path is unmultiplied.
- `src/farmbench/engine/livestock-constants.ts:51-53`: layer 1500 / broiler 2500 housing caps.
- `src/farmbench/engine/state/invariants-livestock.ts:211,281`: `assertPredationState`, `assertPoultryState` exist in the hub.
- `src/farmbench/tools/registry/animal-care.ts:1134`: `process_livestock` registered.
- `src/farmbench/engine/animal-enterprises.ts:148-149`: layer -> `spent-hens`, broiler -> `meat-chicken`.
- `src/farmbench/engine/species-husbandry.ts:340-380`: `collect_eggs` requires a registered active laying batch and a clear withdrawal.

## What was not done

- No `bun test`, no full check chain, no live provider, no dispatcher probe (no operator authorization). Runtime outcome claims are therefore absent.
- No fixed-seed poultry-only run exists, so no profitability claim is made.
- Golden/reference artifacts were not executed or regenerated.

## Committed-artifact evidence used

- `docs/reference/scripted-year-baseline.json` - mixed scripted year, unprofitable on all three seeds (as published in lat.md validity-evidence#Baselines).
- `lat.md` implementation map for registration orders and Night passes that were not re-read line by line.

## Residual risk

- The sale-gate parity across `sell_product`, `send_to_processing`, auction and processor delivery is documented but not runtime-probed.
- Broiler `finish` phase to sale conversion was not traced to a live settlement path in this pass.
