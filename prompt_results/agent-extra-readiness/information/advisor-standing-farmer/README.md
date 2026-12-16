# Advisor-standing farmer — agent-readiness audit

Lens: published advisor standing bands are a live trust signal that changes advice weighting without leaking hidden truth. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: NOT READY.** Standing is computed and displayed, but the weight it produces only changes the qualifier sentence and the echoed `appliedWeighting` number. No advice line, work order or settlement reads it. There is also no advisor-specific standing: the band is the farm's own cash/debt posture.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Standing contract | [01-standing-contract.md](01-standing-contract.md) | `standingRating` derives good/watch/poor from cash, debt and line. |
| 2 | Advice shaping | [02-advice-shaping.md](02-advice-shaping.md) | `STANDING_WEIGHT` only selects qualifier prose. |
| 3 | Tool surface | [03-tool-surface.md](03-tool-surface.md) | `get_advice` and `get_standing` both publish the band. |
| 4 | Weighting change | [04-weighting-change.md](04-weighting-change.md) | Changing the band changes no advice line. |
| 5 | Truth guard | [05-truth-guard.md](05-truth-guard.md) | No `truth` field in any advice payload. |
| 6 | Reputation link | [06-reputation-link.md](06-reputation-link.md) | Counterparty reputation is live at sale; standing is not connected. |
| 7 | Decision | [07-decision.md](07-decision.md) | No work order or field status reads the band. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Display-only; no committed counterfactual. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
