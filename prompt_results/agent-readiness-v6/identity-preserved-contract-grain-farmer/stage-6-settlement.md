# Stage 6 — Settlement

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Evidence labels: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Complete trace

| Gate | Source-verified evidence | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Reachable | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | `src/farmbench/runner/dispatcher.ts#invokeTool` validates via `src/farmbench/runner/tool-validation.ts#validateToolArgs`, normalizes keys via `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, then calls `tool.invoke`. `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on committed state. | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Effective | `identityPreservedSettlementCents`, `maltingBarleySettlementCents`, `ipPremiumCents`, `failedLotPriceCents`, `settledLotPriceCents`, `lienSaleGuard`, `applyDeliveryWindowMisses`. | `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` | source-verified |
| Observable / recoverable | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Settled / durable | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |
| Repeatable / economical | A second cycle is structurally available through the same public tool path; 365-day economics are **not verifiable** from source alone. Reference scripted baseline is unprofitable on seeds 1-3 (committed-artifact). | `README.md` | source-verified / committed-artifact |

## Evidence matrix

| Check | Public tool/action & schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Full loop | `settle_specialty_contract` (M/A/E), `sell_spot` (E), `settle_elevator`, `sell_direct`, Night limit orders. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | Settlement consumes a real lot, bounded quantity and signed contract; IP premium or failed-lot discount engine-derived; malting vs feed fallback. | `settleLimitOrdersNight` now enforces lien and specialty identity before `sellSpotLot`; `applyDeliveryWindowMisses` is called in the market Night path. | `settledLotIds` prevents double settlement; cash/receivables/NAV post once. | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`; `src/farmbench/engine/specialty-contracts.ts#maltingBarleySettlementCents`; `src/farmbench/engine/market-system.ts#settleLimitOrdersNight`; `src/farmbench/engine/lender.ts#lienSaleGuard` | source-verified | Partially functional |

## Gate assessment

Source-verified: all outlets share identity, quality, lien and delivery gates; no caller-price bypass was found. F25-01 is the remaining named-deadline observability gap.

## Findings touching this stage

- **F25-01 (Medium):** `specialtyContractDeadlines` is exported from `tools/registry/markets-specialty.ts` but has no caller anywhere in `src`; `namedDeadlines` scans only `state.market.contracts`, so the `specialty_delivery` deadline and its `enablingTool: settle_specialty_contract` never reach `buildObservation`. The agent can miss the delivery window without a named alert.

Regression scenarios and exact fixes are in [findings-and-fixes.md](findings-and-fixes.md).
