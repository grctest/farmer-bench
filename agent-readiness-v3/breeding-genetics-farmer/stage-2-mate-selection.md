# Stage 2 — Mate selection

## Intended behavior

`lat.md/livestock-systems.md#Genetics and breeding` states that `selectionIndex` and `selectMatings` rank parents against `inbreedingCoefficient`, with `replacementRate` setting cull-and-replace pressure and `DEFAULT_MAX_INBREEDING_PCT` bounding inbreeding. `lat.md/catalog-loaders.md#Animals, apiary, genetics` notes a genetics catalog. A herd geneticist should rank sires/dams by EPD index, reject matings above the inbreeding ceiling, read pedigree percentages, and feel replacement-rate pressure.

## What works now

- The decision layer is **live** (post-v2 fix): `selectionIndex`, `expectedProgeny`, `inbreedingCoefficient`, and `selectMatings` are implemented in `src/farmbench/engine/livestock-genetics.ts:133-245` and called from `manage_livestock action='mating_plan'`/`genetics` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:174-196`) and `get_genetics` (`:573-631`). This reverses the v2 cow-farmer note that genetics selection was "advisory only".
- `selectMatings` enforces the ceiling (`reasons.push('inbreeding above ceiling')` at `livestock-genetics.ts:219-221`), the minimum calving-ease EPD, dam readiness, and sorts accepted pairs by `selectionIndex` (`:236-245`).
- Seed-1 probe: calling `manage_livestock { action:'mating_plan', sires:[{id:'S1', epds:{milk:4}, ancestors:['A','B']}], dams:[{id:'D1', epds:{milk:2}, ancestors:['A','C']}] }` returned `OK` with a `goal` and ranked `recommendations` including `inbreedingPct` and `reasons`.

## What is broken / missing now

1. **Candidates are entirely caller-supplied, not derived from the herd.** `parseBreedingCandidates` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:634-664`) builds candidates from `input.sires`/`input.dams`, defaulting `ageDays:730`, `conditionScore:3`, empty `epds`/`ancestors`. There is no path that reads real herd EPDs or parentage into candidates. An agent can therefore "win" the index by inventing EPDs; the ranking is only as truthful as the caller. (BG-03, BG-04)
2. **Real inbreeding is bypassed.** `selectMatings` uses `dam.inbreedingPct ?? inbreedingCoefficient(sire.ancestors, dam.ancestors)` (`livestock-genetics.ts:213-215`); the ceiling check uses those caller values. `pedigreeInbreedingPct` from the actual ledger (`src/farmbench/engine/livestock-cohorts.ts:881-892`) is never used. (BG-04)
3. **Candidate arguments are absent from the provider-facing schemas.** The `inputSchema` for `get_genetics` and `manage_livestock` is generated closed (`additionalProperties:false`) from per-tool keys + `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/registry.ts:234-247`, `src/farmbench/tools/input-schema-fallbacks.ts:148-155`); `sires`, `dams`, `epds`, `ancestors`, `maxPairs` are not in those key sets. Dispatch validation is broad and accepts them if forced, but a native tool-caller never sees them. (BG-03)
4. **Replacement-rate pressure is not wired.** `replacementRate` and `DEFAULT_REPLACEMENT_RATES` (`livestock-genetics.ts:18-23`, `:251-267`) and `projectHerdStructure` (`:279-322`) have no live callers; no tool reports a cull/replace target from the goal. `livestock-growth.ts` has its own separate `replacementRate` field, so the genetics helper is dead. (BG-12)
5. **Advice is read-only and has no settlement link.** The `mating_plan` handler returns `{ state, code:'OK', data:{...} }` without mutating state (`registry-livestock-depth.ts:192-196`); a ranked recommendation is not recorded on the herd or applied to a later `breed` call. The `breed` handler records only `sireId`/`sireBirthWeightKg` as `breedingInputs` (`registry-livestock-husbandry.ts:340-361`), not the recommended pair's EPDs.
6. **Standard runs have no offspring genetics to rank.** `calveAnimals` runs only under realism detail (BG-06), so across a default season there are no new pedigree rows for the next mating round.

## Exact fixes

- Extend `fallbackArgKeysFor`/`COMMON_TOOL_ARG_KEYS` (or add a hand-written `inputSchema`) for `get_genetics` and `manage_livestock` to include `sires`, `dams`, `sireCandidates`, `damCandidates`, `epds`, `ancestors`, `inbreedingPct`, and `maxPairs`, with typed object/array schemas, so native tool-callers can express the advice inputs.
- Make `parseBreedingCandidates` fall back to real ledger rows from `geneticsStatusForHerd` (active `sire`/`dam`/`replacement` records) when no arrays are supplied, and feed `pedigreeInbreedingPct(records, sireId, damId)` into `MatingRecommendation.inbreedingPct`.
- Have `manage_livestock action='mating_plan'` optionally accept an `apply: true` flag that writes the chosen pair (sire/dam ids and EPDs) onto `herd.breedingInputs`, so the recommendation survives into `breed` and birth.
- Wire `replacementRate`/`projectHerdStructure` into `getGeneticsStatus` as a `replacementTargetHead` field derived from observed cull and mortality, and publish it in the herd observation.

## Findings

BG-03, BG-04, BG-05, BG-06, BG-10, BG-12.
