# Stage 5 — Default recording

The agent needs `recordDefaultReputation` to durably change standing when a default occurs. The recorder itself works and has two live callers, and scores are persisted. But recording a default is **not** what blacklists a buyer: that is a separate, hand-written sibling mutation in the settlement functions, and the `'blacklisted'` reputation band the agent can observe is never consulted by any gate.

## What works

- `recordDefaultReputation` (`src/farmbench/engine/reputation.ts:164-176`) applies `−30` when `lostCents > 100_000`, otherwise `−25`, with reason `'forward contract defaulted'`, and delegates to `adjustReputation` (`:119-151`), which persists score, increments `defaults`, increments `violations`, stamps the clock and clamps to 0..100. Both production callers assign the returned state: `marketing-contracts.ts:651` and `:897` (`next = recordDefaultReputation(next, ...)`). [[lat.md/community-welfare#Counterparty reputation]]
- The two live paths are (a) a buyer-defaulted deferred-pay receivable (`marketing-contracts.ts:563-651`) and (b) a farm-side forward shortfall (`:861-915`). The latter also files a `CONTRACT_DEFAULT` notice with the buyer name (`:907-913`).
- The score is observable immediately afterward through `get_reputation` (`src/farmbench/tools/registry/community.ts:69-104`) and `get_observation` (`registry/observe.ts:1139`), so a default's effect on score and band is durable and agent-visible.
- `recordSaleReputation` (`:154-161`) provides the inverse mutation and is live in spot sales (`markets.ts:539-543`), forward settlement (`marketing-contracts.ts:918`), logistics (`logistics.ts:894`), advanced negotiations (`advanced-systems.ts:541`) and livestock sales (`registry-livestock-sales.ts:673`).

## What is broken or missing for an AI agent

- **The `'blacklisted'` band is never a gate.** `reputationBand` (`reputation.ts:51-58`) returns `'blacklisted'` below score 15, but the literal is referenced only at `:48` (type) and `:57` (return) across all of `src/`. Starting from 50, two defaults are needed to reach it, and even then no sale tool, price path or dispatcher route behaves differently. `recordDefaultReputation` mutates a score, not an access decision.
- **Blacklisting is a separate side effect.** `marketing-contracts.ts:605-609` and `:882-886` push `contract.buyer` into `extendedSystems.marketSalePaths.blacklistedBuyers` and subtract 25 from `counterpartyStanding`, independently of `recordDefaultReputation`. The three updates are not encapsulated, so any future caller that uses only the recorder would leave the buyer tradeable (Stage 7).
- **No agent-callable "record default" tool.** Defaults arise only inside settlement; no tool lets the agent explicitly file a counterparty default against an observed buyer, so the persona cannot act on "record defaults" as a distinct step. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- **Semantic inversion.** On a *farm* shortfall (`:861-915`) the code still calls `recordDefaultReputation(next, contract.buyer, ...)`, docking the buyer's record for the farm's failure, while the module doc says scores record what others remember about the farm (`reputation.ts:4-7`). The gravity of the hit depends on `lostCents`, not on who defaulted.

## How to fix

1. Make the band operational: have `signForwardContract` and the sale tools reject any counterparty whose `reputationBand(score) === 'blacklisted'`, and derive `blacklistedBuyers` from the score instead of maintaining a parallel array.
2. Move the blacklist/standing updates into a single `applyDefault(state, buyer, lostCents, clock)` helper that calls `recordDefaultReputation` internally, so recording a default always blacklists.
3. Add a guarded `record_counterparty_default` tool (with evidence/reason and the engine-derived loss) so the agent can perform this step explicitly, and add a seeded test that two defaults remove a buyer from the sale surface.

## Evidence

Source-verified: `reputation.ts:4-7,48,51-58,119-151,154-176`; `marketing-contracts.ts:605-609,651,861-915,897,907-913,918`; `community.ts:69-104`; `registry/observe.ts:1139`; `markets.ts:539-543`; `logistics.ts:894`; `advanced-systems.ts:541`; `registry-livestock-sales.ts:673`. Runtime probe unavailable (canonical-JSON failure), see folder README.
