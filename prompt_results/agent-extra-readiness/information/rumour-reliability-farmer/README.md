# Rumour-reliability farmer — agent-readiness audit

Lens: rumours carry a usable trust signal and event knowledge flags actually change decisions. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Rumours are deterministic, non-empty and carry a published reliability band; event attendance really grants a persisted flag. But no engine decision consumes a rumour, and flags only tighten paid-advice fidelity, where a 0.25-unit band rounding can swallow the effect.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_observation` returns seven rumours with reliability; flags and offers are listed. |
| 2 | Seeded generation | [02-seeded-generation.md](02-seeded-generation.md) | `seededBriefingRumours` is deterministic on the `advice` stream. |
| 3 | Trust signal | [03-trust-signal.md](03-trust-signal.md) | Band is published and used to draw the price claim; `rumourTruthRate` has no consumer. |
| 4 | Tool exposure | [04-tool-exposure.md](04-tool-exposure.md) | `attend_event` is registered at order 85, phase `*`. |
| 5 | Event flags | [05-event-flags.md](05-event-flags.md) | Attendance persists `knowledgeFlags` and charges fee/hours. |
| 6 | Flag effect | [06-flag-effect.md](06-flag-effect.md) | Only consumer is advice fidelity; no risk rate or work order reads flags. |
| 7 | Decision and settlement | [07-decision-settlement.md](07-decision-settlement.md) | No rumour or flag reaches a settlement gate. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Deterministic metadata exists; no counterfactual lane prices flags. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
