# Stage 1 - Orientation

Question: does `buildObservation` expose counterparty scores, terms and blacklist status before a sale?

## Evidence chain

- Reputation report: `src/farmbench/engine/reputation.ts#reputationReport` (`reputation.ts:462-500`) returns each counterparty's score, band, defaults, violations, last reason and date. It is published in the observation (`src/farmbench/engine/observe-views.ts` via the reputation slice; `src/farmbench/tools/registry/observe.ts:1432`) and by the `get_reputation` tool (`src/farmbench/tools/registry/community.ts:417, 475`).
- Buyer standing (the blended authority): `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (`buyer-standing.ts:104-153`) returns score, band, price/terms multipliers, delivery-miss penalty, `blacklisted` and `blacklistCause`. It is project at `observe-views.ts:864` (elevator), `:1309` (counterparties), `:1574` (processor).
- Blacklist: `marketSalePaths.blacklistedBuyers` is declared in the observation type (`observe.ts:2139`) and projected at `observe-views.ts:1488, 1577`; the alert list also reads it (`observe-alerts.ts:3040`).
- Terms before a sale: `get_market_standing` (`market-channels.ts:441`) and the elevator/processor standing reads expose multipliers and bands.

## What works

Before a sale the agent can read every scored counterparty, the blended standing with price/terms multipliers, the blacklist list and the reason for a blacklist. Enabling tools are named on the block (`buyerStandingBlock`, `buyer-standing.ts:163-176`).

## What is broken or missing

- The observation shows the *farm's* reputation with each counterparty, but the field names (`counterparties`, `band`, `blacklistedBuyers`) read as if they were the counterparties' own reputations. Nothing in the readout states the direction.
- The blacklist list has no expiry or cause history beyond the current entries; `blacklistCause` distinguishes band vs list only in the standing read, not in the observation list.

## Agent impact

The agent can see its standing and blocks before trading, but can misread whose reputation a score is.

## Fix

Label the report explicitly (`farmReputationWithCounterparty`) and add `cause`/`blacklistedSince` to each blacklist entry projected in the observation.
