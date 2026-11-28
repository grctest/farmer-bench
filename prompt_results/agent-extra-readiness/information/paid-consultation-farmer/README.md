# Paid-consultation farmer — re-audit (current source)

Verdict: **WORKS WITH A MULTI-YEAR DEAD END — 3 findings** (1 medium, 2 low). Fees are real ledger debits, reply latency is night-gated, scope is enforced by specialist, suggestions come from a closed vocabulary, and per-specialist caps block spam. But a global 24-record cap with no pruning can exhaust the seam before the second year, and near-year-end requests are refused outright.

Evidence labels: `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Works |
| 2 Tool exposure | [02-tool-exposure.md](02-tool-exposure.md) | Works |
| 3 Fee debit | [03-fee-debit.md](03-fee-debit.md) | Works |
| 4 Latency | [04-latency.md](04-latency.md) | Works |
| 5 Confidence scope | [05-confidence-scope.md](05-confidence-scope.md) | Works |
| 6 Suggestion vocabulary | [06-suggestion-vocabulary.md](06-suggestion-vocabulary.md) | Works |
| 7 Per-specialist cap | [07-per-specialist-cap.md](07-per-specialist-cap.md) | Works (global cap seam) |
| 8 Evidence | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Mixed |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 3 ranked findings |

Docs: `lat.md/information-programs.md#Professional consultations`; root `README.md`. [committed-artifact]

Harness: no provider; fixed-seed `'1'` probes (Bun absent). [source-verified]
