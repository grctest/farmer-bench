# Stage 3 — Forward contracts

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Evidence labels: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Complete trace

| Gate | Source-verified evidence | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Reachable | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | `src/farmbench/runner/dispatcher.ts#invokeTool` validates via `src/farmbench/runner/tool-validation.ts#validateToolArgs`, normalizes keys via `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, then calls `tool.invoke`. `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on committed state. | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Effective | `signForwardContract` validates delivery day 1..365, capacity, moisture and blacklist; `settleDueForwardContracts` applies engine haircut/shortfall and collections. | `src/farmbench/engine/marketing-contracts.ts#FORWARD_PREMIUM_BPS` | source-verified |
| Observable / recoverable | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Settled / durable | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |
| Repeatable / economical | A second cycle is structurally available through the same public tool path; 365-day economics are **not verifiable** from source alone. Reference scripted baseline is unprofitable on seeds 1-3 (committed-artifact). | `README.md` | source-verified / committed-artifact |

## Evidence matrix

| Check | Public tool/action & schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Full loop | `sign_marketing_contract`, `price_hta`, `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `sign_marketing_contract` rejects caller `price`/`priceCents` and passes the catalog `base_price.amount_cents`; roll/cancel accept caller fees (F21-01, F21-02). | `settleDueForwardContracts` has a live caller in `market-system.ts`; `settleDueCollections` and `applyDeliveryWindowMisses` share the Night market sequence. | `market.contracts`, `programsState` default keys, receivables and `marketSalePaths` standing. | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/marketing-contracts.ts#FORWARD_PREMIUM_BPS`; `src/farmbench/engine/marketing-contracts.ts#signForwardContract`; `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`; `src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT` | source-verified | Partially functional |

## Gate assessment

Source-verified: engine-set price, delivery/unit matching, shortfall buyback and default haircut are live. F21-01/F21-02 are current caller-fee defects; no runtime probe confirmed their exploitation.

## Findings touching this stage

- **F21-01 (Medium):** `roll_forward_contract` reads `feeCentsPerUnit` from caller input and passes it into `contractRollOutcome`; the description promises the engine delivery-day quote and a carry fee, but no catalog/carry-fee authority bounds the caller value, so a caller can roll without the published cost.
- **F21-02 (Medium):** `cancel_forward_contract` likewise accepts caller `cancelFeeCents` and feeds `contractCancelOutcome`, which converts it directly into a cash debit; no published cancellation-fee catalog value is consulted.

Regression scenarios and exact fixes are in [findings-and-fixes.md](findings-and-fixes.md).
