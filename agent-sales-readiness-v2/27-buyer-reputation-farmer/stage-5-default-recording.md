# Stage 5 — Default recording

The v1 dead default cascade is now live: a forward shortfall writes `buyerDefaultKey(contract.id)` into `programsState.applications`, deferred-pay settlement reads it, and `recordDefaultReputation` has two production callers. A default mutates score, standing and the blacklist durably.

## What works

- `buyerDefaultKey(contract.id)` (`src/farmbench/engine/marketing-contracts.ts:104`) is **written** in the shortfall branch (`:1173-1199`) and **cleared** on a granted appeal through `clearBuyerDefaultMarkers` (`:254-262`; tool at `tools/registry/market-channels.ts:156`). [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]
- `recordDefaultReputation` (`engine/reputation.ts:164-176`) is called both on deferred-pay default (`:900`) and on delivery shortfall (`:1168`), lowering the buyer score by 25–30 and incrementing `defaults`.
- The shortfall path also posts a real buyback payable/lien and a `CONTRACT_DEFAULT` notice (`:1178-1212`), so a default is a durable economic event, not just a score tweak.
- `get_reputation` / `get_market_standing` read back the score, band and blacklist (`community.ts`, `market-channels.ts:233-234`). [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]

## What is broken or missing for an AI agent

- The marker is written only by the *seller-shortfall* path (`:1131-1213`); there is no direct `record_buyer_default` tool and no automatic detection of an unpaid `deferred_pay` receivable becoming delinquent, so the agent cannot deliberately record a counterparty default. (F-08)
- `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` defaults to 0, so the `kind:'collection'` booking at `:813-830` is normally absent and `settleDueCollections` has no producer in the default run. (F-08)
- The appeal tool's description and success message claim it "restores ... reputation and standing" (`market-channels.ts:62,194`) but no `adjustReputation` call exists in that handler; only standing and the blacklist are restored. (F-03)

## How to fix

1. Add a `record_buyer_default` tool (or automatic delinquency detection) that writes the marker for a named buyer/contract.
2. Fix the appeal handler to call `adjustReputation(state, buyer, +hit, 'default appeal granted')`, or change the misleading description/message.
3. Add a seeded test asserting score, standing, blacklist and a 50% receivable haircut after a default and full restoration after an appeal.

## Evidence

`marketing-contracts.ts:104,254-262,269,813-830,900,1131-1213`; `reputation.ts:164-176`; `market-channels.ts:62,76,145-156,194`. Probe unavailable (EIO).
