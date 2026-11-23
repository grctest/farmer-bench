# Stage 1 — Orientation

Before touching a contract, the agent needs to see open forward state, the published roll/cancel fee bands and the evidence a force-majeure claim requires. The market/observation read surface is partly healthy — deadline and market reads are live — but none of the three action tools is advertised through observation or the profit-opportunity catalog, fee bands have no read tool, and claim evidence requirements live only in a tool description and a pure helper. The agent must already know the tool names and arguments to act.

## What works

- `buildObservation` publishes `contract_delivery` and `contract_payment` deadlines from `state.market.contracts` for `open`/`pending_payment` contracts, including the `receivableCents` for deferred-pay payments (`src/farmbench/engine/observe.ts:1711-1734`). [[lat.md/tool-catalog#Observation and memory]]
- Contract state is genuinely observable through the market seam: the scripted/registry paths read `state.market?.contracts` (`src/farmbench/tools/registry/advanced-systems.ts:870,1009,1149`), and `get_memory` also reads contracts (`src/farmbench/tools/registry/memory.ts:51`).
- Market price reads are live and used by both mutation tools (`marketPrice(market, marketCrop(contract.cropId))` at `advanced-systems.ts:884-885,1023-1024`); `get_shared_market` is registered for the arena view (`src/farmbench/tools/registry/foundation.ts:119-123`). [[lat.md/events-markets#Markets and prices]]
- The fee bands themselves exist as a validated catalog-backed constant: `CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts:37-45`), with named band tests and a source register ([[lat.md/catalog-domains#Registers and realism data]]).
- Claim evidence requirements are spelled out in the `claim_force_majeure` tool description: caller booleans are ignored and evidence is read from a filed record plus a safety-inspection notice or qualifying weather record (`advanced-systems.ts:1144-1145`).

## What is broken or missing for an AI agent

- **No fee-band readout.** `CONTRACT_FEE_BANDS` (`calibrated-finance.ts:37-45`) and `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` (`marketing-contracts.ts:4`) have no read tool and are not echoed by `buildObservation`. An agent cannot quote the published 3–5¢/bu roll or 10–15¢/bu cancel band before committing; it can only discover the fee in the mutation result's `feeCents`.
- **Actions are not advertised.** `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:16-307`) includes `contract_sale` → `sign_marketing_contract` (`:266-270`) but no `roll_forward_contract`, `cancel_forward_contract` or `claim_force_majeure` lever. `visibleProfitOpportunities` (`:526-540`) feeds `buildObservation`'s bounded opportunity slice (`observe.ts:44,1215`), so an agent that follows opportunities never sees these tools. [[lat.md/agent-readiness#Sales and valuation prompts]]
- **No claim-evidence view.** `get_force_majeure` (`src/farmbench/tools/registry/compliance.ts:689-708`) returns a single `granted` boolean computed from *caller-supplied* `trafficabilityZeroTicks`, `windowTicks` and `filed` via `forceMajeureGranted` (`src/farmbench/engine/operational-rule-helpers.ts:30-35`); it reads no state and mutates nothing. Because it is disconnected from `state.forceMajeure`, it cannot tell the agent what evidence is actually on file for `claim_force_majeure`. [[lat.md/tool-domains#Schema fallbacks]]
- Fallback schemas expose the call arguments (`contractId`, `deliveryDay`, `feeCentsPerUnit`, `cancelFeeCents` in `src/farmbench/tools/input-schema-fallbacks.ts:231,289,368-369`), so once the agent knows the tool names it can call them — but `filed`/`inspectorSignoff`/`weatherRecord` are ignored by the claim handler (`advanced-systems.ts:1163-1165`), so schema exposure of evidence-like arguments would be misleading.

## How to fix

- Add a `get_contract_terms` read tool that returns, for each open contract, the engine spot quote, the published `CONTRACT_FEE_BANDS` roll/cancel midpoints, and the exact fee an engine-priced roll or cancel would charge, with `enablingTool: 'roll_forward_contract' | 'cancel_forward_contract'`.
- Add `roll_contract`, `cancel_contract` and `claim_force_majeure_relief` entries to `PROFIT_OPPORTUNITIES` (`profit-opportunities.ts:16-307`) gated on an open contract, so they reach the observation opportunity slice with prerequisites.
- Replace the advisory `get_force_majeure` data with a state-derived view of `state.forceMajeure` (`filed`, `zeroTicks`, `windowTicks`) plus which evidence source is satisfied, and point it at the same helper the claim tool uses.

## Evidence

Source-verified: `observe.ts:44,1215,1711-1734`; `profit-opportunities.ts:16-307,526-540`; `calibrated-finance.ts:37-45`; `marketing-contracts.ts:4`; `advanced-systems.ts:870,884-885,1009,1023-1024,1144-1145,1163-1165`; `compliance.ts:689-708`; `operational-rule-helpers.ts:30-35`; `foundation.ts:119-123`; `input-schema-fallbacks.ts:231,289,368-369`. Runtime dispatcher probe unavailable (see folder README / F-08).
