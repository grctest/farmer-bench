# Findings and fixes

Severity-ranked. Each row cites a file/symbol pair with its live-caller chain, or a `--seed 1` probe that was actually run.

| Severity | Finding | Evidence (source or probe) | Exact fix |
|---|---|---|---|
| Medium | Active three-strike locks absent from observation surface | observe.ts#buildObservation (grep: no lockedCalls/lockedUntilPhase) vs dispatcher.ts:285,982 | Add activeLocks to observation + cache key |
| Medium | `lockedUntilPhase` is literal 'next phase', not a concrete phase | dispatcher.ts:982,1195 | Compute and emit the actual next phase id |
| Medium | Dry-run admission is domain-wide with ad-hoc exceptions | registry.ts#toolAcceptsDryRun:225-228, DRY_RUN_DOMAINS:210-222; dispatcher.ts:1230-1242,1352-1364 | Per-tool safe allowlist |
| Low | `get_action_capacity` headline crewHours is unreserved | registry/scheduler.ts:245-250 vs :261 (also prompt 11) | Make crewHours reserve-adjusted or rename field |

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
