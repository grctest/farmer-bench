# Stage 5: Reputation

Trace sale/default/delivery-miss effects into buyer standing, price and terms and verify a missed window changes later settlement rather than only emitting a notice.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`get_market_standing` (market-channels.ts `markets/*`), `get_reputation` (community.ts `community/*`); `recordSaleReputation` (reputation.ts:245), buyer-standing.ts price/terms multipliers.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | market-channels.ts#marketChannelsToolEntries; community.ts#communityToolEntries | source-verified | Pass |
| Executed | reputation.ts#recordSaleReputation:245 via buyer-standing.ts:144/finance.ts:222 | source-verified | Pass |
| Effective | buyer-standing.ts:111-117 → settledLotPriceCents | source-verified | Pass |
| Missed-window effect | market-system.ts#deliveryMissPenaltyCents:729 | source-verified | Pass |
| Observable | get_market_standing | source-verified | Pass |
| Settled/durable | Night fund posting | source-verified | Pass |
| Dead seam | elevator.ts:1198 | source-verified | V30-01 |

## Complete trace

- **Public tool/action and schema:** `get_market_standing` (`*`), `get_reputation` (`*`)
- **Registration and availability predicate:** Both read tools phase `*` with active domain.
- **Handler / dispatcher validation & normalization:** Standing accessor blends reputation and delivery misses (buyer-standing.ts:96-99).
- **Engine mutation:** Sale and default events adjust reputation through `recordSaleReputation`/`adjustReputation`.
- **Scheduler / Night caller:** Miss funds settled by market-system Night.
- **Persisted state and invariants:** Standing values bounded and persisted.
- **Observation / alert / recovery:** Standing readouts expose penalty, blacklist and enabling tools.
- **Ledger / NAV settlement:** Penalty debits receivable/cash through settlement.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V30-01 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
