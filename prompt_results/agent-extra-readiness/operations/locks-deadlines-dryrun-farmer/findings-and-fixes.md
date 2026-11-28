# Findings and fixes

Severity-ranked. Every row cites a current-source `path:symbol` pair with its live-caller chain, or a `--seed 1` probe executed this run.

| Severity | Finding | Evidence (label) | Exact fix |
|---|---|---|---|
| Medium | Active three-strike locks absent from observation surface | `observe.ts#buildObservation` (no lock field) vs `dispatcher.ts#ToolSession:286-287` (source-verified) | Add `activeLocks` to observation + cache key |
| Medium | `lockedUntilPhase` is the literal `'next phase'`, not a concrete phase id | `dispatcher.ts:985,1198`; runtime-probed `isRealPhase:false` (source-verified + runtime-probed) | Compute and emit the actual next phase id from `advancePhase`/`sessionPhase` |
| Medium | Dry-run admission is domain-wide with hard-coded ad-hoc exceptions | `registry.ts#toolAcceptsDryRun:225-228`, `#DRY_RUN_DOMAINS:210-222`, `dispatcher.ts:1033-1049`, exceptions `:1230-1242,1352-1364` (source-verified) | Per-tool `dryRunnable` allowlist; keep domains as a fast filter |
| Low | No post-lock observation probe was run this pass | `01-orientation.md`, `07-observation-rebuild.md` source-only (source-verified) | Add a `--seed 1` probe that locks a tool then calls `get_observation` |

## Now fixed / resolved vs. the prior audit
- **Headline `crewHours` ignores reserve** — mitigated: `get_action_capacity` now also emits `overheadReserveHours` (1.36 at seed 1), `availableCrewHours` (5.66) and `schedulableCrew` (1), so the agent can see the binding limit. The stale Medium finding is removed; the nominal `crewHours` field remains but is no longer the only signal. **runtime-probed**.
- **Dry run may mutate live state** — disproven: `invokeDryRun` clones state/args and returns the original state (`dry-run.ts:27-57`); a mutating preview reported `stateChanged:true` with an unchanged live hash. **runtime-probed**.
- **Result-code taxonomy / three-strike lock** — confirmed live: `UNKNOWN_TOOL → UNKNOWN_TOOL → LIMIT_REACHED`. **runtime-probed**.
- **Deadlines in observation** — confirmed present (`observe.ts:2210,2435,2768,2830`); not a finding.

## Evidence conventions
- **source-verified** = current `src/`/`lat.md/` read this run with a live-caller chain.
- **runtime-probed** = `--seed 1` probe executed this run (see `08-evidence-and-settlement.md`).
- **committed-artifact** = committed docs/constants read this run.
