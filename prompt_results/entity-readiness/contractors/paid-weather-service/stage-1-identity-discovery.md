# Stage 1 — Identity, service ID and discovery

**Gate verdict:** Exposed = partial; Reachable = pass; Observability = partial. **Stage: partially functional** (catalog identity correct, but the advertised weather surface is not exposed by `get_advice`).

## Question

Is `paid_weather_service` published exactly once with accuracy 0.82, bias 0.01, fee 2,000¢, lag 0 and 0 owner-hours, and do `get_advice`/`infoAdviceToolEntries`/`exportToolSchemas` expose it once? Are `extension_bulletin` (0.78) and `neighbour_coffee` (0.55) distinct, with no alias collapsing them into the paid source?

## Evidence matrix

| Claim | Status | Source symbols (file:line) | Evidence class |
|---|---|---|---|
| `paid_weather_service` published 0.82/0.01/2000/0/0 | Holds | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES:48-129` (entry at 120-128) | source-verified |
| `extension_bulletin` 0.78 / `neighbour_coffee` 0.55 distinct | Holds | `info-network.ts:60-68`, `:49-58` | source-verified |
| Exact-id lookup, unknown id rejected | Holds | `info-network.ts#adviceSource:132-140` | source-verified |
| `get_advice` registered once, domain `observe`, phase `*` | Holds | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries:44-275` (entry `:46-52`); `tools/registry.ts#orderedTools:124`; `#TOOL_BY_NAME:432-441` (duplicate throws) | source-verified |
| Provider schema exposes source list pre-purchase | Holds (`source`, `topic`, no `sourceId` alias) | `tools/registry.ts#exportToolSchemas:586-645`; `tools/input-schema-fallbacks.json#tools.get_advice`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor:574-584` | source-verified |
| `get_advice` lives at `engine/info-network.ts#get_advice` as prompt §4 claims | **Does not hold** — no such symbol; handler is in `tools/registry/info-advice.ts` | grep across `src/`; `info-advice.ts:48` | source-verified |
| Free alternatives reachable without subscription | Holds | `info-advice.ts:84-102` (no-source report), `:113-128` (cash gate); `info-subscriptions.ts#advisedVisitCostCents:165-175` | source-verified |

## End-to-end trace

| Step | Detail | Symbol / location | Class |
|---|---|---|---|
| Public tool / schema | `get_advice`; generated closed schema keys include `action`, `source`, `topic`, `field_id`, …; **not** `sourceId`/`source_id` | `info-advice.ts:48-53`; `input-schema-fallbacks.json#get_advice` | source-verified |
| Registration / availability | Single entry order 54, domain `observe`, phase `*`; no `available`/`prerequisite`; `providerVisibleTools` includes it (no placeholder) | `info-advice.ts:44-52`; `registry.ts:113-193,520-522` | source-verified |
| Validate / normalize | `validateToolArgs` uses `validationInputSchema` (broad, `sourceId` present); native schema lacks alias; `normalizeToolArgKeys` has no `source_id` alias | `runner/tool-validation.ts:39-71`; `registry-types.ts#TOOL_ARG_ALIASES:206-269`; `dispatcher.ts:1169-1176,1385-1389` | source-verified |
| Handler | `stringArgAny('source','sourceId','source_id')`; no source → free `advisorAdvice` report + `sources` table | `info-advice.ts:54-102` | source-verified |
| Engine mutation | Paid read posts 2,000¢ (or 0 if covered) and increments `adviceVisits`; no weather-state mutation | `info-advice.ts:205-252` | source-verified |
| Scheduler / Night caller | None — no scheduler or Night system reads advice | grep: `adviceObservation` callers only `info-advice.ts:204` | source-verified |
| Persisted state / invariants | `extendedSystems.infoNetwork.adviceVisits`; `subscriptions` array bounded 32; ledger cash == finance cash | `info-advice.ts:245-250`; `invariants-sensing-marketing-water.ts:556-573`; `invariants.ts:698-709` | source-verified |
| Observation / alert | `data.sources` lists id/kind/accuracy/bias/cost/lag/ownerHours/coveredBySubscription; **no** `buildObservation` view, alert, deadline or opportunity names the service | `info-advice.ts:67-83,93-100`; `observe.ts#buildObservation`; `profit-opportunities.ts` (grep: no match) | source-verified |
| Ledger / NAV settlement | Fee debits `professional_fees`, credits `cash`; NAV reads `state.finance.cashCents` | `info-advice.ts:208-224`; `payCash:54-81`; `scoring.ts:508` | source-verified |

## Findings

- **PWS-08 (Low)**: prompt/doc points at a nonexistent `info-network.ts#get_advice`; handler is split into `tools/registry/info-advice.ts`.
- **PWS-09 (Low)**: provider schema omits the `sourceId`/`source_id` aliases the handler accepts.
- **PWS-10 (Medium)**: no default observation/opportunity; `observe-views.ts:925-928` matches subscription ids against advice source ids and always falls back to `market_analyst` (0.60).

Runtime: **not re-probed**. Committed artifacts do not exercise this stage.
