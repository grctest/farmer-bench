# Findings and fixes

Severity-ranked. Every row cites a current-source `path:symbol` pair with its live-caller chain, or a `--seed 1` probe executed in this run.

| Severity | Finding | Evidence (label) | Exact fix |
|---|---|---|---|
| Medium | `applyZoneCompletion` does not stamp the commit bit first; caller stamps after the effect, and `void commitZone` is dead | `zone-commit.ts#applyZoneCompletion:65-91` + live caller `scheduler/index.ts:980-987`; `scheduler.md:29` doc claim (source-verified) | Call `commitZone` inside `applyZoneCompletion` before the effect and return the committed order, or correct `scheduler.md:29` to credit `scheduler/index.ts:987` |
| Medium | No public observation of composed multiplier / zone spatial-health delta; `notifyZoneCommits` is memo-only | `observe.ts#buildObservation` (no field), `rollup-cache.ts#notifyZoneCommits:196-200`, live caller `scheduler/index.ts:1012` (source-verified) | Add `zoneComposition` + spatial-health delta to observation/status and the cache key |
| Low | Dead published seam `void commitZone` | `zone-commit.ts:19` import, `:89` no-op statement (source-verified) | Remove the import/statement or actually call it (see Medium fix) |
| Low | D/E-gated commits emit `ZONE_COMPLETE` with no multiplier effect and no agent-facing reason | `zone-commit.ts:81` `isZoneCommittableOp` gate; `scheduler.md:29` now documents it (source-verified + committed-artifact) | Add `appliedEffect:false`/reason to the effect data so the agent knows the multiplier did not move |

## Now fixed / resolved vs. the prior audit
- **Doc claim "D/E ops apply no effect"** — resolved in docs: `scheduler.md:29` now states it explicitly (was previously an unstated behavior).
- **Doc claim of direct spatial-health change from zone commits** — resolved in docs: `lat.md/engine-support.md:81` now says zone commits bump the memo cache while `applyGridTickToState` advances the grid.
- **Invariant assertion on advance** — strengthened elsewhere: `invariants.ts:154-163` now asserts coverage invariants for every order on each `runTick` (see prompt 12).

## Evidence conventions
- **source-verified** = read directly from current `src/`/`lat.md/` this run with a live-caller chain.
- **runtime-probed** = `--seed 1` probe executed this run (see `08-evidence-and-settlement.md`).
- **committed-artifact** = committed docs/constants/reference files read this run.
