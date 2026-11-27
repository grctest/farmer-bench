# Stage 5 — Negotiation and sale

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Evidence labels: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Complete trace

| Gate | Source-verified evidence | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Reachable | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | `src/farmbench/runner/dispatcher.ts#invokeTool` validates via `src/farmbench/runner/tool-validation.ts#validateToolArgs`, normalizes keys via `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, then calls `tool.invoke`. `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on committed state. | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Effective | `createNegotiationSession`, `seededReservationPriceCents` (hidden), `counterQuoteForRound`, `submitNegotiationOffer`, `negotiatedSalePriceWithinBand`. | `src/farmbench/engine/negotiation.ts#createNegotiationSession` | source-verified |
| Observable / recoverable | `get_negotiation_status` exposes session status and last counter; the hidden reservation is not exposed. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Settled / durable | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |
| Repeatable / economical | A second cycle is structurally available through the same public tool path; 365-day economics are **not verifiable** from source alone. Reference scripted baseline is unprofitable on seeds 1-3 (committed-artifact). | `README.md` | source-verified / committed-artifact |

## Evidence matrix

| Check | Public tool/action & schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Full loop | `open_negotiation`, `make_negotiation_offer`, `get_negotiation_status`, `settle_negotiated_sale`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `open_negotiation` derives the fair-price base from catalog/market/lot and ignores caller fair price; settlement checks the accepted price against the engine-mark band and consumes the lot through `sellSpotLot`. | No Night caller required; settlement is synchronous and records buyer standing. | `negotiation.sessions` with note=`settled` idempotency and `marketSalePaths.counterpartyStanding`. | `get_negotiation_status` exposes session status and last counter; the hidden reservation is not exposed. | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/negotiation.ts#createNegotiationSession`; `src/farmbench/engine/negotiation.ts#seededReservationPriceCents`; `src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand`; `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | source-verified | Partially functional |

## Gate assessment

Source-verified: caller economics cannot replace the engine mark or hidden reservation. F21-03 records the residual caller-quantity fallback.

## Findings touching this stage

- **F21-03 (Low):** `settle_negotiated_sale` uses `acceptedOffer.quantity` when present but otherwise falls back to `numberArg(input, "quantity", lot.quantity)`, leaving a caller-controlled quantity on the accepted-price sale (bounded by the lot).

Regression scenarios and exact fixes are in [findings-and-fixes.md](findings-and-fixes.md).
