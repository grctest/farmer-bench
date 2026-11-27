# Stage 1 — Orientation

The agent needs to see open contracts, the published fee bands and the evidence a force-majeure claim requires before committing to a roll, buyback or claim. Contract deadlines and fee bands are readable, but the three actions and their gates are not advertised in observation or the opportunity slice.

## What works

- Contract delivery/payment deadlines are published through `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts:343-384`), which iterates `state.market?.contracts` at `:367` and pushes `contract_delivery` rows (`:372-378`) for open/pending-payment contracts. `buildObservation` consumes these at `src/farmbench/engine/observe-views.ts:1811-1823`, so the agent sees when a contract comes due.
- Fee bands are a real read: `contractFeeBandMenu` (`src/farmbench/engine/marketing-contracts.ts:51-84`) returns the published HTA lock/roll/shortfall, basis, min-price and service cents per bushel; `get_negotiation_status` (`src/farmbench/tools/registry/advanced-systems.ts:87-107`) returns them as `contractFeeBands` at `:102`. This is a `readOnly` tool (`:91`), so it is safe to call for planning.
- A read tool exists for the claim: `get_force_majeure` (`src/farmbench/tools/registry/compliance.ts:682-736`) now derives `filed`, `zeroTicks`, `windowTicks`, `inspectorSignoff`, `weatherRecord` and `granted` from state (`:695-712`) and reports ignored caller numbers (`:713-717`). It is registered via `complianceToolEntries` (`src/farmbench/tools/registry.ts:155`). [[lat.md/tool-catalog#Tool catalog#Observation and memory]]

## What is broken or missing for an AI agent

- No read tool or opportunity names `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure` or `file_force_majeure`. `PROFIT_OPPORTUNITIES` contains only `contract_sale → sign_marketing_contract` (`src/farmbench/engine/profit-opportunities.ts:265-270`); there is no roll/cancel/relief lever.
- Contract deadline rows are pushed without an `enablingTool` (`observe-alerts.ts:372-378`), so the agent sees a due date but not how to roll, cancel or claim against it.
- `Observation.buyerStanding.feeBands` is declared (`src/farmbench/engine/observe.ts:721-735`) but never populated — the only occurrence of `feeBands:` in that file is the type declaration. An agent relying on the observation slice gets no fee information; it must know to call `get_negotiation_status`.
- `get_force_majeure` reports the *state* of a filing but does not expose the requirements to file one (the `file_force_majeure` tool name or the minimum window semantics); the description at `compliance.ts:692` is just "Evaluate force majeure."

## How to fix

1. Add a `get_contract_terms` read tool that returns each open contract with engine quote, published fee bands, prospective roll/cancel fee and current claim status plus `enablingTool` hints.
2. Attach `enablingTool: 'roll_forward_contract' | 'cancel_forward_contract' | 'claim_force_majeure'` to contract deadline rows in `namedDeadlines` (`observe-alerts.ts:372-378`).
3. Populate `buyerStanding.feeBands` in `observe-views.ts` from `contractFeeBandMenu()`, or delete the unused field from the `Observation` interface (`observe.ts:730-734`). [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## Evidence

`observe-alerts.ts:343-384`; `observe-views.ts:1811-1823`; `observe.ts:721-735`; `marketing-contracts.ts:51-84`; `advanced-systems.ts:87-107`; `compliance.ts:682-736`; `profit-opportunities.ts:265-270`; `registry.ts:155,184`. All source-verified; the `--seed 1` probe aborted on 9p EIO before any observation call, so no runtime confirmation of the observation payload was obtainable. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
