# Stage 4: Collection

Trace delivery settlement, deferred-pay receivables, buyer-default haircut/write-off, appeal, Night collection, blacklist restoration and cash/NAV reconciliation.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`settleDueCollections` (marketing-contracts.ts:310 → :944), `buyerDefaultKey` (:145), `clearBuyerDefaultMarkers` (:295 → market-channels.ts:240), `appeal_contract_default` (market-channels.ts M/A/E).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | market-channels.ts#marketChannelsToolEntries appeal | source-verified | Pass |
| Executed | marketing-contracts.ts:944 Night path | source-verified | Pass |
| Effective | clearBuyerDefaultMarkers→market-channels.ts:240 | source-verified | Pass |
| Effective | appealEvidenceSatisfied→market-channels.ts:168 | source-verified | Pass |
| Settled/durable | receivable clearing once | source-verified | Pass |
| Observable | get_market_standing | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `appeal_contract_default` (M/A/E) plus Night collection systems.
- **Registration and availability predicate:** Requires a recorded default marker.
- **Handler / dispatcher validation & normalization:** Appeal handler validates evidence via `appealEvidenceSatisfied` before clearing markers.
- **Engine mutation:** Default haircut/write-off and collection post through `settleDueCollections`.
- **Scheduler / Night caller:** Night market system calls the collection settlement path.
- **Persisted state and invariants:** Unique collection IDs and blacklist markers persisted.
- **Observation / alert / recovery:** Standing restoration visible in `get_market_standing`.
- **Ledger / NAV settlement:** Cash and NAV reconcile once; no cash mint on appeal.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
