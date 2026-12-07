# Verification

## What was verified

- `subscribe` is registered, routed, checks duplicates/cash/hours, and debits cash through `payCash`.
- Active subscription records persist and are filtered by `infoNotExpired`.
- `advisedVisitCostCents` waives the fee only for covered sources and the ledger is untouched at zero cost.
- `advisedLagDays` reduces both `dueAt` and the staleness noise for covered sources.
- `adviceSubscriptionMultiplier` and `scoutingSubscriptionMultiplier` are live in advice and scouting noise.
- A delivered price signal is the only path to a bounded spot-sale adjustment.

## What was not verified

- No fixed-seed 365-day A/B was executed; no dispatcher probe is authorized. Runtime evidence is "not re-probed".
- The exact economic payoff of a subscription versus its cost was not simulated.

## Queries used

- `rg -n "subscriptionNoiseMultiplier|advisedLagDays|advisedVisitCostCents|adviceSubscriptionMultiplier|scoutingSubscriptionMultiplier|hasActiveSubscription|activeSubscriptions|pruneExpiredSubscriptions" src/farmbench`
- Direct reads of `info-subscriptions.ts`, `info-economy.ts`, `info-advice.ts`, `observe.ts`, `market-advice.ts`.

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. The prompt persona mentions `--seed 1`; neither seed was executed.
