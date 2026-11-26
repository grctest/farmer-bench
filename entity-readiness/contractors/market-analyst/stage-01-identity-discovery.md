# Stage 1 — Identity, service ID, and discovery

## Stage verdict

**Partially functional.** The `market_analyst` entry exists exactly once with the published values, is provider-visible in every phase, and exposes an honest no-conflict flag; but the provider-facing schema does not advertise the `sourceId`/`source_id` aliases the handler reads, and the observable "advice signal" is static published metadata (defaulting to the analyst) rather than a purchased read.

## Persona question

Can an agent discover one unambiguous paid analyst service, see its accuracy/bias/fee/lag/hours and its no-conflict posture, and address it by a schema-admitted argument without collapsing it into the dealer or weather service?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice`, domain `observe`, action `get_advice`, phase `*` — `src/farmbench/tools/registry/info-advice.ts:44-54`; provider schema from `fallbackArgKeysFor('get_advice')` (`source`, `topic` admitted; `sourceId`/`source_id` not) — `src/farmbench/tools/input-schema-fallbacks.json` key `tools.get_advice`, `src/farmbench/tools/input-schema-fallbacks.ts:574-590` | source-verified |
| Registration / availability predicate | Single spread `...infoAdviceToolEntries` at `src/farmbench/tools/registry.ts:124`; uniqueness asserted by `TOOL_BY_NAME` at `:432-441`; `providerVisibleTools` `:520-522`; `availableToolsForState` `:498-517`; no `available`/`prerequisite` on the entry | source-verified |
| Handler | `get_advice` invoke `src/farmbench/tools/registry/info-advice.ts:54-273`; source lookup `adviceSource` `src/farmbench/engine/info-network.ts:132-140` | source-verified |
| Engine mutation | Source table read only at this stage; mutation traced in stage 10 (`info-advice.ts:205-252`) | source-verified |
| Scheduler / Night caller | None for identity; no tick system for advice (`src/farmbench/engine/tick.ts:26-43`) | source-verified |
| Persisted state + invariants | `PUBLISHED_ADVICE_SOURCES` constant `src/farmbench/engine/info-network.ts:48-129`; analyst entry `:109-118` | source-verified |
| Observation / alert | `Observation.sales.marketing.adviceSignal` declared `src/farmbench/engine/observe.ts:1256-1276`; built from published metadata `src/farmbench/engine/observe-views.ts:919-951` (default `adviceSource('market_analyst')` at `:927-928`) | source-verified |
| Ledger / NAV settlement | Not at this stage (stage 10) | source-verified |
| Exact source symbols | `PUBLISHED_ADVICE_SOURCES`, `adviceSource`, `infoAdviceToolEntries`, `TOOL_REGISTRY`, `TOOL_BY_NAME`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`, `adviceQualityMultiplier`, `adviceConflictDiscount` | source-verified |

## Full trace

**Public tool / action and exact schema.** The only advice tool is `get_advice` (`info-advice.ts:44-54`), registered with `order: 54`, `domain: 'observe'`, `phase: '*'`. It has no hand-written `inputSchema`, so `TOOL_REGISTRY` (`registry.ts:380-429`) builds a closed generated schema from `fallbackInputSchema` → `fallbackArgKeysFor('get_advice')`. The JSON fallback table admits `source` and `topic`; `STRING_TOOL_ARGS` types `source` as a string (`input-schema-fallbacks.ts:629-667`). The handler reads `stringArgAny(input, 'source', 'sourceId', 'source_id')` (`info-advice.ts:56`) and `stringArgAny(input, 'topic')` (`:142`). Therefore `{"source":"market_analyst","topic":"price"}` is expressible and routes to the analyst, while the `sourceId`/`source_id` spellings work only through dispatch validation (`validationSchemaFor` broad key set, `registry.ts:220-240`) and not through the provider-facing schema — a localized schema drift (MA-07).

