# Stage 5 — Reputation consequences

## Claim under audit

Does a settled processor delivery record standing that the next sale reads, and is the write live and bounded?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `markets.ts:1425-1434` | source-verified | computes before/after score around the standing write |
| `markets.ts:1426-1430` | source-verified | `recordWelfareReputation(state, herd.id, welfare.score)` called on success |
| `reputation.ts#recordWelfareReputation:366-378` | source-verified | delegates to `recordProcessorStanding` (+1 ≥50; negative below) |
| `reputation.ts#recordProcessorStanding:301-307` | source-verified | bounded `adjustReputation` on `COUNTERPARTY.processor` |
| `reputation.ts#adjustReputation:199-242` | source-verified | clamps 0..100, persists |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Executed | successful `send_to_processing` | admission gates pass | `recordWelfareReputation` writes processor key | n/a | reputation persisted | before/after in data | receivable + standing | `markets.ts:1426-1449` | source-verified |
| Effective | next sale | reads new score | repriced payout | n/a | score persists | multiplier in sale data | — | `markets.ts:1300-1303` | source-verified |
| Residue | payout-derived credit | not implemented | welfare-derived delta only | n/a | — | — | — | P-02 caveat | source-verified |

## Verdict

**Mostly functional — P-02 and P-04 RESOLVED.** A live, bounded standing write now fires on sale; the delta is welfare-derived rather than payout-derived. Runtime not re-probed.

## Regression scenarios

Positive: two sequential sales move the processor score and the second payout reflects it. Negative: a failed delivery leaves the score unchanged.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `VALUE_ADDED_PENDING_EXPIRY_DAYS`. Open finding(s) carried here: `P-02`, `P-04`. No runtime provider or full suite was run.
