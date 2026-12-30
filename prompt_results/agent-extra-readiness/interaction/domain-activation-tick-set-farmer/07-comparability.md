# Comparability

## Scope

Confirm a pivot run stays deterministic and comparable under the same ruleset with the enlarged
domain set.

## What the code does

- `lat.md/architecture.md#Rulesets and comparability` fixes one ruleset (`realism_v1`) and one
  frozen system set; `assertSameSystemSet` rejects set drift.
- Run config resolution always yields `rulesetId: 'realism_v1'`
  (`src/farmbench/engine/run-config.ts#resolveRunConfig`).
- The facade caches the assembled system set keyed by catalog hash plus assembly-options digest
  (`facade.ts` `SYSTEM_SET_CACHE`), and `standardSystemNames(defaultOptions)` remains the expected
  contract regardless of state history.
- `activeDomains` is state-derived and reads only stored state; it is not part of the system-set
  assembly.

## Probe (seed `"1"`)

- Two identical sequences (`get_observation` → `manage_bees establish` → two `end_phase` calls)
  produced the same `stateHash`:
  `94c1c68fb7f7f052e17cad0d7f257f18ee5e740bc9919b9d45cbdaadfb9c1972`.
- A baseline sequence without activation produced
  `aeadc386eb9256923f05992f3d28420efca032a6a68e90b2b6edf760c98102be` (different, as expected
  because the state includes the apiary).
- Both sequences ran the same 13-name fixed tick set and both `end_phase` calls returned `OK`.

## What works / what is broken

- **Works:** determinism is byte-identical across replays with the enlarged domain set and one
  ruleset; the tick set is identical so the two runs are comparable.
- **Caveat (F2):** an operator reading the non-dispatcher `buildObservation` `systems` field sees
  a different list for baseline vs activated states and a list that omits real slots. The
  comparability contract itself is not broken by that field, but the field is misleading.
- **Not verified at year scale:** the 365-day determinism claim rests on the committed seed-1
  scripted reference (see [08-evidence-and-settlement.md](08-evidence-and-settlement.md)); a live
  year with mid-season activation would cost ~40 min of tick work and was not run.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1, short horizon)
- Outcome: **works** for determinism/comparability on the fixed tick set; year-scale not run.

