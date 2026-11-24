# Stage 2 — Mate selection (v4)

## Intended behavior

`prompts/47` §3.2 requires selection-index ranking, mating recommendations, pedigree inbreeding percentages, and replacement-rate pressure.

## Current state

**Works (F-A preserved).** `selectionIndex`, `selectMatings`, `inbreedingCoefficient` and `expectedProgeny` are live in `manage_livestock action='mating_plan'` and `get_genetics` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:174-196,573-631`).

**Broken/missing.** BG-03 still-open: `sires`/`dams`/`epds`/`ancestors`/`maxPairs` are absent from the provider schemas of `get_genetics`/`manage_livestock` (probe), so a native caller sees `recommendations: []`. BG-04 still-open: `selectMatings` computes inbreeding from caller `ancestors` (`src/farmbench/engine/livestock-genetics.ts:213-215`), not `pedigreeInbreedingPct`. BG-12 still-open: `replacementRate`/`projectHerdStructure` (`livestock-genetics.ts:251-322`) have no live callers.

## Fix

Add typed schema keys, derive inbreeding from the real pedigree ledger, and surface `replacementTargetHead` in `getGeneticsStatus`.

## Verdict

Ranking machinery is live but undiscoverable and pedigree-blind — the agent cannot use it effectively through the public surface.
