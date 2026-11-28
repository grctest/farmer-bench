# Verification — contract and derivatives marketer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks).

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`
- `lat.md/marketing-channels.md`, `lat.md/enterprise-economics.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/community-welfare.md`, `lat.md/scoring.md`, `lat.md/invariants.md`
- Root `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY/providerVisibleTools/exportToolSchemas/availableToolsForState`; `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries` / `sign_marketing_contract` / `price_hta:495`
- `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` / `get_options:167` / `openOptionTool:673-745` / `settleOptionTool:860-988` / `roll_forward_contract:1000` / `cancel_forward_contract:1147` / `claim_force_majeure:1292`
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` / `get_market_standing:311` / `appeal_contract_default:141`
- `src/farmbench/tools/registry/observe.ts#get_market_prices:832`
- `src/farmbench/tools/registry/info-economy.ts#record_marketing_plan:935` / `submit_forecast:1021`
- `src/farmbench/tools/registry/market-rhythm.ts#manage_markets:24`
- `src/farmbench/engine/marketing-contracts.ts#signForwardContract:398` / `#forwardOfferPriceCents:382` / `#settleDueForwardContracts:754` / `#settleDueCollections:310` / `#contractRollOutcome:1397` / `#contractCancelOutcome:1463` / `#clearBuyerDefaultMarkers:295` / `#appealEvidenceSatisfied:168`
- `src/farmbench/engine/options.ts#openOptionPosition:201` / `#optionPremiumCentsPerUnit:136` / `#optionMarginCents:186` / `#settleOptionPosition:390-405` / `#optionSettlementCashFlowCents:469-487`
- `src/farmbench/engine/market-system.ts#futuresSettlementEntries:918` / `#markOptionsToMarket:1540` / `#postOptionMarginCalls:1575` / `#createMarketSystem`
- `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight:83`
- `src/farmbench/engine/marketing-plan.ts#createMarketingPlanRecord:165` / `#evaluateMarketingPlan:224` / `#createForecastSubmission:299`
- `src/farmbench/engine/negotiation.ts#createNegotiationSession:280` / `#submitNegotiationOffer`
- `src/farmbench/engine/markets.ts#sellSpotLot`; `market-sale-redirect.ts#cropSaleRedirectFor`; `lender.ts#lienSaleGuard`
- `src/farmbench/engine/observe.ts#buildObservation`; `state/invariants.ts#assertStateInvariants`; `scoring.ts#computeNav/#scoreFarmRun`

## Method

Traced `TOOL_REGISTRY` → visibility/schema/availability → validation/normalization → `invokeTool` → handler → engine mutation → Night → observation → ledger/NAV → invariants by direct reads. Re-opened every prior finding's exact symbol; the `settle_option` double-post path was verified by source arithmetic across handler and engine helpers (no runtime probe).

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs and root `README.md`/`CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence.

## Re-status of prior audit findings

- **V35-01 — STILL OPEN (Critical):** repeated settlement re-posts margin for a closed short.
- **V35-02 — STILL OPEN (Medium):** hedge constraint not enforced.
- **V35-03 — STILL OPEN (Low):** stale owner citations.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal ledger, receivables, margin, both NAV bases and persona profitability not runtime-probed.
- The Critical defect means any unrepaired persona profit figure would be unreliable.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified. A source-only audit cannot assert dispatcher success or persona profitability.
