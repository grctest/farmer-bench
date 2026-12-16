# Observability-fidelity farmer — agent-readiness audit

Lens: fidelity levels edit only the prompt view and never canonical state or tool payloads. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The projection is pure and runs after the handler's state has been committed, so no fidelity level can change canonical state or settlement. Gaps: the observability `reportKey` hashes the unsalted run seed, the delayed view keeps the current-day transcript, and noisy herd health is not clamped.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Canonical baseline | [01-canonical-baseline.md](01-canonical-baseline.md) | `full` returns the input observation unchanged. |
| 2 | Prompt view | [02-prompt-view.md](02-prompt-view.md) | `applyObservability` copies and filters; it never writes. |
| 3 | Observation build | [03-observation-build.md](03-observation-build.md) | `buildObservation` is canonical; the transform runs at the dispatcher/prompt boundary. |
| 4 | Tool payloads | [04-tool-payloads.md](04-tool-payloads.md) | Read payloads are projected; mutation payloads are not. |
| 5 | Alerts | [05-alerts.md](05-alerts.md) | Alerts are filtered/added, never derived from hidden truth. |
| 6 | Round trip | [06-round-trip.md](06-round-trip.md) | State commits before projection, so identical calls mutate identically. |
| 7 | Settlement | [07-settlement.md](07-settlement.md) | Cash/NAV/outcomes cannot depend on the view. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Deterministic; no committed cross-level A/B. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
