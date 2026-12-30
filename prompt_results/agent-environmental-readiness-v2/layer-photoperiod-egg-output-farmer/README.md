# Prompt: The layer-photoperiod egg-output farmer

Audit report for `prompts/environmental-prompts/75-layer-photoperiod-egg-output-farmer.md`.
Re-derived from the current `src/` and `lat.md/` tree, with fixed-seed (`--seed 1`)
dispatcher probes executed on 2026-12-29. No live model provider was called.

## Verdict

**Remediated and verified — the light-hours → lay-multiplier → daily egg accrual
→ collect lot → sale → NAV loop is real, exposed, reachable, and produces a
measured revenue difference in a fixed-seed season. All seven findings are now
implemented or clarified: winter trough heating no longer deadlocks the water
gate, status reports the live lay/molt state, lighting changes settle a real
utilities cost, shell quality follows health and feed, the molt cue is reserved
for mature flocks, the chore description is accurate, and the night-accrual
seam is documented.**

- Technical support: all prompt-cited `src/..#symbol` anchors resolve and are
  live. `layerProductionFactor` feeds the live `productUnitsPerHead` in
  `src/farmbench/engine/livestock-tick-helpers.ts`, which is called by
  `src/farmbench/engine/livestock-tick.ts`; `manage_poultry action=light`
  persists `photoperiodHours` and settles its utilities cost;
  `manage_livestock action=collect` posts a real egg `InventoryLotState`;
  `sell_product` settles it to cash; `computeNav` includes the unsold
  inventory value.
- Runtime support (`runtime-probed`, seed 1):
  - Light sweep 8→18 h: 8 h = 0, 12 h = 0.425, 14/16/18 h = 0.85 on the seeded
    flock; one ticked day accrues 38.69 egg units at 14 h vs 0 at 8 h.
  - 45-day spring window (days 32–76): maintained 14 h earns 55,190 c on 2,001
    eggs; 8 h earns 0 c; a forced molt at day 10 cuts the crop to 703 eggs and
    18,959 c (−36,231 c vs maintained).
  - `collect` posts exactly one egg lot per call (38 eggs, 1,013 c, grade A at
    shell 100; grade B at shell <80); a same-tick repeat is refused
    `INSUFFICIENT_INVENTORY`.
- Remediation (source-verified + targeted tests): the advertised winter trough
  heater now bypasses the frozen-water outage gate and permits refilling; status
  matches the live factor and exposes molt state; lighting changes charge
  `utilities`; night shell quality follows health and feed sufficiency; healthy
  young flocks no longer get a molt suggestion.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Prompt source anchors (7 symbols + 1 file) | all resolve, 0 missing | `source-verified` |
| Prompt `lat.md` references (4) | all resolve | `source-verified` |
| Orientation readout (light, multiplier, molt) | exposed; status tool omits clock/age/molt | `runtime-probed` |
| Light tool: set, bounds 8–18, persisted, cost | works; cost is 0 | `runtime-probed` |
| Lay response to persisted light and molt | 14 h 0.85 vs 8 h 0; molt 0.15 | `runtime-probed` |
| Night accrual + egg lot post | per-tick accrual, collect posts once | `runtime-probed` |
| Fixed-seed revenue difference | 55,190 c maintained vs 0 c short-day | `runtime-probed` |
| Winter water recovery after heater | deadlocked (`WATER_EMPTY`) | `runtime-probed` |

## Findings at a glance

| # | Severity | Finding |
|---|---|---|
| 1 | High | Winter trough-heater install deadlocks the water gate (`WATER_EMPTY`) |
| 2 | Medium | `manage_poultry status` `layMultiplier` omits age and molt; no molt fields |
| 3 | Medium | Layer lighting is free (no cost or energy settlement) |
| 4 | Medium | Shell quality is not derived from feed or health |
| 5 | Low | `poultryFlockObservation.enablingAction` suggests `molt` on a healthy laying flock |
| 6 | Low | `perform_species_chore` description says `collect_eggs` posts no saleable lot (it does) |
| 7 | Info | Stage-4 premise: `advanceLayerProgramNight` does not post egg lots |

## Report contents

- [verification.md](verification.md) — anchor tables, probe inventory, summary
- [01-orientation.md](01-orientation.md) — flock readout before production
- [02-light-programme.md](02-light-programme.md) — set/bounds/persist/cost of lighting
- [03-lay-response.md](03-lay-response.md) — light and molt drive daily egg count
- [04-night-write.md](04-night-write.md) — nightly accrual and the egg lot
- [05-profit.md](05-profit.md) — fixed-seed season revenue and molt suppression
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and file/symbol fixes

## Method

- Read the full non-test `lat.md` tree plus root `README.md`; focused on
  `livestock#Poultry lifecycle and hatchery`, `livestock-systems#Nutrition and growth`,
  `crops#Crop development`, and `enterprise-economics#Chains and sale paths`.
- Verified every cited source symbol against the current tree (presence, export,
  line, identifier occurrences).
- Ran six fixed-seed (`seed = 1`) probes through the public dispatcher
  (`src/farmbench/runner/dispatcher.ts#createSession` / `#invokeTool`) and, for
  the season window, the real `livestock` / `markets` / `finance` tick systems.
  Probe scripts and captured JSON outputs are under `probes/`.
- Loading a season past day 31 avoided seed 1's frozen-trough confounder (which
  is finding 1); the 45-day window runs days 32–76.
- A full 365-day dispatcher run was not executed (the 45-day window plus the
  pure factor sweep already bound every stage; the full-year claim is not made).
