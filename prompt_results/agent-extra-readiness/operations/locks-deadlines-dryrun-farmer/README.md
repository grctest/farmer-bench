# Locks-deadlines-dryrun farmer — agent-readiness audit

Lens: phase locks, deadline visibility and dry-run previews protect the agent. Persona: an AI
agent provoking the three-strike lock, reading deadlines and previewing actions on a fixed-seed
run through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The three-strike lock returns `lockedUntilPhase`, deadlines are
published as typed observations, and dry runs clone state and return the original untouched.
Active locks are not visible before the agent trips them, the lock horizon is a string rather
than a tick, and dry-run isolation does not cover the mutable grid/rollup context.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Deadlines visible; active locks not. |
| 2 | Tool invocation | [02-tool-invocation.md](02-tool-invocation.md) | Documented codes per blocked call. |
| 3 | Lock metadata | [03-lock-metadata.md](03-lock-metadata.md) | `lockedUntilPhase: 'next phase'`, per failure key. |
| 4 | Dry-run support | [04-dry-run-support.md](04-dry-run-support.md) | Domain allowlist, not per-tool safety. |
| 5 | Dry-run wrapper | [05-dry-run-wrapper.md](05-dry-run-wrapper.md) | `withDryRun` swaps in cloned state/args. |
| 6 | Dry-run invoke | [06-dry-run-invoke.md](06-dry-run-invoke.md) | Preview digest and changed sections. |
| 7 | Observation rebuild | [07-observation-rebuild.md](07-observation-rebuild.md) | Deadline slice rebuilt per observation. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Unit coverage exists; no lock/deadline probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
