# Consequence audit — tractors and drawbar implements

Fresh source-first audit of the three tractors (`utility_tractor_75`,
`row_crop_tractor_150`, `row_crop_tractor_300`) and three drawbar tillage
implements (`chisel_plow_12ft`, `field_cultivator_15ft`, `subsoiler`).

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (repeats at seeds `2`/`3` declared, **not executed** — source-only audit) |
| Ruleset | `standard` audit label; current source forces `realism_v1` in `resolveRunConfig` |
| Observability / livestock detail | `full` / `herd` (audit identity; source default detail is `individual`) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary claims |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState` (seed 1, 40 leased acres, `F-001`) |
| Runtime | **not re-probed**. No dispatcher probe was authorized. No tests, lint, typecheck, `lat check` or providers were run (batch RULES). |

## Evidence classes

- **source-verified** — read directly from current `src/farmbench/**` (file:symbol cited).
- **committed-artifact** — shipped JSON catalog or `lat.md/` documentation text.
- **runtime-probed** — none in this run.
- **historical** — prior `prompt_results/` text only; never used to prove current reachability or behavior.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** Wear, engine hours, fuel draw,
  breakdown, structural implement break, pause/repair/resume, resale and
  auction settlement are wired from public tools through the tick and ledger.
  Three advertised consequence seams are not reachable: `clean_implement`
  is not registered and its fouling helpers have no caller; the machine spill
  seam has no writer; the on-board fuel-contamination stamp has no writer.
- **Economic result: leaky.** Routine maintenance is a flat-fee full overhaul
  that restores condition to 100 and clears out-of-service downtime; the
  automatic Night lay-up posts a per-machine charge with no cash check and
  re-posts it after a free draw-out. Both move NAV in the operator's favour
  relative to the priced repair/lay-up alternatives.

## Coverage caveats

- All six assets were traced by catalog id and by instance id
  (`MachineState.machineId`/`equipmentId`). Opening fleet ids equal catalog ids;
  purchased/leased units get generated ids (`nextMachineId`).
- `row_crop_tractor_300` and `subsoiler` are **not** in the opening fleet
  (`equipment.json#starting_fleet`), so their acquisition, T3 qualification and
  lead-time paths are traced but not exercised at baseline.
- Runtime probability outcomes at seeds 2/3 and 730 days are asserted from
  source bounds and persistence rules only, marked "not re-probed" throughout.
- Prior run in this folder was replaced. Its five findings are re-adjudicated in
  `findings-and-fixes.md#Resolved since prior audit`.
