# Stage 1 — Identity and terms

**Stage verdict: Partially functional.** Terms are catalog/state-derived and `get_contract_terms` exposes them without caller-supplied economics. The published status taxonomy is incomplete: the engine writes two additional statuses that neither the `ForwardMarketingContractStatus` type nor the state invariant admits (FWD-2026-01).

Persona/seed: seed `1`, default ruleset, standard opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Instrument identity is `ForwardMarketingContract` with variants forward/deferred_pay/hta/basis/min_price | `engine/markets.ts#ForwardMarketingContract`, `#ForwardMarketingContractType`, `#contractPricingType` | source-verified | present |
| Statuses `open\|pending_payment\|settled\|defaulted` are the published set | `engine/markets.ts#ForwardMarketingContractStatus`; `state/invariants.ts:1805` | source-verified | present, but incomplete vs writers |
| Two extra statuses `relieved`/`cancelled` are written by recovery tools | `engine/info-state.ts#EXCUSED_CONTRACT_STATUSES`, `engine/marketing-plan.ts#relievedForwardTerms/#cancelledForwardTerms`, `tools/registry/advanced-systems.ts` | source-verified | contradiction → FWD-2026-01 |
| `get_contract_terms` is registered exactly once, phase `*`, read-only, provider-visible | `tools/registry/quotes.ts:722-776`; `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas` | source-verified | present |
| Terms are state-derived; no caller rate/price/premium/deadline is read | `quotes.ts#getContractTerms` (`marketPrice(market, contract.cropId)`, `forwardOfferPriceCents`, `contractFeeBandMenu`) | source-verified | present |
| Force-majeure readout derives from state, not caller booleans | `engine/marketing-contracts.ts#forceMajeureClaimStatus`, `advanced-systems.ts#claimForceMajeureTool` ignoredArgs | source-verified | present |

## Complete trace

- **Public tool / action / schema.** `get_contract_terms` (domain `markets`, order 75.1, action `get_contract_terms`, phase `'*'`, `readOnly: true`). It has no hand-written `inputSchema`; `registry.ts#TOOL_REGISTRY` builds one with `fallbackInputSchema` + `withRequiredArgs`, and `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` supplies `contractId`/`contract_id` (lines 1243-1244). The tool's only input is a contract-id filter; it declares no price/rate argument.
- **Registration / availability.** `quotesToolEntries` is spread once into `orderedTools` (`tools/registry.ts:94,170`); `TOOL_BY_NAME` throws on duplicate names (`:908-917`). `availableToolsForState` applies phase `'*'` and no domain prerequisite, so the read is available in every phase and opening state (`:1054-1088`).
- **Dispatcher boundary.** `runner/tool-validation.ts#validateToolArgs` enforces the generated schema; `registry-types.ts#normalizeToolArgKeys` mirrors snake_case id aliases; `runner/dispatcher.ts#invokeToolCore` invokes the handler. Read-only tools skip the post-call invariant mutation path (`dispatcher.ts:1618`).
- **Handler.** `quotes.ts#getContractTerms` filters `state.market.contracts` by `contractId`, then per row returns the persisted contract fields plus `spotCents = marketPrice(market, contract.cropId)`, `offerCents = forwardOfferPriceCents(spotCents)`, `feeBands = contractFeeBandMenu()`, `enablingTool: 'roll_forward_contract'`. It also publishes a state-derived `claim` from `forceMajeureClaimStatus({filed: state.forceMajeure?.filed, inspectorSignoff: safety_inspection_done applications/notices, weatherRecord: zeroTicks >= windowTicks})` and `enablingTool: 'cancel_forward_contract'`.
- **Engine mutation.** None (read-only).
- **Scheduler / Night caller.** The read has no scheduler caller. The contract rows it displays are produced by `marketing-contracts.ts#signForwardContract`, advanced by `market-system.ts#createMarketSystem → settleDueForwardContracts`, and stored on `state.market.contracts`.
- **Persisted state / invariants.** `engine/markets.ts#ForwardMarketingContract` fields; `state/invariants.ts:1752-1854` validates id uniqueness, crop/buyer/unit, positive integer price, delivery day 1..365, status, and quantity reconciliation.
- **Observation / alert.** `namedDeadlines` (`observe-alerts.ts:626-653`) publishes `contract_delivery` / `contract_payment` deadlines; `observe-views.ts:1922-1938` publishes the `contracts` slice (see FWD-2026-04). `finance.ts:290-298` adds the current-year `contract_delivery` deadline with `get_contract_terms` as enabling tool.
- **Ledger / NAV settlement.** No posting from this read; the displayed `priceCentsPerUnit` and `settlementCents` are persisted values consumed later by `settleDueForwardContracts` and `computeNav` receivables.
- **Economics.** `forwardOfferPriceCents = round(spot × (1 + FORWARD_PREMIUM_BPS/10_000))`, positive-integer bounded; `contractFeeBandMenu` from `calibrated-finance.ts#CONTRACT_FEE_BANDS`. No caller-supplied economics are read.

## Findings

- FWD-2026-01 (Critical): `relieved`/`cancelled` statuses written by recovery tools are rejected here (invariant whitelist) and by `ForwardMarketingContractStatus`; see `findings-and-fixes.md`.

## Resolved since prior audit

- **FWD-01 (corn-quote readout):** current `quotes.ts#getContractTerms` uses `spotForCrop(contract.cropId)` → `marketPrice` → `marketCrop` (`markets.ts:770-774`), so each row is priced off its own contract crop. Not reproduced.
- **FWD-02 (caller-labelled force majeure):** current handler builds the claim from persisted fields only and `claim_force_majeure` echoes caller booleans as `ignoredArgs`. Not reproduced.
