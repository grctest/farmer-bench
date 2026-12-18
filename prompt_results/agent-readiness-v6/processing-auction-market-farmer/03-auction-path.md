# Stage 3 — Auction path (`manage_livestock action=auction`)

**Stage verdict: fully functional with one Medium compliance-consequence defect (PA-05).** The live ring runs seeded bids against an engine reserve, charges commission/yardage/shrink once, enforces transport welfare and the shared sale gate, ignores caller economics, and posts immediate cash. All claims are **source-verified**; no runtime probe.

## Evidence matrix

| Required capability | Public tool / action | Registration / availability | Handler + engine symbol | Evidence class |
| --- | --- | --- | --- | --- |
| Auction action | `manage_livestock action=auction` | `livestock.ts#livestockToolEntries` → `registry-livestock-depth.ts#manageLivestockDepth` line 269; advertised in `MANAGE_LIVESTOCK_ACTIONS`; phase of `manage_livestock`, livestock domain | source-verified |
| Integer head scope | `headCount` alias `head`, `Number.isSafeInteger`, `headCount > herd.head → INSUFFICIENT_INVENTORY` | lines 270-284 | source-verified |
| Seeded bids + reserve | `auctionBidsForState` → `auctionBidsAtSpread`; reserve `0.85 × welfare-adjusted book value` | engine `livestock-processing.ts#auctionBidsForState` (line 1193), `#auctionBidsAtSpread` (line 1156); tool constants `AUCTION_RESERVE_FRACTION=0.85`, `AUCTION_SHRINK_PCT=2.5` (depth lines 88-89) | source-verified |
| Commission / yardage / shrink | `auctionFeeSchedule` + `cullSettlementCents` | engine `livestock-processing.ts#auctionFeeSchedule` (line 541), `#cullSettlementCents` (line 590), `#auctionSale` (line 678) | source-verified |
| Transport welfare | `transportWelfare` + `transport.payoutMultiplier` | depth lines 347-370, 411-432 | source-verified |
| Caller price rejection | `bidSpreadFraction`, `reserveCentsPerHead`, `commissionBps`, `yardageCentsPerHead`, `shrinkPct` echoed in `ignoredArgs` | depth lines 396-402 | source-verified |
| Immediate cash | `livestockSaleBookValueEntries(..., proceedsAccountId:'cash')` + `postLedgerEntry` + `cashCents = accountBalanceCents(ledger,'cash')` | depth lines 459-481 | source-verified |
| Processor-net comparison | result publishes `netCents`, `feeCents`, `spreadCents`, `winningBidCentsPerHead`, `settlement` | `AuctionResult` (`livestock-processing.ts` lines 659-675) | source-verified |

## Complete trace

**Exposed.** `auction` is one action of the single registered `manage_livestock` tool; no duplicate tool name exists. The schema for `manage_livestock` admits `action`, `head`/`headCount`, `herd_id`, `transportCondition`, `hours`, etc. (`input-schema-fallbacks.json tools.manage_livestock`). The action is advertised in `MANAGE_LIVESTOCK_ACTIONS` and dispatched by the depth layer after core/feed/water handlers return `null` (`tool-plumbing.md#Tool plumbing#Livestock action tables`; `registry-livestock.ts` layered dispatch).

**Reachable.** No market-maturity gate is applied: `livestockSaleGate` is called with `allowImmatureLiveSale: true` (depth line 289), so an early, lighter animal can be sold at its live value. All structural gates remain (stage 4). Unknown herd, non-integer head and over-inventory are rejected before any mutation.

**Executed.** Bids are drawn from the seeded `uniform(seed,'livestock',day,rngPhaseCoordinate(...),index)` stream (depth lines 371-385), spread by persisted buyer standing via `auctionSpreadFractionForState` (`livestock-processing.ts` line 466). `auctionSale` selects the highest bid (tie-broken by `compareCodeUnits`), refuses when below the 85% reserve (`RESERVE_NOT_MET`) or with no bids (`NO_BIDS`), then delegates the single fee/spread calculation to `cullSettlementCents`. Wool/sheep lots use `sheepCarcassGradeForHerd` × `gradeMultiplier` before the ring. On a win, `removeHeadAndValue` retires head, `appendHerdMovement` records `kind:'sale'` with the buyer id and animal ids, and a balanced ledger entry moves `valueRemovedCents` and `result.netCents` to `cash`.

**Effective.** Every monetary input is caller-untrusted: `AUCTION_RESERVE_FRACTION`, `AUCTION_SHRINK_PCT`, `auctionFeeSchedule.commissionBps` (base 200 bps, 25 bps repeat-seller discount, +50 premium channel) and the standing-derived spread are engine-owned. The result exposes the full `CullSettlement` breakdown and the applied spread so the agent can compare the ring against `send_to_processing` net proceeds. The only caller lever is `premiumChannel: true`, which *raises* commission — it cannot mint value.

**Observable and recoverable.** `AUCTION_UNSOLD` returns the full `AuctionResult` (`reason`, winning bid, reserve) for diagnosis, but it returns the pre-gate `state` (PA-05). Retry is safe: no head or cash moved, and the gate's structural reasons are available through the shared codes.

**Settled and durable.** Auction cash posts synchronously once per sale; no scheduled item is created, so no Night receivable is pending. Head/value removals and the movement record survive the next tick and are included in NAV via `livestockNavValueCents` and the ledger cash mirror.

**Repeatable and economical.** A second auction on a later day works; repeat sellers earn the lower commission by `herd.movements.some(kind==='sale'|'processing')` (depth lines 388-395). Guard paths (`NO_BIDS`, `RESERVE_NOT_MET`, gate refusal) leave head and cash untouched.

## Defect localized here

- **PA-05 (Medium):** depth `registry-livestock-depth.ts` line 433-439 returns `{ state, code:'AUCTION_UNSOLD', data: result }` — the original `state`, not `gate.state`. When `livestockSaleGate` posted an unreported-movement evasion fine (`sale-gate.ts` lines 740-746), that ledger fine is silently discarded on an unsold ring. The gate-blocked branch at line 291 correctly returns `gate.state`, so the loss is specific to the downstream unsold path.
