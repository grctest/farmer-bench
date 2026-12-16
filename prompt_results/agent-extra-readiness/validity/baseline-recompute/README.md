# Baseline recompute audit

Lens: baselines are re-run from committed seeds, not trusted as supplied
evidence.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Input parse | [02-input-parse.md](02-input-parse.md) |
| 3 Committed-seed rerun | [03-committed-seed-rerun.md](03-committed-seed-rerun.md) |
| 4 Hash check | [04-hash-check.md](04-hash-check.md) |
| 5 NAV check | [05-nav-check.md](05-nav-check.md) |
| 6 Trust probe | [06-trust-probe.md](06-trust-probe.md) |
| 7 Release decision | [07-release-decision.md](07-release-decision.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

`evaluateRecomputedBaselineReleaseGate` is a real recompute: it re-runs each committed
baseline driver and the survivalist heuristic, compares NAV, finalHash and
outcome, and only then applies beatability. The non-recomputed
`evaluateBaselineReleaseGate` is still exported and still accepts supplied
values, and the whole baseline gate sits outside V1-V9, so `farmbench publish`
never sees it.

## Sources read

`lat.md/validity-evidence.md#Baselines`; code:
`src/farmbench/validity/baselines.ts`, `scripts/validity-gates.ts` (baseline
wiring), `scripts/release.ts` (`--baseline committed`).
