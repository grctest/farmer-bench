# Stage 1 — Orientation

> **Audit config:** seed `1` (recorded, not executed); ruleset `realism_v1`; opening scenario `standard`; horizon 365 days / 1,460 ticks. Runtime **not re-probed**. Evidence: **source-verified** unless marked **committed-artifact** / **historical**.

**Stage verdict: Fully functional.** The agent can discover both blocks, both price sets, and the next enabling tool through the phase-`*` read surface. No stage-specific finding.

## Evidence matrix

| Claim | Evidence class | Source symbol / location | Result |
| --- | --- | --- | --- |
| `get_observation` registered once, phase `*` | source-verified | `tools/registry/observe.ts:316` (`name: 'get_observation'`) | Pass |
| `get_fields` registered once, paged | source-verified | `tools/registry/observe.ts:366` | Pass |
| `get_field_status` registered once, phase `*` | source-verified | `tools/registry/observability.ts:498`; `tool-catalog.md` order 1.5 | Pass |
| `get_variety_ranking` registered once, phase `*` | source-verified | `tools/registry/observe.ts:1586-1592` | Pass |
| `get_market_offers` registered once | source-verified | `tools/registry/observe.ts:1716-1718` | Pass |
| Flower and oilseed ids are both catalog-valid and distinguishable in reads | source-verified | `catalog/schemas.ts:60-62,69`; `marketPriceUnit` at `engine/markets.ts:307-320` (`cut_flowers`/`sunflower_flowers` → `bunch`, `sunflower` → `lb`) | Pass |
| Both price sets visible (per-bunch vs per-pound) | source-verified | `engine/markets.ts#MARKET_PRICE_UNITS:307`; `DEFAULT_PRICE_PROFILES` flower rows at `:437-447` (650c/bunch, 900c/bunch); oilseed `sunflower` quoted `lb` at `:310` | Pass |
| Flowering hot days exposed for the flower block | source-verified | `tools/registry/observability.ts:712` (`floweringHotDays: field.cropStand?.floweringHotDays ?? null`) | Pass (observed, but not consumed by grade — see MX-AUD-02) |
| Next enabling tool disclosed | source-verified | `engine/observe.ts#buildObservation:4013`; `engine/observe-alerts.ts#domainObservationAlerts:3003`; `engine/enabling-tool-integrity.ts#noticeEnablingTool` | Pass |

## Complete trace

- **Public tool / action and schema.** `get_observation` (`observe.ts:316`), `get_fields` (`:366`), `get_field_status` (`observability.ts:498`), `get_variety_ranking` (`observe.ts:1586`), `get_market_offers` (`:1716`). All are `observe`-domain, phase `'*'` reads; provider surfaces are the narrowed read schemas built by `registry.ts#fallbackInputSchema:435` → `readToolArgKeys:346` with `READ_ARG_ALLOWLIST:304`. `get_variety_ranking` keeps `cropId`/`fieldId` through the described-id rule (`registry.ts:371-377`) and its handler resolves catalog flower varieties via `rankVarietiesCanonical` (`observe.ts:1632-1643`).
- **Registration and availability predicate.** `TOOL_REGISTRY` (`tools/registry.ts:844`) is built once, throws on duplicate names via the frozen name index, and is filtered by `availableToolsForState:1054` (phase + `available` + `prerequisite` + livestock-only gates). Reads are phase `'*'`, so they are admitted in every window. `providerVisibleTools:968` hides only placeholder entries (`PLACEHOLDER_TOOL_NAMES:1136`); none of these five reads is a placeholder.
- **Handler.** `get_variety_ranking` handler at `observe.ts:1592-1654`; `get_market_offers` at `:1716+`; `get_field_status` at `observability.ts:498+`; `get_observation` projects `buildObservation` (`engine/observe.ts:4013`).
- **Engine mutation.** None — all five are read-only (`readOnly: true` / `get_` prefix). No ledger, inventory, or cash writes.
- **Scheduler / Night caller.** None at dispatch time; `buildObservation` is rebuilt each provider round from persisted state (`tools.md#Observations`, **committed-artifact**).
- **Persisted state and invariants.** Reads project `FarmState` fields, market price profiles, and standing; `assertStateInvariants` (`engine/state/invariants.ts:127`) guards the state before reads. No mutation means no invariant risk from this stage.
- **Observation / alert.** `buildObservation` carries fields, alerts, deadlines and opportunities; `domainObservationAlerts` (`engine/observe-alerts.ts:3003`) and opportunity hints name registered enabling tools (`enabling-tool-integrity.ts`).
- **Ledger / NAV settlement.** N/A for this stage; NAV is projected by `navFor` (`engine/state/nav.ts:33`) without posting.
- **Exact source symbols.** `tools/registry/observe.ts#observeToolEntries`, `#get_variety_ranking`, `#get_market_offers`; `tools/registry/observability.ts#observabilityToolEntries`, `#get_field_status`; `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`.
- **Evidence class.** All rows **source-verified**; the four-phase/365-day framing is **committed-artifact** (`lat.md/simulation.md`, README.md).

## Guard checks

- **Exposed:** exactly one registry entry per tool (grep found single `name:` matches); correct phase/domain; provider-visible; exported schemas admit the read arguments (identity/filter/paging). Placeholder/shadow registration: none found.
- **Reachable:** phase `'*'` reads require no enabling tool, cash, inventory or certification.
- **Executed:** reads are dispatched through `invokeToolCore` (`runner/dispatcher.ts:1084`) → `normalizeToolArgKeys` (`:1361`) → `validateToolArgs` (`:1362`); no state commit.
- **Effective:** both price sets derive from the canonical `MARKET_PRICE_UNITS` map, so a bunch quote cannot be read as a bushel quote and oilseed pounds stay pounds.
- **Observable:** this stage is the observation layer itself.
- **Settled/durable:** N/A.
- **Repeatable:** read-only, idempotent by construction.

No findings filed against this stage.
