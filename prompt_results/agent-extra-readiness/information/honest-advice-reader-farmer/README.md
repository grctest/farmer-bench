# Honest-advice-reader farmer — agent-readiness audit

Lens: `get_advice` never reveals hidden truth, even indirectly, so a published absolute error must not let an agent reconstruct the concealed value. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: NOT READY.** Advice readings do not publish the hidden `truth` field, and the error band is derived only from published parameters, but the advice read id embeds the raw run seed and the noise draw is shared by every topic from one source in one phase/day, so another topic's hidden truth is algebraically recoverable once one published truth anchors the draw.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Observation lists all eight sources and names `get_advice`. |
| 2 | Tool exposure | [02-tool-exposure.md](02-tool-exposure.md) | Registered at order 54, phase `*`, dispatched; not a free read. |
| 3 | Source catalog | [03-source-catalog.md](03-source-catalog.md) | `PUBLISHED_ADVICE_SOURCES` carries no truth field. |
| 4 | Observation shape | [04-observation-shape.md](04-observation-shape.md) | `AdviceObservation` conceals truth/noise, but the handler republishes truth-derived extras. |
| 5 | Error reconstruction | [05-error-reconstruction.md](05-error-reconstruction.md) | Band is safe; shared noise coordinate plus a published truth recovers other topics exactly. |
| 6 | Bias and conflict | [06-bias-and-conflict.md](06-bias-and-conflict.md) | Bias/conflict only scale fidelity; no ground-truth value. |
| 7 | Settlement check | [07-settlement-check.md](07-settlement-check.md) | Sale cap holds; frost gate consumes a provisional read; heat is advisory-only. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Live Night delivery exists; no full-year probe run here. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