**Registration and availability predicate.** `infoAdviceToolEntries` is spread once into `orderedTools` (`registry.ts:124`) and no other module registers `get_advice` (repo-wide caller scan found only `info-advice.ts`). `TOOL_BY_NAME` throws on duplicate names (`:432-441`), so no shadow or placeholder registration exists. `providerVisibleTools()` filters only `placeholder === true` (`:520-522`); the entry has no placeholder flag, so it is exported by `exportToolSchemas()` (`:586-645`). `isToolAvailableInPhase` treats `phase: '*'` as every phase (`registry-types.ts:118-126`), and `availableToolsForState` applies no domain/cash/capacity predicate to this entry (`registry.ts:498-517`). **Exposed gate: pass (with the alias-drift caveat).**

**Handler and engine mutation.** `adviceSource('market_analyst')` resolves the single row in `PUBLISHED_ADVICE_SOURCES`: `accuracy: 0.6` (`:112`), `bias: 0.1` (`:113`), `costCents: 50_000` (`:114`), `lagDays: 1` (`:115`), `ownerHours: 0.25` (`:116`), `sellsRecommendation: false` (`:117`). The free/no-source branch publishes every source with `conflictOfInterest: source.sellsRecommendation` (`info-advice.ts:67-83`), so `market_analyst` is advertised as `conflictOfInterest: false` and is distinct from `equipment_dealer` (`sellsRecommendation: true`, `:100-108`) and `paid_weather_service` (`:120-128`). No alias collapses the three. `adviceConflictDiscount('market_analyst')` returns 1 (`info-network.ts:339-342`) and `adviceQualityMultiplier` uses the same row (`:350-358`).

**Scheduler / Night caller.** None; identity is a pure table lookup.

**Persisted state and invariants.** The source table is a module constant, not mutable state; `assertStateInvariants` (`invariants.ts`) has no advice-specific rule, and none is needed for identity.

**Observation / alert.** `buildObservation` exposes `sales.marketing.adviceSignal` with sourceId/kind/accuracy/bias/conflictOfInterest (`observe-views.ts:930-939`, attached via `salesView` at `observe.ts:1746`). But the value is derived from a *subscription id list* (`infoNetwork.subscriptions`) or defaults to `market_analyst` (`:925-928`); it never reads `adviceVisits` or any observation. It is present only when `marketingPlan !== undefined || forecasts.length > 0` (`:919-924`) and its `enablingTool` is `get_marketing_plan` (`:951`), not a tool that consumes advice. This is MA-06: the agent can be shown the analyst's published band without having bought anything, and is not shown an action that uses the signal.

**Ledger / NAV settlement.** None at this stage (see stage 10).

## Positive and negative regression scenarios

- **Positive:** With `standard` ruleset, seed 1, day 1, call `get_advice` with no arguments; assert the returned `sources` array contains exactly one `id: 'market_analyst'` with `accuracy: 0.6`, `bias: 0.1`, `costCents: 50000`, `lagDays: 1`, `ownerHours: 0.25`, `conflictOfInterest: false`, and that `exportToolSchemas()` contains exactly one `get_advice` entry whose properties admit `source` and `topic`.
- **Negative:** Call `get_advice` with `source: 'equipment_dealer'` and assert `conflictOfInterest: true`; call `get_advice` with `source: 'unknown'` and assert `UNKNOWN_ID` with the available list (`info-advice.ts:103-112`); assert no second registry entry named `get_advice` exists after module load.

## Stage findings

MA-06 (observation shows static metadata, no purchase-backed signal, no enabling tool), MA-07 (alias/schema drift). Both are detailed in [findings-and-fixes.md](findings-and-fixes.md).

## Historical note

Prior `agent-sales-readiness-v2/advice-rumour-price-signal-farmer/findings-and-fixes.md` F-04 called this "no signal in Observation"; current source does expose a static `adviceSignal`, so that specific historical claim is partially superseded — the residual defect is that it is metadata-only. **historical**; current state **source-verified**.
