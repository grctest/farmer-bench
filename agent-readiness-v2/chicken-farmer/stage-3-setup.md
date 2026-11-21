# Stage 3 — Setup: registering the poultry seam and the hatchery

**Agent goal:** register a layer/broiler herd into the lifecycle domain, book fertile eggs, resolve the hatch at Night without agent rounds, place chicks, and set lighting / an optional molt.

**Intent:** `lat.md/livestock.md#Poultry lifecycle and hatchery`, `lat.md/simulation.md#Phase clock`, `lat.md/simulation.md#Determinism`, `lat.md/tool-plumbing.md#Livestock tools`.

## Intended behavior

`registerPoultryCycle` opts a layer/broiler herd in; `setIncubatorEggs` books fertile eggs; `advanceHatcheryNight` resolves a seeded hatch on the `hatchery` RNG stream after 21 days; `placeChicks` starts the rearing clock under the housing cap; `advanceLayerProgramNight` moves pullets to lay and applies photoperiod/molt effects (`lat.md/livestock.md#Poultry lifecycle and hatchery`). The tool surface is `manage_poultry` with `register | set_eggs | place | light | molt | status` (`src/farmbench/tools/registry/poultry.ts:23-143`). Hatchery resolution is a Night system — the agent commits eggs in an interactive phase and waits.

## What works now (verified, seed 1)

- All six action names are accepted by the handler switch (`registry/poultry.ts:36-139`) and present in the provider-facing schema (`src/farmbench/tools/input-schema-fallbacks.ts:24-152`; probe confirmed `eggs`/`hours`/`batchId` keys).
- `register` → `OK` on `H-001`; `set_eggs` with 200 eggs → batch `BATCH-H-001-0-2-0`, cost 24,000¢ at 120¢/egg, capacity 500 eggs / 12 batches / cash enforced (`src/farmbench/engine/poultry.ts:97-168`). Probe confirmed.
- **CF-2 FIXED — hatchery runs on owner-only farms.** `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:535-556`) extracts all 15 nightly domain passes including `advanceHatcheryNight` (`:547`) and `advanceLayerProgramNight` (`:548`). It is called both in the `state.labour === undefined` early-return branch (`:585-595`) and in the hired-labour branch (`:926-927`). Probe: a fresh, workerless run with 200 eggs set on day 2 reached `phase: 'rearing'`, `hatched: 189` by day 25 and a `poultry:place:` alert appeared — no worker hired. v1's "no worker → no hatch" trap is gone.
- `place` raises `herd.head` by the hatched count and stamps placement day / shell quality 96 (`src/farmbench/engine/poultry.ts:238-278`). Probe: head 60 → 155 with 95 birds placed.
- `light` at 14 h stamps `photoperiodHours` on a `rearing` or `laying` batch (`:281-312`); `molt` requires a `laying` batch and 2,500¢, drops shell quality by 6, increments `moltCount` (`:314-349`).
- `assertPoultryState` bounds batches/ids/phase/kind/counts/light hours and is wired into the invariant hub (`src/farmbench/engine/state/invariants-livestock.ts:226-259`). No crashes occurred in the hatch/place/light probes.
- `manage_poultry status` returns batch id/kind/phase/eggsSet/hatched/birdCount/photoperiodHours/shellQualityPct/layMultiplier plus alert ids (`registry/poultry.ts:108-135`).

## What is broken or missing now

**CF-9 (High, still open — crosses into stage 6).** `advanceLayerProgramNight` does not merely move phases: it hairs the stored egg pool by the lay multiplier at `src/farmbench/engine/poultry.ts:414-432`. With a laying batch at 14 h and 96 % shell the multiplier is 0.96, so `productUnits` falls ~4 %/night. This is a production-model bug, detailed in [stage 6](stage-6-production.md).

**CF-10 (High, still open — crosses into stage 6).** The night pass changes batch phase but nothing in the livestock tick reads that phase, so placed pullets accrue adult egg output from day 1 (`src/farmbench/engine/livestock-tick.ts:697-732`). Detailed in [stage 6](stage-6-production.md).

**CF-12 (Medium, still open partial).** The only feedback that a hatch completed is the `HATCH_COMPLETE` notice emitted at `src/farmbench/engine/poultry.ts:219-232` and the single `poultry:place:` alert. `poultryAlerts` has no hatch-complete/lay-ready/molt/light alerts, and observation's herd slice omits any cycle summary (`src/farmbench/engine/observe.ts:163-164`). `manage_poultry status` remains the only discovery path, and its description (`registry/poultry.ts:31-32`) still does not mention Night resolution or the placement alert.

**CF-11 (Medium, still open).** `placeChicks` still uses `HERD_HOUSING_CAPS` (`poultry.ts:257`), not `checkHousingCapacity` (see [stage 2](stage-2-acquisition.md)).

## Exact fixes

1. Fix the night-pass multiplier bug (CF-9): remove the `productUnits` mutation from `advanceLayerProgramNight` (`src/farmbench/engine/poultry.ts:421-432`); persist a `layMultiplier` on the active batch and apply it to daily accrual instead (full fix in stage 6 / findings-and-fixes.md).
2. Gate egg output on batch phase (CF-10): derive `layingHead` from batches whose phase is `laying` and pass `productUnitsPerHead = 0` to the layer tick while all batches are `incubating`/`rearing` (`src/farmbench/engine/livestock-tick.ts:697-732`).
3. Add hatch/lay/molt/light alerts to `poultryAlerts` (`src/farmbench/engine/poultry.ts:438`) and surface them via `buildObservation` (already aggregated at `observe.ts:700`).
4. Mention Night-only hatch resolution and the placement alert in the `manage_poultry` description (`src/farmbench/tools/registry/poultry.ts:31`).
5. Route `placeChicks` capacity through `checkHousingCapacity` (CF-11 fix in stage 2).
