# Stage 3 — Fidelity effect

**Question:** does `subscriptionNoiseMultiplier` tighten actual readings once subscribed?

## Documented contract

`lat.md/information-programs.md#Sensors and subscriptions`: "`sensorNoiseMultiplier` and `subscriptionNoiseMultiplier` multiply active multipliers and clamp the product to a 0.15 floor, so stacking hardware never drives error to zero"; "Noise on scouting, weather and market signals shrinks with sensors and subscriptions."

## Traced live caller chains

`src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier` (lines 162–173) multiplies active subscription multipliers, optional `kinds` filter, floor 0.15 / cap 1. Its live callers:

1. **Scouting (real reading)** — `src/farmbench/tools/registry/info-economy.ts#scout_field_visit` order 81, `scoutingSubscriptionMultiplier(records, focus, current)` (lines 689–693) → `noiseMultiplier = max(0.15, sensorMultiplier * subscriptionMultiplier)` → `createScoutingRecord({..., noiseMultiplier})` (698–705). `scoutingSubscriptionMultiplier` (info-subscriptions.ts 211–226) delegates to `subscriptionNoiseMultiplier` with `['agronomy']` / `['weather']`. `src/farmbench/engine/scouting.ts#scoutingObservation` uses that multiplier to scale the per-analyte noise draw → `record.observation.values` (the actual reading).
2. **Free field walk (real reading)** — `src/farmbench/tools/registry/field-work.ts` `scout_field` entry (line 699), `scoutingSubscriptionMultiplier(..., 'pest', ...)` (lines 854–859) → `noiseFor(key)` scales a seeded uniform draw by `0.12 * noiseMultiplier` → `observed` pressure → `treatment.treat` via `pestEpidemiologyAdvice` (lines 861–940).
3. **Strip-trial estimate** — `src/farmbench/tools/registry/info-economy.ts` `start_strip_trial`, `subscriptionNoiseMultiplier(records, current, ['agronomy'])` (lines 988–991) → `createStripTrialRecord({..., noiseMultiplier})` → `stripTrialEstimate` interval. (Decision-facing only after the multi-year horizon settles.)
4. **Display only** — `src/farmbench/engine/observe.ts#buildObservation` line 4138 and `info-economy.ts#get_subscriptions` line 604 publish the combined multiplier.

**Advice reads use a sibling helper, not `subscriptionNoiseMultiplier` directly:** `src/farmbench/tools/registry/info-advice.ts#get_advice` calls `adviceSubscriptionMultiplier` (lines 551–556) → `fidelityMultiplier` (560–569) → `noise = (uniform*2-1)*fidelityMultiplier*stalenessMultiplier` (581–597) → `adviceObservation(..., noise, fidelityMultiplier)` (598–603). `adviceObservation` (`src/farmbench/engine/info-network.ts#adviceObservation`, lines 429–468) folds `noise` into `value` and `fidelityMultiplier` into `errorBand`. So the paid subscription changes both the read value and its band, for the source it covers.

`coveredNoiseMultiplier` (info-subscriptions.ts 233–249) requires both `coveredSourceIds.includes(sourceId)` and a matching kind, with the same 0.15 floor; `adviceSubscriptionMultiplier` (256–296) returns 1 when no active subscription covers the source. The prior "unmatched kind gets `advisory` fidelity" bug is fixed in current source.

## What works

The subscription fidelity multiplier reaches **real observation values** on three live paths (paid scouting visit, free field walk, advice reads) and is floored at 0.15. The immediate `get_advice` read is labelled `decisionUsable: false`; its value still changes, and the same noise/fidelity are carried into the delivered signal (see stages 5 and 7).

## What is broken / missing

- **F4 (LOW):** `buildObservation`'s `infoView.noiseMultiplier` is the portfolio product of *all* active subscriptions (no `kinds` filter), floored to 0.15, while any specific read uses a coverage-scoped multiplier. With all four subscriptions the observation can show 0.15 while an uncovered read gets 1.0. The docs do call it "combined" and mark it advisory (`settlementInput: false`), so this is a disclosure/naming defect, not a physics error.
- No helper named in the docs is caller-less: every exported helper in `info-subscriptions.ts` has at least one live caller (catalog → `subscriptionDefinition` → `createActiveSubscription` in the subscribe handler; `activeSubscriptions`/`pruneExpiredSubscriptions`/`hasActiveSubscription` in subscribe + reads; `subscriptionNoiseMultiplier` above; `advisedLagDays`/`advisedVisitCostCents` in stage 4).

## How to fix

Rename `infoView.noiseMultiplier` to `portfolioNoiseMultiplier` and keep per-source multipliers under distinct keys (as `get_subscriptions#sourceNoiseMultipliers` already does). No engine change needed for fidelity itself.
