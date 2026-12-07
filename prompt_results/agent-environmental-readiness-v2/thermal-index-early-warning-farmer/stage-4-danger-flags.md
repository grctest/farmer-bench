# Stage 4 — Danger flags

How are `stressIsDangerous` and the threshold crossings used, and when do warnings fire?

## What works

- `stressIsDangerous(index, kind)` is a clean, total helper: heat `>= HEAT_DANGER_THI` (80), cold `<= COLD_DANGER_WINDCHILL_C` (-12) (`src/farmbench/engine/livestock-depth.ts#stressIsDangerous`).
- The cold branch is used consistently in the tick (`coldDanger`) and in observation (`coldDanger`), so the warning and the penalty share one predicate.
- Heat danger uses `heatStressDanger`, which is humidity-aware and aligned to the 32 C health band.

## What is broken or missing for an AI agent

- **The heat branch of `stressIsDangerous` is dead at runtime.** A scoped search finds only `stressIsDangerous(windChillC, 'cold')` callers (`livestock-tick.ts`, `observe-views.ts`, `foundation.ts`); `stressIsDangerous(thi, 'heat')` is never called. The public helper advertises a heat path the engine does not use, and it disagrees with the path that is used (fixed 80 vs humidity-derived).
- **Danger booleans carry no enabling tool.** `heatDanger`/`coldDanger` are plain booleans in the herd observation; unlike work-window or sale-gate codes, they are not paired with an `enablingTool`, reason code or countdown, so an agent knows *that* it is dangerous but not *what to do*.
- **No hysteresis / no "imminent" state.** A flag flips at the threshold with no lead time or forecast band, so an agent acting on the flag reacts rather than prepares.

## Key references

- `lat.md/tool-domains.md`, `lat.md/information-programs.md`
- `src/farmbench/engine/livestock-depth.ts#stressIsDangerous`, `#HEAT_DANGER_THI`, `#COLD_DANGER_WINDCHILL_C`
- `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/observe-views.ts`
