# Stage 3 — Bounded coarsening

## Question

Driving `decideLOD`, does it only step `1 → 5 → 10`, never coarsen beyond the ladder, and always mark a degraded decision?

## Intended contract (docs)

`src/farmbench/engine/spatial/parallel/lod.ts:1-9` states the rule: "escalate `cellM 1 → 5 → 10` and ALWAYS emit a briefing warning (never silent)." `lat.md/spatial-internals.md#Level of detail:29` says `decideLOD`/`enforceLOD` "apply the `1 → 5 → 10` coarsening ladder and mark a degraded run with a non-null warning." `lod.ts#enforceLOD:69-80` throws when a degraded decision carries no warning.

## What works

- The ladder is closed and monotone: `lod.ts:91` declares `[1,5,10]`, and the loop at `:95-99` starts at the requested rung and only advances, so it cannot coarsen past 10 or re-finen. Probe `decideLOD_ladder`: `base1mCells 161800 → cellM 1`; `10,000,000 → cellM 5 (41.199 MB, degraded true)`; `200,000,000 → cellM 10 (205.994 MB, degraded true)`; `requested 5 with 200M → cellM 10`.
- The warning text is produced on every genuine downgrade with the before/after MB and cellM (`lod.ts:110-112`), verified in `s09-lod-helpers.json`.
- The decision is actually applied to allocation, not merely advisory: `ensureFieldGrid` (`grid-tick.ts:286-349`) calls `decideLOD` at `:304` and passes `decision.cellM` to `allocFieldGrid` at `:319-325`. The oversized probe observed `liveEntry.cellM: 5` and `cells: 360000` from a requested 1 m field.

## What is broken or missing for an AI agent

- **The cap is silently breached at the 10 m rung.** `lod.ts:103` accepts `estMB <= maxGridMB || cellM === 10`, and `:104` sets `degraded = cellM !== requestedCellM`. When the agent requests 10 m and even 10 m exceeds the cap, `decideLOD` returns that oversized grid with `degraded:false` and `warning:null`. Probe `topOfLadder_noCap`: `base1mCells 400,000,000`, `estMB 411.987 > 256`, `cellM 10`, `degraded:false`, `warning:null`. This directly contradicts "ALWAYS emit a briefing warning" and `lat.md/spatial-internals.md#Level of detail`'s "prevent unbounded memory use."
- **`enforceLOD` cannot detect the breach.** It only throws when `degraded && warning === null` (`lod.ts:76-78`); with `degraded:false` it returns `mustWarn:false` and no warning. The guard's own enforcement helper is blind to the one case where enforcement is needed.
- **Downgrades cannot occur in normal play** (stage 1/7): the default field is 16.66 MB at 1 m, and no public tool lets an agent enlarge a field or lower `maxGridMB`. The ladder is live but unreachable without direct engine calls or state surgery.

## Fix

1. In `decideLOD`, change the acceptance condition at `lod.ts:103` to `estMB <= maxGridMB` for rungs 1 and 5, and at the 10 m fallback (`:103` `cellM === 10` branch) set `degraded = estMB > maxGridMB || cellM !== requestedCellM` with a non-null warning of the form `LOD guard: even cellM 10m estimates X MB > maxGridMB Y MB; memory cap cannot be honored`. This preserves the ladder while making the cap failure loud.
2. Add a boundary regression test for `decideLOD({base1mCells:400_000_000, layers:27, requestedCellM:10, maxGridMB:256})` asserting `degraded === true`, `warning !== null`, and that `enforceLOD` sets `mustWarn: true`.
3. Expose `maxGridMB` and an LOD decision read through the agent tool surface (stage 1) so a persona can actually drive the guard.

## Evidence citations

`src/farmbench/engine/spatial/parallel/lod.ts#decideLOD:83-117` (lines 91, 103–112), `#enforceLOD:69-80`; `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:286-349` (line 304, 319–325); `--seed 1` probe `s09-lod-helpers.json` fields `decideLOD_ladder`, `topOfLadder_noCap`.
