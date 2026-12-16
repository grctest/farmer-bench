# Stage 3 - Setup (hatchery and layer program)

Goal: register the optional hatchery/layer seam, set eggs, place chicks, set lighting, molt, and see the effects through the Night pass.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | one `manage_poultry` entry with a closed `inputSchema` (`additionalProperties: false`) and per-action `anyOf` required alternatives, including snake_case aliases (`herd_id`, `batch_id`) | source-verified (`src/farmbench/tools/registry/poultry.ts:23-156`) |
| Reachable | pass | mutations need an existing layer/broiler herd; `register` returns `WRONG_SPECIES`/`ALREADY_CONTAINED`; incubator capacity is bounded (`DEFAULT_INCUBATOR_CAPACITY_EGGS` 500, `MAX_POULTRY_BATCHES` 12) | source-verified |
| Executed | pass | `advanceHatcheryNight` and `advanceLayerProgramNight` run from `src/farmbench/engine/labor-system.ts:537-538` on the Night labour pass, for owner-only farms too (lat.md machinery-labor#Labor) | source-verified |
| Effective | **partial** | hatch/place/light drive real state, but the layer program can only multiply egg output by a factor `<= 1` (see stage 6) and molt recovery adds only +4 shell quality | source-verified (`src/farmbench/engine/poultry.ts:641-713, 810-895`) |
| Observable / recoverable | pass | `status` returns batches, photoperiod, shell quality, `layMultiplier`, alerts; `poultryAlerts` names molt and hatch work | source-verified |
| Settled / durable | pass | `set_eggs` charges hatching eggs (120 c/egg, 0.85 fertility) once; molt charges `MOLT_COST_CENTS` 2,500 once per batch | source-verified |

## Trace

- Public tool/action: `manage_poultry action=register|set_eggs|place|light|molt|status`.
- Registration: `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` (order 94.93, domain `livestock`).
- Handler: the `invoke` switch; engine functions `src/farmbench/engine/poultry.ts#registerPoultryCycle`, `setIncubatorEggs`, `placeChicks`, `setLayerLightProgram`, `startForcedMolt`.
- Engine mutation: `HerdState.poultryCycle.batches` (phase, eggsSet, hatched, birdCount, photoperiodHours, shellQualityPct, molt stamps, placement stamps), `moltCount`, `incubatorCapacityEggs`.
- Night caller: `src/farmbench/engine/labor-system.ts#createLaborSystem` -> `advanceHatcheryNight`, `advanceLayerProgramNight`.
- Persisted state/invariants: `assertPoultryState` in `src/farmbench/engine/state/invariants-livestock.ts:281`.
- Observation/alert: `poultryAlerts`, `poultryFlockObservation`, `poultryNextActions`.
- Ledger/NAV: hatching-egg and molt costs debit `livestock`/credit `cash` through `postLedgerEntry`.

## Findings

- **CHK-02 (Medium)** forced molt pays 2,500 c and suppresses lay to 0.15 for `MOLT_RECOVERY_DAYS` (45), but recovery only deletes the molt stamp and adds 4 shell-quality points; the age taper is not reset, so the "persistency reset" is partial and the action is net-negative on egg output. See `findings-and-fixes.md`.
