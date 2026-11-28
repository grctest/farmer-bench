# Stage 5 — Manage-markets route

## Claim under audit

Do the `manage_markets action=bid` and `action=weight` dispatcher routes exist and return real state, not just notices?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/market-rhythm.ts#marketRhythmToolEntries:24-100` | source-verified | one `manage_markets` tool with actions `enable`/`calendar`/`bid`/`weight` |
| `bid` case | source-verified | returns `data:{crop,bidCents}`; state unchanged |
| `weight` case | source-verified | returns class/advice/target; state unchanged |
| Seed plumbing | source-verified | `context.seed ?? 'farmbench'` (CB-03) |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_markets` (markets, M/A/E) | one provider-visible entry | read-only for bid/weight | n/a | unchanged | real computed data | no cash | `market-rhythm.ts#marketRhythmToolEntries` | source-verified |

The routes exist and return real computed data (not notice-only stubs), but they are read-only. **CB-01** and **CB-03**.

## Verdict

**Partially functional (source)** — real data, no settlement. Runtime not re-probed.

## Regression scenarios

Positive: `action=bid` returns a deterministic nonzero bid. Negative: the route returns a notice with no data; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
