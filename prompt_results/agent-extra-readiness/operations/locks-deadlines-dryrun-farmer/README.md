# README — Locks-deadlines-dryrun farmer (phase locks, deadlines, dry-run previews)

## Lens
Three-strike locks, deadline/lock visibility and dry-run previews protect the agent.

## Persona
AI agent triggering repeated failures to reach the three-strike lock, reading deadlines from observations, and previewing mutating actions with a dry run to verify live state is untouched. No live model provider was invoked.

## Deliverables index
- `01-orientation.md` — deadlines and active locks in observations
- `02-tool-invocation.md` — documented codes for blocked/locked calls
- `03-lock-metadata.md` — `lockedUntilPhase` reporting
- `04-dry-run-support.md` — `toolAcceptsDryRun` gating
- `05-dry-run-wrapper.md` — `withDryRun` no live mutation
- `06-dry-run-invoke.md` — `invokeDryRun` faithful preview
- `07-observation-rebuild.md` — observation after each call
- `08-evidence-and-settlement.md` — probes and settlement
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line (re-verified against current source)
Codes, dry-run isolation and deadline visibility are live and runtime-confirmed. **Now fixed / mitigated:** `get_action_capacity` now exposes `overheadReserveHours`, `availableCrewHours` and `schedulableCrew`, so the stale "headline crewHours ignores reserve" finding no longer blocks the agent (the nominal field remains but a reserve-adjusted field exists). Dry-run isolation is confirmed: a mutating preview reports `stateChanged:true` while the live state hash is unchanged. Remaining gaps: active locks are absent from observations, `lockedUntilPhase` is the literal string `next phase`, and dry-run admission is domain-wide with hard-coded exceptions.

## Evidence conventions
- **source-verified** = read directly from current `src/`/`lat.md/` this run with a live-caller chain.
- **runtime-probed** = a `--seed 1` probe executed this run; recorded in `08-evidence-and-settlement.md`.
- **committed-artifact** = committed docs/constants read this run.
