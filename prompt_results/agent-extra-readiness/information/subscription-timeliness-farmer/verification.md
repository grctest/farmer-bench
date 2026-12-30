# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree at
fixed seed `1`, with runtime probes under `probes/`.

## Doc anchors

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md#Sensors and subscriptions` | yes |
| `lat.md/information-programs.md#Advice and rumours` | yes |
| `lat.md/information-programs.md#Information dating` | yes |

## Source symbol anchors (with live callers)

| Anchor | File present | Symbol present | Live caller chain |
|---|---|---|---|
| `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier` | yes | yes | `info-economy.ts:770` (scout visit), `info-economy.ts:1069` (strip trial), `observe.ts:5641` (observation), `info-economy.ts:685` (`get_subscriptions`) |
| `src/farmbench/engine/info-subscriptions.ts#advisedLagDays` | yes | yes | `info-advice.ts:571` → `market-advice.ts:361` (`dueAt`) → `finance-system.ts:183` (`advanceAdviceNight`); `observe.ts:5789` |
| `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents` | yes | yes | `info-advice.ts:478` (cash gate/ledger), `info-advice.ts:404` (sources list), `observe.ts:5795` |
| `src/farmbench/engine/info-subscriptions.ts#adviceSubscriptionMultiplier` | yes | yes | `info-advice.ts:583` → `fidelityMultiplier` (`info-advice.ts:592–601`) |
| `src/farmbench/engine/info-subscriptions.ts#scoutingSubscriptionMultiplier` | yes | yes | `info-economy.ts:770`, `field-work.ts:863` |
| `src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG` | yes | yes | `info-economy.ts:137,586,684`, `info-value.ts:194`, `observe.ts:5704` |
| `src/farmbench/engine/info-subscriptions.ts#createActiveSubscription` | yes | yes | `info-economy.ts:631` (subscribe) |
| `src/farmbench/engine/info-subscriptions.ts#hasActiveSubscription` | yes | yes | `info-economy.ts:597` (duplicate guard), `observe.ts:618` (weather_premium gate) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `get_observation` tool; `infoView` at `observe.ts:5632` |
| `src/farmbench/tools/registry/info-economy.ts#subscribe` (tool) | yes | yes | `availableToolsForState` in all four phases |

## Source files cited

- `src/farmbench/engine/info-subscriptions.ts`
- `src/farmbench/engine/info-state.ts`
- `src/farmbench/engine/info-network.ts`
- `src/farmbench/engine/market-advice.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/scouting.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/tools/registry/info-economy.ts`
- `src/farmbench/tools/registry/info-advice.ts`
- `src/farmbench/tools/registry/info-value.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/phase-advance.ts`
- `src/farmbench/tools/input-schema-fallbacks.json`
- `docs/reference/scripted-year-baseline.json`
- `realism/bench/bench.json`

## Runtime probes (seed 1, public dispatcher)

| Probe | Output | What it proves |
|---|---|---|
| `probes/probe-subscription-loop.seed1.ts` | `.out` | orientation, subscribe, fidelity, lag, delivery, cost settlement, price decision multiplier |
| `probes/probe-subscription-variants.seed1.ts` | `.out` | weather premium bands, weather-advice invariant failure, advisory desk coverage, 5-day persistence, day-365 expiry |
| `probes/probe-subscription-metadata.seed1.ts` | `.out` | fresh observation gap, `coveredBySubscription` mislabel, retroactive read accounting |

All probes use `createRun({ seed: '1' })` → `createSession` → `invokeTool`.
No live model provider was invoked.

## Summary

- Doc anchors checked: 3; unresolved: 0.
- Source symbol anchors checked: 10; missing: 0; zero-caller: 0.
- Runtime probes executed: 3; outputs captured: 3.
- Findings recorded: 7 (1 High, 4 Medium, 2 Low).
- Verification gaps: no full 365-day dispatcher run (bench cost ~40 min);
  price-signal decision verified at the multiplier boundary, not through a
  literal `sell_spot` settlement (no harvested lot on day 1).

