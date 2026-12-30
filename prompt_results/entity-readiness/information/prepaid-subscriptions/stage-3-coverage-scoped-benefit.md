# Stage 3 — Coverage-scoped benefit

## Scope

`adviceSubscriptionMultiplier` reduces noise only for covered sources, and an
uncovered source keeps its published error band.

## Outcome

**Source-verified functional, with one Medium observation defect.** The
multiplier filters on both `coveredSourceIds` and subscription kind, so a
subscription cannot tighten an unrelated source. `get_advice` multiplies the
sensor multiplier, subscription multiplier, source-quality multiplier and
knowledge-flag multiplier; `adviceObservation` then derives the published band
from published parameters only.

## Per-feed coverage verification

| Feed | `coveredSourceIds` | Source kind | `adviceSubscriptionMultiplier` | Effective benefit |
|---|---|---|---|---|
| `market_news` | `market_analyst` | `analyst` | `coveredNoiseMultiplier(..., ['market','advisory'])` → 0.65 | noise ×0.65, fee waived, lag −1 |
| `weather_premium` | `paid_weather_service` | `weather_service` | `coveredNoiseMultiplier(..., ['weather'])` → 0.6 | noise ×0.6, fee waived, plus premium `get_weather_forecast` bands via `hasActiveSubscription` (`registry/observe.ts:618`) |
| `agronomy_service` | `crop_consultant` | `agronomist` | `coveredNoiseMultiplier(..., ['agronomy'])` → 0.65 | noise ×0.65, fee waived, lag −1 |
| `advisory_desk` | `farm_lender`, `equipment_dealer` | `lender`, `dealer` | `lender` → `['advisory']`; `dealer` → `['market','advisory']` → 0.55 | noise ×0.55; fee waiver is vacuous (both sources are already 0¢) |

Uncovered sources: `neighbour_coffee`, `extension_bulletin`,
`herd_veterinarian`, and every other source not in a feed's list return 1
because the early `.every(...not covering)` branch in
`adviceSubscriptionMultiplier` exits (`info-subscriptions.ts:261-267`) and the
kind branch never matches. `scoutingSubscriptionMultiplier` (`:211`) applies
kind-based scoping to scouting (weather → moisture; agronomy →
nutrient/pest/weed/stand; advisory/market → none).

## Trace

| Gate | Evidence |
|---|---|
| Public tool / action | `get_advice` (`tools/registry/info-advice.ts:271`), domain `observe`, phase `*`; `get_subscriptions` (`info-economy.ts:667`) publishes per-source fidelity |
| Schema | `get_advice.inputSchema` closed; aliases `source`/`sourceId`/`source_id`, `topic`, `crop_id`; read-only false (charges). |
| Availability | `availableToolsForState` domain `observe`; no hidden state; source validated by `adviceSource` on invoke. |
| Handler | `get_advice` invoke (`info-advice.ts:300+`): `adviceSubscriptionMultiplier(info.subscriptionRecords, source.kind, current, source.id)` at `:583`; `fidelityMultiplier = clamp(sensor × subscription × quality × knowledge)` at `:588-605`; `adviceObservation(source.id, truth, noise, fidelityMultiplier)` at `:638`. |
| Engine | `adviceSubscriptionMultiplier` (`info-subscriptions.ts:256`), `coveredNoiseMultiplier` (`:233`) filters by `coveredSourceIds.includes(sourceId)` AND `kinds.includes(kind)`, product clamped to 0.15 floor; `adviceObservation` (`info-network.ts:432`) derives `errorBand` from `accuracy`/`bias`/fidelity, floor 0.15. |
| Scheduler / Night | Not needed for fidelity; `advanceAdviceNight` (`market-advice.ts:394`) resolves lagged signals from `finance-system.ts:183`. |
| Persisted state | `infoNetwork.subscriptionRecords`; read stored in `infoNetwork.adviceReads` with `errorBand`, `value`. |
| Observation | `get_subscriptions.sourceNoiseMultipliers` (`info-economy.ts:686-699`); `buildObservation` `coveredSourceIds`, `noiseMultiplier` (`observe.ts:5662-5701`). |
| Ledger / NAV | Subscription cost expensed at purchase; fidelity has no direct ledger line. |
| Evidence class | `source-verified` |

## Evidence matrix

| Check | Anchor | Result |
|---|---|---|
| Covered source gets multiplier | `adviceSubscriptionMultiplier` | yes (per table) |
| Uncovered source keeps band | early return 1 (`:261`) | yes |
| Kind mismatch not granted | `coveredNoiseMultiplier` kind filter | yes |
| Fidelity reaches noise and band | `info-advice.ts:583-640`; `adviceObservation` | yes |
| Band never reveals truth | band from parameters, 0.25 buckets, 0.15 floor | yes |
| Free source mislabel in `sources` | `info-advice.ts:403` `advisedVisitCostCents(...) === 0` | **BUG (F-01)** |
| Combined expected multiplier mislabels marginal gain | `observe.ts:5704-5721` | **BUG (F-06)** |

## Findings

- **F-01 (Medium):** `get_advice` reports `coveredBySubscription: true` for
  every zero-cost source even with no active subscription, because it tests
  `advisedVisitCostCents(...) === 0` instead of actual coverage.
- **F-06 (Low):** `availableSubscriptions.expectedNoiseMultiplier` computes
  marginal gain by multiplying the combined multiplier with an offer,
  ignoring coverage scoping.
- **F-05 (Low):** `advisory_desk` fee waiver is vacuous for its two
  already-free covered sources.

