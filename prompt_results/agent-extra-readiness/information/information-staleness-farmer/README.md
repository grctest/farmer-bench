# Information-staleness farmer — re-audit (current source)

Verdict: **WORKS — 3 findings** (1 medium, 2 low). The 365-day dating primitives are shared and correct, expiry is consulted before use, imagery alerts fire pre-expiry with a callable enabling tool, and letters are flagged pre-due. Advice reads, however, are flagged only after expiry, and one imagery gate is stricter than the shared freshness predicate.

Evidence labels: `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Works |
| 2 Dating primitives | [02-dating-primitives.md](02-dating-primitives.md) | Works |
| 3 Expiry check | [03-expiry-check.md](03-expiry-check.md) | Works |
| 4 Pre-expiry imagery alerts | [04-preexpiry-imagery-alerts.md](04-preexpiry-imagery-alerts.md) | Works |
| 5 Enabling tool | [05-enabling-tool.md](05-enabling-tool.md) | Works |
| 6 Advice and letters | [06-advice-and-letters.md](06-advice-and-letters.md) | Partial |
| 7 Decision effect | [07-decision-effect.md](07-decision-effect.md) | Works with seam |
| 8 Evidence | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Mixed |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 3 ranked findings |

Docs: `lat.md/information-programs.md#Information dating`, `lat.md/crops.md#Precision imagery and decision support`; root `README.md`. [committed-artifact]

Harness: no provider; fixed-seed probes with `node --experimental-strip-types` (Bun absent). [source-verified]
