# Stage 3 — Standing and effect

## Claim under audit

Do the reputation helpers change a real processor payout from persisted standing, and is a term applied?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#reputationPriceMultiplier:106-109` | source-verified | `0.95 + score/1000` → 50=1.000, 0=0.950, 100=1.050 |
| `reputation.ts#reputationTermsMultiplier:112-114` | source-verified | `0.9 + score/500` → 50=1.000 |
| `buyer-standing.ts#getBuyerStanding:81-124` | source-verified | blends reputation + delivery + regulator factor |
| `markets.ts:1300-1303,1376-1378` | source-verified | processor price multiplier applied to welfare/transport payout |
| `markets.ts` term search | source-verified (absent) | no `termsMultiplier` at processor outlet (P-03) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `send_to_processing` | price from standing | `welfareAdjustedPayoutCents = base × priceMultiplier` | n/a | reputation persisted | payout in data | receivable at adjusted amount | `markets.ts:1376-1378` | source-verified |
| Terms | processor outlet | no term consumer | none | n/a | n/a | n/a | n/a | `reputation.ts#reputationTermsMultiplier` | source-verified (gap) |

## Verdict

**Mostly functional.** Price effect is real and state-derived; no processor term consumer (**P-03**). Caller cannot forge a score/band/multiplier (`ignoredArgs` at `markets.ts:1305-1319`). Runtime not re-probed.

## Regression scenarios

Positive: score 0 yields a lower payout than score 50 for the same herd. Negative: a forged `priceMultiplier` argument changes the payout; test must fail.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `VALUE_ADDED_PENDING_EXPIRY_DAYS`. Open finding(s) carried here: `P-03`. No runtime provider or full suite was run.
