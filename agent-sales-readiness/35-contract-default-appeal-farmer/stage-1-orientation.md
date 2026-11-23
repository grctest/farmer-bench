# Stage 1 — Orientation

Before signing, the agent needs to see due collections, the buyer's reputation/default markers and the engine quote. The read surface is partly healthy: forward quotes, blacklist/standing and reputation are all exposed through live tools, but there is no view of the `buyer_default:` marker (because nothing writes it) and no collection or default alert in the observation. The agent can see buyer reputation but cannot see the marker the haircut is keyed on.

## What works

- `get_market_offers` (`src/farmbench/tools/registry/observe.ts:1321`) returns spot price, the engine-derived `forwardPriceCents` from `forwardOfferPriceCents(spotPriceCents)` (`:1351`, helper at `src/farmbench/engine/marketing-contracts.ts:153-166`), and buyer delivery slots (`:1352-1355`). [[lat.md/tool-catalog#Observation and memory]]
- `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:184-203`) is a live read of `defaults`, `blacklistedBuyers`, `counterpartyStanding` and `directSales`, all under `extendedSystems.marketSalePaths`.
- `get_reputation` (`src/farmbench/tools/registry/community.ts:69-99`) publishes the per-counterparty `score`, `band`, `defaults` and `violations` via `reputationReport` (`src/farmbench/engine/reputation.ts:226-255`). `buildObservation` adds a `reputation` view with score and band (`observe.ts:1138-1147`, spread at `:1263`). [[lat.md/community-welfare#Counterparty reputation]]
- `get_programs` (`registry/observe.ts:1105-1114`) returns `programsState` including the `applications` array where the documented `buyer_default:` marker would live.
- `get_market_standing` is phase-agnostic (`phase: '*'`, `market-channels.ts:187`) so it is readable any time, and `marketChannelsToolEntries` is spread into the canonical registry (`src/farmbench/tools/registry.ts:145`).

## What is broken or missing for an AI agent

- **F-01 — the marker the agent is told to watch is never created.** `buyerDefaultKey` (`marketing-contracts.ts:54-56`) is read at `:506` and cleared via `clearBuyerDefaultMarkers` at `market-channels.ts:122-129`, but no production code pushes it into `programsState.applications`. `get_programs` therefore shows no `buyer_default:` row after a real default. Caller trace across `src/` and `tests/`: the only writes are hand-injected in `tests/unit/engine/markets-slot-depth.test.ts:245,267,348` and `tests/unit/engine/markets-lien-buyer-default.test.ts:225,254`.
- **F-07 — two unrelated "standing" values.** Default edits `counterpartyStanding` (`marketing-contracts.ts:610-613,887-893`) while `recordDefaultReputation` edits `reputation.counterparties` (`reputation.ts:164-176`). `get_market_standing` and `get_reputation` show different numbers with no reconciliation or shared id semantics, so the agent cannot tell whether "the buyer's standing" has actually fallen.
- **No default/collection alert in `buildObservation`.** The observation publishes contracts through `get_programs` and reputation through a dedicated view, but there is no `buyer_default`, `COLLECTION_PENDING` or `BUYER_DEFAULT` view; those notices are only emitted by settlement (`marketing-contracts.ts:616-638,903-915`) and observed via the generic notice list. [[lat.md/tools#Observations]]
- The documented blacklist marker (`[[lat.md/marketing-channels#Forward contracts and collections]]`) is observable only indirectly through `blacklistedBuyers` on `get_market_standing`, not as the marker string the persona expects.

## How to fix

1. Write `buyerDefaultKey(contract.id)` into `programsState.applications` at the point where a default is recorded (`marketing-contracts.ts:861-916`) so the documented marker exists in a real run.
2. Add a `buyerDefaults` / `collectionsDue` view to `buildObservation` (`observe.ts:1138-1263`) sourced from those applications and `state.scheduled` `kind:'collection'` items, with an `enablingTool` of `appeal_contract_default`.
3. Publish a single reconciled buyer-standing object (standing + reputation score + band + blacklist) from one tool so the two fields cannot disagree silently.

## Evidence

Source-verified: `marketing-contracts.ts:51-78,503-507,610-613,887-893`; `market-channels.ts:122-129,184-203`; `community.ts:69-99`; `reputation.ts:164-176,226-255`; `observe.ts:1105-1114,1138-1147,1263,1321,1351-1355`; `registry.ts:145`; caller trace `tests/unit/engine/markets-slot-depth.test.ts:245,267,348` and `tests/unit/engine/markets-lien-buyer-default.test.ts:225,254`. Fixed-seed probe unavailable (one `--seed 1` attempt aborted), see folder README.
