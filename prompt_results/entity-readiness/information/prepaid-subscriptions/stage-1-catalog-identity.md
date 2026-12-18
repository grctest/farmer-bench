# Stage 1 — Catalog identity (prepaid information feeds)

**Verdict: Fully functional** [source-verified]. Each of the four feeds is a closed catalog row with an id, price, 365-day term, noise multiplier and an explicit covered-source list. A caller-supplied feed id is resolved only through the catalog; a caller-supplied coverage/term/fidelity value has no handler path. The group is one entity group with four separately verified coverage sets.

Persona record: seed `3`, ruleset `standard`, opening `standard`, horizon 365 days / 1,460 ticks. Runtime **not re-probed**.

## Catalog rows (source-verified, `info-subscriptions.ts#SUBSCRIPTION_CATALOG` :32-85)

| id | kind | costCents | durationDays | noiseMultiplier | coveredSourceIds | lagReductionDays |
|---|---|---|---|---|---|---|
| `market_news` | market | 24,000 | 365 | 0.65 | `market_analyst` | 1 |
| `weather_premium` | weather | 18,000 | 365 | 0.60 | `paid_weather_service` | 0 |
| `agronomy_service` | agronomy | 42,000 | 365 | 0.65 | `crop_consultant` | 1 |
| `advisory_desk` | advisory | 60,000 | 365 | 0.55 | `farm_lender`, `equipment_dealer` | 0 |

All four prices sit inside the 18,000–60,000c band documented in `lat.md/information-programs.md#Sensors and subscriptions`. `SUBSCRIPTION_BY_ID` (:87-89) is the only lookup; `subscriptionDefinition` (:92-100) throws `RangeError` for an unknown id, which the tool converts to `UNKNOWN_ID` with the published id list.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | Exactly one registry entry per tool: `subscribe` (order 80), `get_subscriptions` (80.5), `get_advice` (54), all `domain: 'observe'`, `phase: '*'`, `agentSafe !== false`, no placeholder. `TOOL_BY_NAME` construction throws on duplicates (`tools/registry.ts#TOOL_BY_NAME` :908-918). Provider schemas come from `exportToolSchemas` (:1157) over `providerVisibleTools` (:968); `subscribe`'s committed schema admits `subscription`/`subscription_id` (`docs/reference/tools/observe-6.json`, `committed-artifact`). |
| Reachable | pass | No `available()` or `prerequisite` predicate on any of the three; `availableToolsForState` (:1054-1088) admits them in every phase from the opening state. Opening cash 10,000,000c covers every feed. |
| Executed | pass | `subscribe` resolves the id via `subscriptionDefinition` and refuses unknown ids with `UNKNOWN_ID` (`info-economy.ts:496-508`). No argument is read for coverage, cost, term or multiplier — those come from the catalog record. |
| Effective | pass | `get_subscriptions` publishes the catalog (`info-economy.ts:603`) and the active records; `get_advice` publishes each advice source's `coveredBySubscription` flag (:362-378). Every downstream benefit helper filters on persisted `coveredSourceIds` (see stage 3/4). |
| Observable and recoverable | pass | `UNKNOWN_ID` returns the full published id list; `get_advice` publishes all eight sources with accuracy/bias/cost/lag and coverage flags; `buildObservation` publishes `availableSubscriptions` with id, cost, multiplier, duration and covered ids (`observe.ts:4145-4152`). |
| Settled and durable | pass | Catalog terms are pinned by `invariants-community.ts#assertSubscriptions` (:328-339), called from `assertStateInvariants` (`invariants.ts:196`); a forged record with a wrong cost, multiplier, term or source set throws at the phase boundary. |
| Repeatable and economical | pass (technical) | Catalog identity is immutable across ticks and years; no runtime economics claimed. |

## Trace

| Seam | Detail |
|---|---|
| Public tool / action + exact schema | `subscribe` / `get_subscriptions` / `get_advice` (domain `observe`, action = name). `subscribe` and `get_subscriptions` use generated closed schemas (`additionalProperties: false`, `registry.ts#fallbackInputSchema` :435-465); `get_advice` uses an explicit closed schema listing `action`, `adviceReadId`, `read_id`, `signalRef`, source/topic and entity-id aliases (`info-advice.ts:247-271`). |
| Registration / availability predicate | `infoEconomyToolEntries` (:271) and `infoAdviceToolEntries` (:235); assembled into `TOOL_REGISTRY` (:844); admitted by `isAgentAdmitted` (:962) and `availableToolsForState` (:1054). |
| Handler | `info-economy.ts#subscribe` (:467) and `#get_subscriptions` (:584); `info-advice.ts#get_advice` (:274). |
| Engine mutation | None at identity stage; the catalog is a frozen readonly array and `SUBSCRIPTION_BY_ID` a frozen map. |
| Scheduler / Night caller | None. |
| Persisted state / invariants | `InfoEconomyExtension.subscriptionRecords` (`info-state.ts:211`); `assertSubscriptions` pins every catalog-derived term and bounds records to `SUBSCRIPTION_CATALOG.length` (`invariants-community.ts:300-342`). |
| Observation / alert | `buildObservation` info slice `availableSubscriptions` (`observe.ts:4145-4152`); `get_advice` free-read `sources` array (`info-advice.ts:362-378`). |
| Ledger / NAV settlement | None at identity stage. |
| Exact source symbols | `info-subscriptions.ts#SUBSCRIPTION_CATALOG`, `#SUBSCRIPTION_BY_ID`, `#subscriptionDefinition`; `info-network.ts#PUBLISHED_ADVICE_SOURCES`; `info-economy.ts#catalogue`, `#informationNetworkSnapshot`; `tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`. |
| Evidence class | source-verified (committed manifest row labelled separately). |

## Coverage verification (one feed at a time)

- `market_news` → `market_analyst` only (not elevator staff, input supplier or any other market-kind source).
- `weather_premium` → `paid_weather_service` only; also grants the detailed weather band through a separate named check (`observe.ts#get_weather_forecast` :547-551).
- `agronomy_service` → `crop_consultant` only (not `neighbour_coffee`/`extension_bulletin`, which are different source ids).
- `advisory_desk` → `farm_lender` and `equipment_dealer`; both have published `costCents: 0` and `lagReductionDays: 0` (see PS-01 in stage 4).

This is explicit per-source coverage, not a generic discount flag: the older `F-02` "coverage is source-id only" note is disclosed by the catalog itself, so it is not an open defect here.

## Guard paths (source-verified)

- Unknown / empty `subscriptionId` → `UNKNOWN_ID` with `available: [...]`; no state change.
- Caller `noiseMultiplier` / `noise_multiplier` → `VALIDATION_ERROR` (`info-economy.ts:477-489`), not silently ignored.
- Caller-supplied `coveredSourceIds`, `durationDays`, `lagReductionDays` or `costCents` are not handler arguments; generated schemas are closed, so they are rejected at validation (`tool-validation.ts#validateToolArgs` :252).

## Findings

- **PS-01 (Low)** — `advisory_desk`'s covered sources have zero published fee and zero lag reduction, so its waiver/lag promise is vacuous. See [findings-and-fixes.md](findings-and-fixes.md#ps-01).
