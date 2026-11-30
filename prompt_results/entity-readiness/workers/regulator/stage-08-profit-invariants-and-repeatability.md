# Stage 8 — Profit, invariants and repeatability

## Claim under audit

Can a fixed-seed year of regulator consequences be reconciled through price/term changes and reputation movement, with a repeatable second season?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `buyer-standing.ts:100-116` | source-verified | regulator factor applied to every sale quote |
| `reputation.ts#adjustReputation:233-242` | source-verified | bounded write persists across ticks |
| `invariants.ts#assertStateInvariants` | source-verified | reputation/ledger invariants |
| Terminal 365-day run | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | priced sale | buyer resolver | adjusted ledger sale | Night | invariants | quote | balanced ledger | `buyer-standing.ts:100-116` | source-verified |
| Durable | tick/year boundary | n/a | — | tick runs | reputation persists | — | — | `reputation.ts:233-242` | source-verified |
| Repeatable | second season | n/a | — | — | — | — | — | no runtime probe | not re-probed |

## Verdict

**Not verifiable (source-only).** Price/term effect and persistence are source-verified; no economic viability or runtime success claim. Runtime not re-probed.

## Regression scenarios

Positive (authorized): seeded 365-day run with compliance events reaches terminal state with balanced ledger. Negative: forged band must not change multipliers.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day / 1460-tick horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `POLLUTION_RIDER_PREMIUM_RATE`, `REPUTATION_TRUSTED_MIN_SCORE`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
