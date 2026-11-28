# Honest-advice-reader farmer — re-audit (current source)

Verdict: **GUARD HOLDS WITH ONE LEAK — 3 findings** (1 high, 2 low). `adviceObservation` no longer publishes an exact error, and the hidden `truth`/`noise` never reach the tool layer. However `get_advice` publishes a `heatRisk` boolean computed from the exact hidden daily maximum, which is an indirect threshold disclosure outside the sanitized observation shape.

Evidence labels: `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Works |
| 2 Tool exposure | [02-tool-exposure.md](02-tool-exposure.md) | Works |
| 3 Source catalog | [03-source-catalog.md](03-source-catalog.md) | Works |
| 4 Observation shape | [04-observation-shape.md](04-observation-shape.md) | Works |
| 5 Error reconstruction | [05-error-reconstruction.md](05-error-reconstruction.md) | Fixed (no reconstruction) |
| 6 Bias and conflict | [06-bias-and-conflict.md](06-bias-and-conflict.md) | Works |
| 7 Settlement check | [07-settlement-check.md](07-settlement-check.md) | Leak at heat topic |
| 8 Evidence | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Mixed |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 3 ranked findings |

Docs: `lat.md/information-programs.md#Advice and rumours`, `lat.md/providers.md#Fidelity and perturbation`; root `README.md`. [committed-artifact]

Harness: no live provider; fixed-seed `'1'` inline probes with `node --experimental-strip-types` (Bun absent). [source-verified]
