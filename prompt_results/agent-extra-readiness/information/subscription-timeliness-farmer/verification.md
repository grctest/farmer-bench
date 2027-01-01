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


---

## Implementation re-verification (2026-12-31)

Re-run against the current tree at fixed seed `1` after fixing F-01…F-07.

| Command | Result |
|---|---|
| `bun prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/probes/probe-subscription-metadata.seed1.ts` | PASS — `infoPresent: true`, `hasSubscriptionCatalogue: true`, both catalogue `hasEnablingToolOnCatalogue: true`, free sources `coveredBySubscription: false`, retained read `chargedCostCents: 50000` / `deliveredLagDays: 1` after subscribing (saved as `probes/probe-subscription-metadata.seed1.after.out`) |
| `bun prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/probes/probe-subscription-variants.seed1.ts` | PASS — weather advice `adviceCode: "OK"`, cost `2000 → 0` with `weather_premium`, fidelity `0.81 → 0.486`; `advisory_desk` lender `lagDays 2 → 1`; 5-day persistence and day-365 expiry unchanged (saved as `probes/probe-subscription-variants.seed1.after.out`) |
| `bun prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/probes/probe-subscription-loop.seed1.ts` | PASS — subscribe, fidelity `1 → 0.65`, lag `1 → 0`, delivery, cost settlement `15000 → 0`, price multiplier `1.01` / `467c` all intact (saved as `probes/probe-subscription-loop.seed1.after.out`) |
| `bun test tests/unit/entity-readiness/subscription-timeliness-farmer.test.ts` | PASS — 5 pass, 0 fail (new regression suite for F-01…F-07) |
| `bun test tests/unit/entity-readiness/contractors-paid-weather-service.test.ts` | PASS — 30 pass, 0 fail |
| `bun test tests/market-advice-settlement.test.ts` | PASS — 9 pass, 0 fail |
| `bun test tests/subscription-cap.test.ts` | PASS — 7 pass, 0 fail |
| `bun test tests/unit/v6-observation-schema.test.ts` | PASS — 15 pass, 0 fail |
| `bun test tests/unit/tools/information-economy.test.ts` | 14 pass, 1 fail — unrelated pre-existing `sensor-tightened tMinC keeps a signed p10 below zero` (weather forecast confidence p90 = -2.7; code path untouched by this work) |
| `bun test tests/unit/crossfixes-observation.test.ts` | 7 pass, 1 fail — unrelated pre-existing `active beneficial releases disclose the settlement factor` (beneficials observation; code path untouched by this work) |
| `bunx biome check src/farmbench/engine/info-subscriptions.ts src/farmbench/tools/registry/info-advice.ts src/farmbench/tools/registry/info-economy.ts src/farmbench/engine/info-state.ts src/farmbench/engine/observe.ts src/farmbench/engine/state/invariants-sensing-marketing-water.ts tests/unit/entity-readiness/subscription-timeliness-farmer.test.ts` | PASS — 0 errors (3 pre-existing shadowing warnings in `info-advice.ts`) |
| `bunx tsc --noEmit -p tsconfig.scoped.json` | PASS — exit 0 (scoped type check covering `info-advice.ts`, `observe.ts`, `market-advice.ts`, `invariants-extra.ts`, and the paid-weather test) |
| `bun run lat check` | 262 repo-wide pre-existing errors; grep found 0 errors referencing `lat.md/information-programs.md` or `subscription-timeliness-farmer` |

Golden/reference artifacts (`docs/reference/tools/*.json` and reference-year
outputs) were not regenerated per the no-regeneration rule; the observation
`catalogues` additions and the `advisory_desk.lagReductionDays: 1` change will
need a normal reference refresh when those artifacts are next generated.
