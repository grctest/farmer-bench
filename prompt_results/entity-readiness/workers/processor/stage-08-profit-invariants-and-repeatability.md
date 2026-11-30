# Stage 8 — Profit, invariants and repeatability

## Claim under audit

Can a fixed-seed year of processor sales be reconciled through payouts and reputation movement, with a repeatable second season?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `markets.ts:1408-1424` | source-verified | balanced receivable/livestock_sales ledger entry |
| `markets.ts:1396-1407` | source-verified | dated `kind:'processing'` receivable collected on pickup day |
| `reputation.ts:199-242` | source-verified | bounded write persists across ticks |
| `invariants.ts#assertStateInvariants` | source-verified | ledger/reputation invariants |
| Terminal 365-day run | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | `send_to_processing` | sale gates pass | receivable + herd removal + standing | Night collection | balanced ledger | payout data | NAV includes receivable | `markets.ts:1389-1449` | source-verified |
| Durable | tick/year boundary | n/a | — | tick runs | reputation/ledger persist | — | — | `reputation.ts:233-242` | source-verified |
| Repeatable | second season | n/a | — | — | — | — | — | no runtime probe | not re-probed |

## Verdict

**Not verifiable (source-only).** Settlement and persistence are source-verified; no economic viability or runtime success claim. Runtime not re-probed.

## Regression scenarios

Positive (authorized): seeded 365-day run with repeated processor sales reaches terminal state with balanced ledger. Negative: a rejected sale leaves ledger/score unchanged.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day / 1460-tick horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `VALUE_ADDED_PENDING_EXPIRY_DAYS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
