# Stage 4 - Sale gate

`contractReviewBlock` is a live, state-derived block on four sale handlers, but
not on the spot-grain or elevator-settlement outlets. A blocked review can
therefore be routed around by switching outlet (F111-04).

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_consultation` books the lawyer/contract consult; the block appears on sale tools | `consultationToolEntries`; sale tools in `marketsToolEntries`, `marketChannelsToolEntries` | Sale handlers | `contractReviewBlock` reads the latest resolved contract-topic reply | Night resolves the reply (`advanceConsultationNight`) | `contractReviewFor` sorts by arrival and re-derives the verdict from `contractReview` (or confidence/suggestion); freshness from `consultationIsFresh` | Sale rejection carries `enablingTool: manage_consultation` and a reason naming the consult id | No cash moves on rejection | `src/farmbench/engine/consultation.ts#contractReviewBlock`; `#contractReviewFor`; `#contractReviewVerdict` | source-verified |
| Effective - verdict is state-derived | Same | Same | Same | `contractReviewVerdict`: `blocked` when suggestion is `seek_second_opinion` or confidence < 0.6; `downgraded` < 0.75; else `clear`; stamped at reply time and persisted | Same | Caller cannot pass a verdict | - | - | `src/farmbench/engine/consultation.ts#contractReviewVerdict` | source-verified |
| Gated outlet - `sell_forage` | `sell_forage` | `marketsToolEntries` | `sell_forage` invoke | Returns `reviewBlock.code` before pricing | - | - | data: product, lotId, enablingTool, reason | - | `src/farmbench/tools/registry/markets.ts:763` | source-verified |
| Gated outlet - `sell_product` | `sell_product` | `marketsToolEntries` | `sell_product` invoke | Same | - | - | Same | - | `src/farmbench/tools/registry/markets.ts:1003` | source-verified |
| Gated outlet - `sell_direct` | `sell_direct` | `marketChannelsToolEntries` | `sell_direct` invoke | Same | - | - | data: channel, crop, enablingTool, reason | - | `src/farmbench/tools/registry/market-channels.ts:501` | source-verified |
| Gated outlet - finished-good lot sale | internal `sellFinishedGoodLot` | used by a registered market tool | helper | Returns the block code | - | - | - | - | `src/farmbench/tools/registry/markets.ts:180` | source-verified |
| Ungated outlet - `sell_spot` | `sell_spot` | `marketsToolEntries` (sell-spot module) | `sell_spot` invoke | Enforces buyer standing and lien, **not** `contractReviewBlock` | - | - | - | - | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:128,203,233,326` | source-verified |
| Ungated outlet - `settle_elevator` | `settle_elevator` | `logisticsToolEntries` | `settle_elevator` invoke | Enforces buyer standing, **not** `contractReviewBlock` | - | - | - | - | `src/farmbench/tools/registry/logistics.ts:1414,1554` | source-verified |
| Observable / recoverable | `manage_consultation action=status` | Same | Status branch | - | - | Reply row shows `contractReview` verdict, expiry and enabling tool | Block names `manage_consultation` | - | `src/farmbench/tools/registry/consultation.ts:216-240` | source-verified |

## Walk decision

- `contractReviewBlock` blocks a sale until a fresh review exists, with a
  specific enabling tool: **present on four outlets**, absent on two others.
- A stale review fails closed (`CONSULT_STALE`) and a blocked verdict fails
  closed (`CONTRACT_REVIEW_REQUIRED`) on the gated outlets.
- Fully functional across the sale surface: **no** (F111-04).

## Notes

- An agent with no contract consult is unaffected (`undefined` review is
  neutral); the gate only bites after the agent has paid for a lawyer reply.
- `downgraded` does not block; only `blocked` and staleness do.
