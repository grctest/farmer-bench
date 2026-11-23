# Stage 4 — Blacklist

The question: does `buyerDefaultKey` create a marker that removes the buyer from future offers? **Partly.** Blacklisting genuinely blocks new contracts — but the live blacklist comes from the shortfall-default path, not from the documented `buyerDefaultKey` marker. The marker has no writer, so the "marker → blacklist → appeal clears marker" chain described in the docs is not the chain that runs.

## What works

- `signForwardContract` refuses a blacklisted buyer with code `BUYER_BLACKLISTED` and a data hint naming `appealTool: 'appeal_contract_default'` (`src/farmbench/engine/marketing-contracts.ts:244-256`). This is a real gate on future offers, reached through the public `sign_marketing_contract` tool (`src/farmbench/tools/registry/markets.ts:793,886-920`), whose registry entry is live (`src/farmbench/tools/registry.ts:145` region via the markets group).
- The live shortfall path adds the buyer to `extendedSystems.marketSalePaths.blacklistedBuyers` and drops `counterpartyStanding` by `forwardDefaultOutcome.standingHit` (`marketing-contracts.ts:861-896`, literal pushes at `:882-893`). The buyer-default branch does the same with a fixed `-25` (`:605-613`). Both are real state mutations.
- `clearBuyerDefaultMarkers` itself is correct: it derives each buyer contract's key with `buyerDefaultKey` and filters only that buyer's markers (`:66-78`), with a regression test asserting it leaves other buyers' markers intact (`tests/unit/engine/markets-slot-depth.test.ts:299-335`). [[lat.md/marketing-channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- **F-01 / F-08 — the documented marker chain is severed.** `buyerDefaultKey` is read at `marketing-contracts.ts:506` and cleared by `clearBuyerDefaultMarkers` (`:74`, called only from `market-channels.ts:122-129`), but no production code writes it. Both the shortfall path (`:861-916`) and the haircut path (`:563-652`) update `blacklistedBuyers` directly without ever adding `buyer_default:<id>` to `programsState.applications`. So after a real default the agent sees a blacklisted buyer (via `get_market_standing`, `market-channels.ts:184-203`) but **no marker** for the appeal to clear; `clearBuyerDefaultMarkers` is a no-op on granted appeals.
- **F-05 — blacklist and reputation are decoupled.** The blacklist entry and the reputation hit are written by different calls (`marketing-contracts.ts:882-906` and `:897-901`), and `appeal_contract_default` only removes the blacklist entry (`market-channels.ts:113-117`); the reputation score is untouched (see stage 5).
- `signForwardContract`'s blacklist check (`:244-256`) trusts `marketSalePaths.blacklistedBuyers` but does not consult `reputationBand(...)[buyer] === 'blacklisted'`, so a buyer can be reputation-blacklisted yet still be offered contracts, or vice versa.

## How to fix

1. On every recorded default (shortfall at `:861-916` and buyer-default at `:563-652`), push `buyerDefaultKey(contract.id)` into `programsState.applications` alongside the `blacklistedBuyers` update.
2. Make `appeal_contract_default` clear those markers on a *granted* appeal (the call already exists at `market-channels.ts:122-129`) and add a test that `get_programs` no longer shows them afterwards.
3. Derive the blacklist from one source of truth (e.g. `reputationBand(score) === 'blacklisted'` plus the application marker) so the two cannot drift.

## Evidence

Source-verified: `marketing-contracts.ts:66-78,244-256,563-652,861-916`; `market-channels.ts:113-129,184-203`; `markets.ts:793,886-920`; `registry.ts:145`; `tests/unit/engine/markets-slot-depth.test.ts:299-335`; caller trace for `buyerDefaultKey` (no production writer). [[lat.md/tool-catalog#Markets and logistics]]. Fixed-seed probe unavailable, see folder README.
