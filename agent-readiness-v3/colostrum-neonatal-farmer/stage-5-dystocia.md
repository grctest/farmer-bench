# Stage 5 — Dystocia

## Intended behavior

`lat.md/livestock-systems#Welfare and husbandry` names `dystociaAtCalving` as the calving-risk model; `lat.md/livestock#Herds` expects mortality checks to settle losses. The intended loop: see elevated calving risk, buy cover (birth assistance), and avoid the seeded calf loss and dam damage.

## What works now

- The model exists and is wired. `dystociaAtCalving` computes a seeded draw against `dystociaRisk` and returns either `calfLost: true` (10 health points on the dam) or `hard calving` (5 points), with a notice (`src/farmbench/engine/livestock-husbandry.ts:361-416`). The Night tick calls it only at a real calving and pushes a `DYSTOCIA` notice (`src/farmbench/engine/livestock-tick.ts:378-397`); a lost calf writes a death movement and removes the birth gain (`:977,999-1008`).
- Risk disclosure exists at breeding time. `manage_livestock action=breed` with `sireBirthWeightKg` returns `dystociaSeverity`/`dystociaNote` from `dystociaRisk` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:340-361,468-477,519-528`).
- Cover is a real, settled tool action. `assist_birth` (`method: jack|vet|section`) charges a vet fee, rolls a method-specific seeded loss, adds head unless the calf is lost, deducts dam health, resets breeding to `open`, and writes a birth/death movement (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:607-763,1389`). `section` always saves the calf at a 5-point dam penalty; `jack` risks loss on a second draw (`:671-697`).

## What is broken or missing now

- **The persona cannot reach the risk (CN-04, High).** `dystociaAtCalving` returns calm immediately unless `herd.breedingInputs?.sireBirthWeightKg` is set (`src/farmbench/engine/livestock-husbandry.ts:387-388`). The only tool that sets it is `breed` with a caller-supplied `sireBirthWeightKg` — i.e., a mate-selection decision this persona explicitly does not make. The in-year path to births is buying a bred herd (`buyLivestock` sets `breeding` but no sire weight), so in the seeded probe no dystocia risk existed at any calving and the entire branch was untestable by the persona. Maternal risk factors (dam weight, condition, health, age) are used only *after* a sire weight exists.
- **No observation alert (CN-04, High).** `buildObservation` emits no dystocia/calving-risk alert and no `requires: 'assist_birth'` hint. The agent cannot time the assist to the due date from the prompt alone, even in a genetics-oriented run.
- **Assisted births lose the colostrum reserve (CN-03, High).** `assistBirthLivestock` calls `recordHerdBirth(birthed, state.clock)` with no third argument (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:708-724`), so `reserveL` stays 0. The one calving the neonatal agent can actively intervene in produces no colostrum to administer — the two halves of the tech tree do not connect.
- **Timing hazard (Medium).** Night calving is non-interactive; `assist_birth` forces `recordHerdBirth` immediately at the day it is called. It resets breeding to `open`, so a Night double-calving does not occur, but the agent must guess the calving day from the `parturition` due-date alert rather than reacting to the event.

## Exact fixes

1. Make `dystociaAtCalving` compute a baseline dam-side risk when `sireBirthWeightKg` is absent (from `herd.avgWeightKg`/`conditionScore`/`healthPct`/age via `dystociaRisk`), so bought-bred and unmanaged herds still face a observable, insurable risk. Keep sire weight as an aggravating factor, not a prerequisite.
2. Add a `calving-risk` alert in `src/farmbench/engine/observe.ts#buildObservation` within 14 days of `parturition`, naming `assist_birth` and showing the risk severity and the fee ladder.
3. Pass a colostrum reserve in `assistBirthLivestock`: `recordHerdBirth(birthed, state.clock, COLOSTRUM_LITRES_PER_CALF)` so a saved calf can be fed.
4. Tie `assist_birth` to the `parturition` scheduled item (consume or stamp it) so the agent has an explicit enabling deadline rather than a guessed day.
