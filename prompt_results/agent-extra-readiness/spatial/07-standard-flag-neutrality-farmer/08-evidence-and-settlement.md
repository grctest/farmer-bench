# Stage 8 — Evidence and settlement

A fixed-seed year now produces observable hash neutrality at the engine level, but not through the public tool surface. `[SOURCE][RUNTIME]`

## Observable evidence

- `stateHash` equality at open and after 4 phases (stage 4) — engine-level, `[RUNTIME]`.
- `parseRulesetId` failure mode and resolved spatial configs (stages 2–3) — `[RUNTIME]`.
- `gridTickEnabled === false` for standard and no realism system in the tick — `[SOURCE]`.

## Not observable

- No `get_run_config` tool and no `runConfig` slice in `buildObservation` (`observe.ts:371` is the only ruleset read) — F1/F4.
- CLI cannot pass `zonesEnabled`/`gridEnabled` (`cli/commands/run.ts:60-69`) — F1.
- `enforceLOD`/`lodBriefingWarning` remain uncalled by production (F3); the warning that does reach `state.notices` comes from `grid-tick.ts:836-848` via `entry.lodWarning`.
- `computeDirtyChunks`/`encodeFieldDelta` remain bench/test-only (F5).

## Settlement

The mechanic is no longer cosmetic — flags are resolved and hashed identically — but an agent cannot preflight or verify that neutrality from its own briefing. Fix order: F1 (tool + flags), F4 (observation slice), F3/F5 (dead-helper cleanup), F2 (physics digest). See [findings-and-fixes.md](findings-and-fixes.md).
