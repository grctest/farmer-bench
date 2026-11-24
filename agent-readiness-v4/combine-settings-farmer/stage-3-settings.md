# Stage 3 — Settings

Concave/fan/speed loss pricing, rotor loss and cracked-grain dockage must reach settlement.

## Intended behavior

`lat.md/crop-operations#Harvest losses` and `lat.md/machinery-labor#Machinery wear` describe machine settings driving loss and dockage, with operator skill as a multiplier.

## What works now (source-verified)

- `combineLossFromSettings` (`src/farmbench/engine/harvest.ts`) remains wired through harvest completion (`src/farmbench/engine/crop-completion.ts:990-995`), and `workerSkillFactor` remains applied to settled value (v3 probe-confirmed; symbols present).
- Settings/header args remain expressible on `harvest_field` (fallback schema keys). **N-09 working.**

## What is broken or missing now

- **N-06:** machine-level `combineSettings` (`src/farmbench/engine/state/land-state.ts`) still has no setter tool; settings exist only per harvest order. `machinery-system.ts#applyCombineLoss` remains a second, dormant haircut with different constants (source-verified).

## Exact fixes

1. Keep one canonical loss model (delete/dedupe `applyCombineLoss`) and add a `configure_machine` action setting `combineSettings` once, used as the `harvest_field` default.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
