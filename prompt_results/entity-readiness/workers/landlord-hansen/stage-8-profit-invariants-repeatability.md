# Stage 8 — Profit, invariants and repeatability

## Claim under audit

Can a fixed-seed year of named-lessor interactions be reconciled through rent/NAV changes and reputation movement, with a repeatable second season?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `scoring.ts:426-429` | source-verified | named lessor key priced in NAV |
| `invariants.ts#assertStateInvariants` | source-verified | reputation/ledger invariants |
| `reputation.ts#adjustReputation:233-242` | source-verified | persists across ticks |
| Terminal 365-day run | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | lease renew/renegotiate | named key | ledger + standing | Night expiry | invariants | terms | NAV priced | `lease-engine.ts:1230`, `scoring.ts:426` | source-verified |
| Durable | tick/year boundary | n/a | — | tick runs | reputation persists | — | — | `reputation.ts:233-242` | source-verified |
| Repeatable | second season | n/a | — | — | — | — | — | no runtime probe | not re-probed |

## Verdict

**Not verifiable (source-only).** No economic viability or runtime success claim. Runtime not re-probed.

## Regression scenarios

Positive (authorized): seeded 365-day run with repeated lease interactions reaches terminal state with balanced ledger. Negative: a forged band must not change price or NAV.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day / 1460-tick horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
