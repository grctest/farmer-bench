# Paid-consultation farmer — agent-readiness audit

Lens: consultation fee, delivery latency, confidence scope and per-specialist cap all hold. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The fee is a real ledger debit, replies resolve only on the Night at or after `arrival`, topics are scope-checked against the specialist, and suggestions come from a closed list. Gaps: the annual and per-specialist caps are counted from retained records, so retention pruning can reset them; and most replies are not grounded in any farm state.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Status lists specialists, fees, lags, accuracy, bias, conflict, topics and caps. |
| 2 | Tool exposure | [02-tool-exposure.md](02-tool-exposure.md) | `manage_consultation` at order 92.6, phase `M/A/E`. |
| 3 | Fee debit | [03-fee-debit.md](03-fee-debit.md) | `requestConsultation` posts `professional_fees`/`cash`; vet fee scales with standing. |
| 4 | Latency | [04-latency.md](04-latency.md) | `advanceConsultationNight` delivers only when the clock reaches `arrival`. |
| 5 | Confidence scope | [05-confidence-scope.md](05-confidence-scope.md) | Topic is validated per specialist; confidence is accuracy×brief quality. |
| 6 | Suggestion vocabulary | [06-suggestion-vocabulary.md](06-suggestion-vocabulary.md) | Closed `CONSULT_SUGGESTIONS`; suggestion is a function of the same draw as confidence. |
| 7 | Per-specialist cap | [07-per-specialist-cap.md](07-per-specialist-cap.md) | 6/specialist/year and 24/year, but counted from retained records. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Deterministic; no committed counterfactual. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
