# Stage 1 — Orientation

**Run context:** seed = not re-probed; rulesetId = not re-probed; opening scenario id = not re-probed; horizon = 365 days. Source-only audit; no runtime claim.

**Stage verdict: Fully functional.** All five orientation reads are registered exactly once, phase `'*'`, provider-visible, and derive their answers from persisted state/catalog or published programme terms. They disclose enabling tools and prerequisites. They are guidance, not proof of this farm's economics.

## Evidence matrix

| Claim | Class | Source evidence | Gate |
|---|---|---|---|
| `get_specialty_terms` exists, phase `*`, markets domain | source-verified | `src/farmbench/tools/registry/markets-specialty.ts:759-803` (`order: 32`, `name/action: get_specialty_terms`, `phase: '*'`); assembled at `src/farmbench/tools/registry.ts:84,171` | Exposed |
| `get_crop_guide` exists, phase `*`, read-only | source-verified | `src/farmbench/tools/registry/observability.ts:1674` (`name: 'get_crop_guide'`), phase `'*'` per `lat.md/tool-catalog.md:15` | Exposed |
| `get_input_market` exists | source-verified | `src/farmbench/tools/registry/markets.ts:2023` (`name: 'get_input_market'`); quote/ETA projections in `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` / `#scheduledInputEta` (lat.md/marketing-channels.md:79-105) | Exposed |
| `get_field_status` exists, phase `*` | source-verified | `src/farmbench/tools/registry/observability.ts:498`; `lat.md/tool-catalog.md:13,15` | Exposed |
| `get_profit_levers` exists and publishes the specialty-lever hint | source-verified | `src/farmbench/tools/registry/profit-levers.ts:21`; `src/farmbench/engine/profit-opportunities.ts:50-55` (`specialty_sale` → `settle_specialty_contract`, requires a specialty contract and matching lot) | Exposed |
| No hidden availability prerequisite on the five reads | source-verified | `availableToolsForState` (`src/farmbench/tools/registry.ts:1054-1088`) applies only `available`/`prerequisite`/external-labor/livestock gates; the five entries declare none in their registry literals | Reachable |
| Observation surfaces deadlines including specialty deliveries | source-verified | `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts:590-672`) scans signed specialty contracts; `buildObservation` (`src/farmbench/engine/observe.ts`) publishes them | Observable |
| Provider schemas express handler keys | committed-artifact | `src/farmbench/tools/input-schema-fallbacks.json`: `get_specialty_terms` includes `programmeId`/`programme`; `get_malting_n_guidance` handler keys `fieldId`/`nitrogenTiming`/`soilNSupplyLbAc`/`seedLotId` are in `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:917-918,1199-1254,1401-1420`) | Executed |

## Complete trace

- **Public tools/actions and schemas.** `get_specialty_terms` (markets, `phase: '*'`, action `get_specialty_terms`, order 32; `programmeId`/`programme` aliases in provider schema). `get_crop_guide` (observe, `'*'`, read-only). `get_input_market` (markets, `'*'`; input quote and scheduled-ETA projections are pure over state/catalog). `get_field_status` (observe, `'*'`). `get_profit_levers` (observe/info, `'*'`), publishing `specialty_sale` with `tool: settle_specialty_contract`.
- **Registration and availability predicate.** All five are spread into `TOOL_REGISTRY` and sorted by `order` (`registry.ts:841-852`); none declares `available`, `prerequisite`, `placeholder`, or `agentSafe:false`, so `providerVisibleTools()` and `availableToolsForState(state, phase)` admit them in any phase from the opening farm.
- **Handler → engine mutation.** All five are read-only projections. `get_specialty_terms` returns `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:667-1029`) or the programme id list; no ledger, inventory or state write. `get_profit_levers` reads `visibleProfitOpportunities`; `get_input_market` reads `inputMarketObservation` + quote helpers; `get_field_status` reads field/stand truth. No handler mutates the live run (dispatcher commits only handler-returned replacement state).
- **Scheduler/Night caller.** None. These are perception tools.
- **Persisted state and invariants.** Reads only. Programme terms are a constant table; `get_specialty_terms` for an unknown id returns `UNKNOWN_PROGRAMME` (non-destructive).
- **Observation/alert.** `buildObservation` publishes deadlines and opportunities; `noticeEnablingTool` (`observe-alerts.ts`) normalises hints so `settle_specialty_contract` resolves as a registered id.
- **Ledger/NAV settlement.** None by design; `lat.md/tools.md:37` labels advisory numbers with `settlementInput: false`.
- **Exact source symbols.** `specialtyProgrammeTerms`, `SPECIALTY_PROGRAMME_TERMS`, `visibleProfitOpportunities`, `inputMarketQuote`, `scheduledInputEta`, `buildObservation`, `namedDeadlines`.
- **Repeatability/economics.** Repeatable reads; no cost. Guidance is explicitly not evidence of persona profitability (`lat.md/compliance-trade.md:71-77`, prompt §2).

**Recovery.** Unknown programme id → `UNKNOWN_PROGRAMME` with the id echoed; the agent can re-read the programme list with a no-argument `get_specialty_terms`. No destructive path.
