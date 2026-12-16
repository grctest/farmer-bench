# Fidelity level - agent-readiness audit

Lens: full/noisy/delayed/missing views change only what the model sees.
Persona: an AI agent runs the same fixed seed (`--seed 1`) under all four
fidelity levels and checks that only its view changes - state and settlement
stay identical - while delayed views leak no current-day records and missing
views keep counts consistent.

**Verdict: READY-WITH-GAPS.** All four levels are implemented as pure view transforms with live dispatcher callers, and `full` is the identity. But `delayed` defers only notices, postings, events and expired alerts (cash, work orders, deadlines and readiness stay current), and `missing` re-publishes notice counts without recomputing `actionableNotices`/`noticesDropped`, so the view can desync itself.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | Applied at the dispatcher/prompt boundary. |
| 2 | View application | [02-view-application.md](02-view-application.md) | Four levels, pure copies. |
| 3 | Full fidelity | [03-full-fidelity.md](03-full-fidelity.md) | Identity return. |
| 4 | Noisy fidelity | [04-noisy-fidelity.md](04-noisy-fidelity.md) | Values only, ids/counts kept. |
| 5 | Delayed fidelity | [05-delayed-fidelity.md](05-delayed-fidelity.md) | Scoped deferral, not total. |
| 6 | Missing fidelity | [06-missing-fidelity.md](06-missing-fidelity.md) | Counts partly corrected. |
| 7 | Action and settlement | [07-action-and-settlement.md](07-action-and-settlement.md) | Settlement uses canonical state. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Parity is tested per lat.md, no artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
