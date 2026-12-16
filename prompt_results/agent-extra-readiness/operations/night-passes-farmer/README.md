# Night-passes farmer — agent-readiness audit

Lens: standing Night rules and nightly scheduler passes execute in order. Persona: an AI agent
registering standing Night rules and watching the Night pass on a fixed-seed run through the
public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The Night runner is wired into the scheduler system at the Night
phase, runs its five fixed passes before the rules, and executes five of six rule kinds with
real asset effects. The `security` rule kind can only produce a notice, never a state change.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Rule kinds and bound assets are visible. |
| 2 | Rule kinds | [02-rule-kinds.md](02-rule-kinds.md) | Six kinds; `security` maps to a notice-only asset. |
| 3 | Night runner | [03-night-runner.md](03-night-runner.md) | Five passes then rules in array order. |
| 4 | Tick wiring | [04-tick-wiring.md](04-tick-wiring.md) | Runs inside `scheduler` when `completedClock.phase === 'night'`. |
| 5 | Capital rules | [05-capital-rules.md](05-capital-rules.md) | Asset effects mutate state; two kinds notice only. |
| 6 | Scheduler passes | [06-scheduler-passes.md](06-scheduler-passes.md) | Automation precedes dispatch in the same system. |
| 7 | Notice seam | [07-notice-seam.md](07-notice-seam.md) | `no_execution_seam` is unbound-asset, not missing code. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Executions become persisted notices; no kind-coverage test. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
