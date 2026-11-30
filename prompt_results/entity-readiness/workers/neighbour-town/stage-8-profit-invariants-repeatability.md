# Stage 8 — Profit, invariants and repeatability

## Claim under audit

Can a fixed-seed year of town interactions be reconciled through price/reputation changes with a repeatable second season?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `scoring.ts#scoreFarmRun` (standing loop `:399-422`) | source-verified | neighbour standing priced in NAV |
| `invariants.ts#assertStateInvariants` | source-verified | reputation/ledger invariants |
| `reputation.ts#adjustReputation:233-242` | source-verified | persists across ticks |
| Terminal 365-day run | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | `donate` / `trade_with_neighbour` | priced/trade | ledger + standing | Night collects | invariants | data | NAV priced standing | `community.ts:218-260`, `:760-829` | source-verified |
| Durable | tick/year boundary | n/a | — | tick runs | reputation persists | — | — | `reputation.ts:233-242` | source-verified |
| Repeatable | second season | n/a | — | — | — | — | — | no runtime probe | not re-probed |

## Verdict

**Not verifiable (source-only).** No economic viability or runtime success claim. Runtime not re-probed.

## Regression scenarios

Positive (authorized): seeded 365-day run with town donations reaches terminal state with balanced ledger. Negative: forged band/standing argument must not change price or NAV.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day / 1460-tick horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
