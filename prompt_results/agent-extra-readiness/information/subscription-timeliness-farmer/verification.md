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

## Enhancement pass

### Re-verified (source-verified)

- F1: `get_subscriptions.noiseMultiplier` is the product over all active subscriptions (`info-economy.ts:568-572`, `info-subscriptions.ts:158-169`) while `sourceNoiseMultipliers` uses `adviceSubscriptionMultiplier` per source (`info-economy.ts:573-583`, `info-subscriptions.ts:252-287`).
- F2: `get_weather_forecast` tightens only by `weatherSensorMultiplier` (`observe.ts:536-568`) and uses `weather_premium` only for band detail (`:543-547, :580, :587-598`); corrected scope - the subscription multiplier also reaches scouting (`info-subscriptions.ts:207-222`), not just `get_advice`.
- F3: `availableSubscriptions` still has no `enablingTool` (`engine/observe.ts:3043-3049`) while the block's only pointer is `get_advice` (`:3073`); `get_info_value` prices offers with `enablingTool: 'subscribe'` (`info-value.ts:164-170`).

### Could not be re-verified

- The fixed-seed 365-day A/B (prompt parity, actual noise reduction, economic payoff): no dispatcher probe authorized. Runtime not re-probed.
- Whether narrowing forecast intervals by subscription would double-tighten with `weatherSensorMultiplier`: needs the runtime stack, flagged in F2's fix note.

### Read / grep queries used

- `grep 'samplingConditions'` (unrelated hit; discarded)
- Direct reads: `tools/registry/info-economy.ts:430-589`, `engine/info-subscriptions.ts:130-287`, `tools/registry/observe.ts:520-639`, `engine/observe.ts:3010-3109`, `tools/registry/info-value.ts:140-189`.

### Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | 3 findings (all original) |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Runtime not re-probed; fixed setup unchanged (seed 42, current ruleset, "standard diversified farm", 365 days).
