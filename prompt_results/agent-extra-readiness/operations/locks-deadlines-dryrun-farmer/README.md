# Locks-deadlines-dry-run farmer audit

Lens: phase locks, deadline visibility and dry-run previews protect the agent. Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Overall verdict

**Partially functional.** Three-strike locks, `lockedUntilPhase` metadata, deadline observations and dry-run previews are all implemented and reachable. Gaps: dry-run clones state and args but not the mutable invocation context; the dry-run domain list has two authorities; active lock state is not in the default observation/briefing (only `get_observation` telemetry).

**Technical result:** lock counters, lock rejection metadata and preview isolation of `state` are live.
**Economic result:** a preview cannot move cash or NAV through the state clone; the residual risk is context (rollup cache / db handle) shared with the live session.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partial (locks not in default view) |
| 2 Tool invocation | [stage-2-tool-invocation.md](stage-2-tool-invocation.md) | Functional |
| 3 Lock metadata | [stage-3-lock-metadata.md](stage-3-lock-metadata.md) | Functional on rejection |
| 4 Dry-run support | [stage-4-dryrun-support.md](stage-4-dryrun-support.md) | Partial (duplicate authority) |
| 5 Dry-run wrapper | [stage-5-dryrun-wrapper.md](stage-5-dryrun-wrapper.md) | Partial (context not isolated) |
| 6 Dry-run invoke | [stage-6-dryrun-invoke.md](stage-6-dryrun-invoke.md) | Functional |
| 7 Observation rebuild | [stage-7-observation-rebuild.md](stage-7-observation-rebuild.md) | Partial |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Not verifiable at runtime |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Verification: [verification.md](verification.md).

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

Re-verification against current source confirmed F10-1, F10-2 and F10-3 and added one new Low finding (NEW-01). Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new. Runtime not re-probed (seed 42, standard diversified farm, 365 days).

## Key sources

- `src/farmbench/runner/dispatcher.ts#invokeTool`, `#invokeToolCore`, `#phaseLockRecovery`
- `src/farmbench/tools/dry-run.ts#invokeDryRun`, `#withDryRun`
- `src/farmbench/tools/registry.ts#toolAcceptsDryRun`
- `lat.md/error-model.md#Tool result codes`, `lat.md/tool-domains.md#Dry run`, `lat.md/tools.md#Observations`
