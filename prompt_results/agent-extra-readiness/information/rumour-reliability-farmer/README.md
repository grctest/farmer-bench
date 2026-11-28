# Rumour-reliability farmer — re-audit (current source)

Verdict: **WORKS WITH 3 WEAKNESSES — 3 findings** (2 medium, 1 low). Rumours are deterministically generated and delivered, events persist knowledge flags, and `knowledgeFlagReduction` has a live consumer. But the published trust signal conflates reliability with a seeded draw, briefing rumours are never marked stale, and the flag's only live effect is advice fidelity rather than a physical risk rate.

Evidence labels: `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Works |
| 2 Seeded generation | [02-seeded-generation.md](02-seeded-generation.md) | Works |
| 3 Trust signal | [03-trust-signal.md](03-trust-signal.md) | Weak |
| 4 Tool exposure | [04-tool-exposure.md](04-tool-exposure.md) | Works |
| 5 Event flags | [05-event-flags.md](05-event-flags.md) | Works |
| 6 Flag effect | [06-flag-effect.md](06-flag-effect.md) | Advice-only |
| 7 Decision & settlement | [07-decision-and-settlement.md](07-decision-and-settlement.md) | Partial |
| 8 Evidence | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Mixed |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 3 ranked findings |

Docs: `lat.md/information-programs.md#Advice and rumours`; root `README.md`. [committed-artifact]

Harness: no provider; fixed-seed `'1'` inline probes (Bun absent). [source-verified]
