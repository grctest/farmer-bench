# Fail-fast invariant farmer — agent-readiness audit

Lens: every mutation boundary funnels through the fail-fast invariant hub. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The hub is live at tool commits (dispatcher, both direct and session paths), Night ticks, run creation/restore, persisted snapshot reads, effects and scheduler settlement. Gaps: mid-day (M/A/E) ticks skip the full hub by default, and the typed canonical-envelope helpers have no production caller.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Observation and enabling tools precede mutations. |
| 2 | Tool commit boundary | [02-tool-commit-boundary.md](02-tool-commit-boundary.md) | `invokeToolCore` runs the hub on every changed state. |
| 3 | Night tick boundary | [03-night-tick-boundary.md](03-night-tick-boundary.md) | Night close validates the whole hub. |
| 4 | Canonical envelope | [04-canonical-envelope.md](04-canonical-envelope.md) | Envelope helpers exist but no production seam calls them. |
| 5 | Persisted read boundary | [05-persisted-read-boundary.md](05-persisted-read-boundary.md) | `parseSnapshotRow` re-hashes and runs the hub. |
| 6 | Delegated validators | [06-delegated-validators.md](06-delegated-validators.md) | Per-domain modules run from one hub; mid-day cadence skips them. |
| 7 | Fail-fast enforcement | [07-fail-fast-enforcement.md](07-fail-fast-enforcement.md) | Failures reject the envelope/commit; no swallow path found. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Deterministic; no committed counterfactual. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
