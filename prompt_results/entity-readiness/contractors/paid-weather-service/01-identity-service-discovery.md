# Stage 1 - Identity, service ID and discovery

**Gate (Exposed):** exactly one registry entry, correct phase/domain, provider-visible, exported schema admits every handler action/argument/alias and required alternative, no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Paid source profile | `paid_weather_service` is in `PUBLISHED_ADVICE_SOURCES` with `kind: 'weather_service'`, `accuracy: 0.82`, `bias: 0.01`, `costCents: 2000`, `lagDays: 0`, `ownerHours: 0`, `sellsRecommendation: false` (`src/farmbench/engine/info-network.ts:123-131`) | source-verified |
| Free alternatives are distinct | `extension_bulletin` 0.78 / bias 0.02 / 0¢ / 3 d / 0.25 h (`:63-70`) and `neighbour_coffee` 0.55 / bias 0.08 / 0¢ / 1 d / 0.25 h (`:53-61`); distinct ids, no alias maps either onto the paid id | source-verified |
| One registry entry | `get_advice` is declared once in `infoAdviceToolEntries` (`src/farmbench/tools/registry/info-advice.ts:235-239`), imported once into the canonical registry (`src/farmbench/tools/registry.ts:57`, `:144`); `TOOL_BY_NAME` throws on duplicates (`:908-917`) | source-verified |
| Phase/domain/visibility | `domain: 'observe'`, `phase: '*'`, `readOnly: false`, no `placeholder`/`agentSafe: false`, no `available`/`prerequisite` predicate (`info-advice.ts:236-244`), so `providerVisibleTools()` and `availableToolsForState` admit it in all five phases (`registry.ts:962-970`, `:1054-1088`) | source-verified |
| Schema parity | Hand-written closed `inputSchema` declares `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, `crop_id`, `field_id`, `herd_id`, `lot_id`, `machine_id`, `order_id`, `worker_id`, `work_order_id`, `yearIndex`, `fromDay`, `toDay` (`info-advice.ts:247-271`); every handler-read key (`source*` at `:276`, `topic` `:277`, `crop_id` `:278`, `signalRef` `:279`, `adviceReadId`/`read_id` `:280`) is present | source-verified |
| All six weather topics in schema/description | `WEATHER_ADVICE_TOPICS = weather, heat, cold, storm, frost` plus `equipment` are listed in the description and `supported` array (`info-advice.ts:74-86`, `:273`, `:354-359`) | source-verified |
| Source discoverable before purchase | `get_advice` with no source returns all sources with accuracy, bias, cost, lag, owner hours, conflict and `coveredBySubscription` (`info-advice.ts:362-378`, `:405`); `buildObservation` publishes `adviceSources` with the same fields (`src/farmbench/engine/observe.ts:4157-4166`) | source-verified |
| No shadow/placeholder registration | `PLACEHOLDER_TOOL_NAMES` only contains tools with `placeholder === true`; `get_advice` is not one (`registry.ts:1135-1140`). Only one `name: 'get_advice'` literal exists under `src/farmbench` | source-verified |
| Subscription identity | `weather_premium` subscription covers exactly `['paid_weather_service']` with `noiseMultiplier 0.6` and 18,000¢ (`src/farmbench/engine/info-subscriptions.ts:47-58`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `get_advice` (`action: get_advice`, domain `observe`, phase `*`); weather purchase is `get_advice` with `source='paid_weather_service'` and `topic ∈ {weather, heat, cold, storm, frost}`. Closed schema above; no `cost`/`accuracy` caller argument exists.
- **Registration and availability predicate:** single `OrderedToolDefinition` at order 54 in `infoAdviceToolEntries`; no state predicate, no domain prerequisite; `isAgentAdmitted` passes.
- **Handler:** the inline `invoke` in `infoAdviceToolEntries` (`info-advice.ts:274-803`).
- **Engine mutation:** persists `adviceReads`, `adviceRequestKeys`, `weatherSignalRequests`, `adviceVisits`, ledger and `finance.cashCents` (`:628-728`).
- **Scheduler/Night caller:** none at purchase; the delivered signal is resolved at Night (see stage 10).
- **Persisted state and invariants:** `extendedSystems.infoNetwork` (`AdviceRead`/`PendingAdviceRequest`, `src/farmbench/engine/info-state.ts`, `src/farmbench/engine/market-advice.ts`); checked by `assertAdviceState` and `assertInfoNetworkExtendedState` (see stage 13).
- **Observation/alert:** `adviceSources`, `adviceReads`, `pendingAdvice` and `adviceAlerts` (`observe.ts:4157-4219`).
- **Ledger/NAV settlement:** 2,000¢ debit `professional_fees` / credit `cash` (`info-advice.ts:628-647`); NAV folds all ledger accounts (`src/farmbench/engine/scoring.ts:303-310`).
- **Exact source symbols:** `PUBLISHED_ADVICE_SOURCES`, `infoAdviceToolEntries`, `get_advice`, `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `SUBSCRIPTION_CATALOG`, `adviceSource`.
- **Evidence class:** source-verified.

## Assessment

**Pass.** The paid service has a single, provider-visible identity with the published 0.82 / 0.01 / 2,000¢ / 0-day / 0-hour profile, two genuinely distinct free alternatives, and a closed schema that admits every argument the handler reads. The prompt's phrase "subscribe for 2,000¢" is imprecise: 2,000¢ is the **per-visit** fee, while `weather_premium` is an 18,000¢/year subscription that waives that visit fee (see PW-L1).
