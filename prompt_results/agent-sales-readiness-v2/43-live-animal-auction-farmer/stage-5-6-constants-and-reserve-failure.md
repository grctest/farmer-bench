# Stages 5-6: Constants and Reserve failure

## Stage 5 — Constants

Design intent: the published commission and reserve fractions must be the ones the sale path consumes.

| Field | Trace |
|---|---|
| Public tool/action & schema | `AUCTION_BASE_COMMISSION_BPS` (engine/livestock-processing.ts:47, value 200) and `AUCTION_YARDAGE_CENTS_PER_HEAD` (:50, value 150); `AUCTION_RESERVE_FRACTION` (tools/livestock/registry-livestock-depth.ts:88, value 0.85); `AUCTION_SHRINK_PCT` (:87, value 2.5). |
| Registration / availability | `AUCTION_BASE_COMMISSION_BPS` is consumed by `auctionFeeSchedule` (:540-560), which the tool calls at registry-livestock-depth.ts:376-383. `AUCTION_RESERVE_FRACTION` is consumed at :409-411. `AUCTION_SHRINK_PCT` at :418. |
| Handler | registry-livestock-depth.ts:376-420 |
| Engine mutation | None directly; they set fee/reserve/shrink inputs. |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | Repeat-seller loyalty lowers commission by 25 bps (floor 100); premium channel adds 50 bps (livestock-processing.ts:548-551). |
| Observation/alert | `feeSchedule` is returned (:486). Reserve fraction is not returned. |
| Ledger/NAV settlement | Fees reduce `netCents`. |
| Source symbol | livestock-processing.ts:47; registry-livestock-depth.ts:88 |
| Evidence class | source-verified |

Result: all three constants are consumed by the live sale path. `AUCTION_RESERVE_FRACTION` is module-private, so it is not published to the agent (F43-4).

## Stage 6 — Reserve failure

Design intent (prompt lens): a below-reserve auction must leave the animal unsold **and record a real loss**.

| Field | Trace |
|---|---|
| Public tool/action & schema | Same auction action. Reserve is computed at registry-livestock-depth.ts:409-411; a caller `reserveCentsPerHead` is placed in `auctionIgnoredArgs` (:384-390). |
| Registration / availability | n/a |
| Handler | `auctionSale` returns `sold:false, reason:'RESERVE_NOT_MET'` with zero fees (engine/livestock-processing.ts:728-746). The tool returns `AUCTION_UNSOLD` with `state` unchanged (registry-livestock-depth.ts:421-427). |
| Engine mutation | None on failure: no head removed, no ledger entry, no standing change. |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | Herd unchanged (correct); no loss record (the gap). |
| Observation/alert | `AUCTION_UNSOLD` + `AuctionResult`. |
| Ledger/NAV settlement | Nothing posted. |
| Source symbol | registry-livestock-depth.ts:421; engine/livestock-processing.ts:728 |
| Evidence class | source-verified |

Result: the animal correctly stays unsold, but there is **no recorded loss** (no yardage/listing fee, no expense, no standing penalty). The prompt requires a real unsold loss; that capability is missing (F43-2). The agent also cannot choose the reserve (F43-1).
