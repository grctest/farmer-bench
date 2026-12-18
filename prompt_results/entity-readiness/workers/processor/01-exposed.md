# Stage 1 — Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

**Verdict:** Pass, with one Low schema-alias finding (PROC-L1). Evidence class: source-verified throughout.

## Stakeholder identity (section-3 stage 1)

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Processor is a real, persisted reputation key | `src/farmbench/engine/reputation.ts#COUNTERPARTY.processor = 'processor'` (line 26) | source-verified |
| Key is seeded in opening state | `src/farmbench/engine/scenario.ts#buildStartingState` → `createReputationState([...Object.values(COUNTERPARTY), NAMED_LANDLORD_ID, ...neighbours.map(n => 'neighbour:'+n.id)])` (lines 811–815); `reputation.ts#createReputationState` (518–526) | source-verified |
| Score is persisted, not a display name | `reputation.ts#defaultCounterpartyReputation` (124–133), `#adjustReputation` writes `state.reputation.counterparties[id]` (240–248) | source-verified |
| Catalog declares per-processor reputation keys | `src/farmbench/catalog/data/markets/markets.json` `processors[]` → `reputation_key: processor:prairie_processing` / `processor:county_lockup`; loader validation `catalog/markets.ts:52–54`, schema `catalog/schemas.ts:498` | source-verified |
| No catalog neighbour row named `processor` | `src/farmbench/catalog/data/community/neighbours.json` (7 rows, no processor) — correct: processor is a counterparty key, not a neighbour | source-verified (negative) |

`COUNTERPARTY`/`recordCommunityReputation` exposes neighbours under `neighbour:<id>` (`reputation.ts#recordCommunityReputation`, 444–458), not `processor`; the processor identity is the `COUNTERPARTY.processor` key itself. This satisfies the prompt's "real catalog id or reputation key" alternative.

## Registry / schema evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Exactly one registration | `send_to_processing` declared once at `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (order 66, lines 1415–1422). `registry.ts#TOOL_BY_NAME` throws on duplicate at module load (908–912) | source-verified |
| Correct phase/domain | `markets.ts:1418–1421`: `name:'send_to_processing'`, `domain:'markets'`, `action:'process'`, `phase:'M/A/E'` | source-verified |
| Provider-visible | No `placeholder: true` on the entry; `registry.ts#PLACEHOLDER_TOOL_NAMES` is derived solely from `tool.placeholder === true` (1136–1140) | source-verified |
| State/availability predicate | `registry.ts#LIVESTOCK_ONLY_TOOLS` includes `send_to_processing` (1041–1051); `availableToolsForState` (1054+) hides it until `hasDomain(state,'livestock')`. Opening herd `H-001` (layer ×60) at `scenario.ts#LIVESTOCK` (223–237) satisfies this | source-verified |
| Exported schema admits handler args | `tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (1199+) and `#V3_HANDLER_ARG_KEYS` (1029+) supply `species`, `headCount`/`head`, `herdId`/`herd_id`, `pickupDay`/`pickup_day`; handler reads at `markets.ts:1441–1455` | source-verified |
| Alias normalization | `tools/registry-types.ts#TOOL_ARG_ALIASES` maps `herd_id→herdId` (272), `head`/`head_count→headCount` (305–306); `#normalizeToolArgKeys` applies them at `runner/dispatcher.ts#invokeToolCore` | source-verified |
| Alias gap | `pickup_day` is advertised (`input-schema-fallbacks.ts:865–866`, generated `input-schema-fallbacks.json`) but **absent** from `TOOL_ARG_ALIASES`; handler reads only `pickupDay` → PROC-L1 | source-verified |
| Status tools exposed once | `get_reputation` at `community.ts#communityToolEntries` order 83 (419–428, phase `*`); `get_market_standing` at `market-channels.ts:442–445` (phase `*`); `get_processor_queue` at `markets.ts:2083–2093` (order 74.1, `readOnly:true`, phase `*`) | source-verified |

## Complete trace

- **Public tool/action:** `send_to_processing` (`action:'process'`); discovery via `get_reputation`, `get_market_standing`, `get_processor_queue`.
- **Exact schema:** generated provider schema from `fallbackArgKeysFor('send_to_processing')` = `['action', …COMMON_TOOL_ARG_KEYS]` (no hand-written closed schema); dispatch validation uses the per-domain broad key set plus aliases.
- **Registration / availability:** as tabulated above.
- **Handler:** `markets.ts:1424` `invoke(state,args,context)`.
- **Engine mutation / Night caller / persisted state / invariants / observation / ledger / NAV:** none originate in this gate; they are traced in stages 2–6.
- **Evidence class:** source-verified.

## Assessment

Pass for exposure of the one `send_to_processing` entry and its discovery tools. The advertised `pickup_day` alias is not mirrored into the handler key — PROC-L1 (Low), fixed in `findings-and-fixes.md`. Committed-artifact note: the generated `input-schema-fallbacks.json` corroborates the advertised key set but is not proof of runtime dispatch; that conclusion is source-derived from `fallbackArgKeysFor` and the missing alias entry.
