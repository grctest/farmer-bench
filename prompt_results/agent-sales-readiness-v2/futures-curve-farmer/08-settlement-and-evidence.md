# 08 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show any curve or carry value landing
in cash, receivables, NAV or buyer standing, or is the curve absent?

**Verdict:** **Present and settled.** A seed-1 365-day dispatcher run shows the
curve and its carry land in **cash, marketing and NAV** through real ledger
postings and expiry settlement. No receivables or buyer-standing effect exists
because futures are cash-settled exchange contracts (the broker floor reads
standing but futures trading does not change it).

## Design intent

`lat.md/events-markets.md#Contracts and futures` — futures are cash-settled,
never physically delivered; at expiry `settleExpiredFutures` releases margin,
books P&L through `futuresSettlementEntries`, removes the position and moves no
bushels. `lat.md/validity.md` requires evidence from executed probes rather than
assumed presence.

## Source trace

- `src/farmbench/engine/market-system.ts#createMarketSystem` calls
  `settleExpiredFutures` then `markFuturesToMarket` on the Night, and
  `enforceFuturesMaintenance` handles margin calls/forced liquidation.
- `futuresSettlementEntries` posts `cash`/`margin`/`marketing`/`other_income`/
  `accounts_payable` in a balanced entry; `postLedgerEntry` records it with a
  stable `onceKey` on expiry (`FUTURES-EXPIRY:<id>`) and liquidation
  (`FUTURES-LIQUIDATION:<id>`).
- `computeNav` (`src/farmbench/engine/scoring.ts`) carries margin assets and
  unrealized P&L into NAV.

## Runtime evidence (seed 1, fixed 365-day season)

Probe `probes/probe-futures-curve.seed1.ts`, clock 0.1 morning → 1.1 morning
(1,460 ticks):

- `OPENING` — cash 10,000,000c; NAV 22,137,700c.
- `BUY_NEAR_FORGED_PRICE` — d90 short at 470 (spot 460): curve premium
  +10c/bu × 5,000 bu = 50,000c of expected edge embedded in the entry.
- `BUY_DEFERRED` — d180 short at 458 (spot 460): −2c/bu curve discount, showing
  the term structure is downward-sloping there and the agent must choose the
  right expiry.
- `ROLL_NEAR_TO_DEFERRED` — roll d90 → d180 reported `spreadCents: 60,000`;
  cash moved 4,571c (margin release minus 229c fee); ledger balanced.
- `AFTER_EXPIRY_NIGHT` — the rolled d180 position was margin-called on day 7 and
  liquidated: posting `cash debit 103,200 / margin credit 183,200 / marketing
  debit 80,000`; notice `MARGIN_LIQUIDATION` (the curve value was real but the
  margin model forced it out before expiry).
- `ONE_DAY_CONTRACT_SETTLED` — a d182 contract opened day 181 at 450 settled on
  day 183 morning with posting
  `cash debit 33,000 / margin credit 36,000 / marketing debit 3,000` and notice
  `FUTURES_EXPIRY_SETTLED` ("settled at expiry 182 with P&L -3000c").
- `LEDGER_AFTER_ROLL` / `YEAR_END` — `assertLedgerBalanced` passes; cash ledger
  equals cash mirror throughout.
- `YEAR_END` — clock 1.1 morning, ticks 1,460; cash **9,153,516c** (mirror
  9,153,516c), margin ledger 0, accounts payable 0, NAV **20,733,408c**,
  open positions 0, **20 futures ledger postings**, 1 expiry-settled notice,
  2 margin notices.
  Posting memos include: margin and exchange fee for both opens, close +
  fee, roll settle + roll margin + fee, liquidation, late roll settle/margin/fee,
  and the expiry of `FUT-0-181-006`.

## What lands where

| Channel | Curve/carry effect |
|---|---|
| Cash | Margin, fees and realized P&L post through `postLedgerEntry` (balance checked every step). |
| Marketing (P&L) | Realized close/roll/expiry/liquidation P&L debits or credits `marketing`. |
| Other income | Profitable P&L credits `other_income` (`futuresSettlementEntries`). |
| Accounts payable | A loss beyond posted margin credits `accounts_payable` (not observed in this probe; 0c). |
| NAV | Margin asset and unrealized P&L feed `computeNav`; fell from 22.14M to 20.73M because the probe ran a futures-only farm with operating costs. |
| Receivables | None — futures have no receivable leg. |
| Buyer standing | None — futures trading does not write standing; only `futuresMaintenanceFloorCents` reads reputation to set the maintenance floor. |

## Is the curve "absent"?

No. The curve is live (470 vs 460 on day 1), reaches entry notional and margin,
moves cash at close/roll/liquidation/expiry, and is reflected in NAV. The
remaining weaknesses are discoverability (F-01/F-02), expiry-blind fees (F-03),
and the lack of a spread-settled flag on rolls (F-04), not an absent curve.

## Caveats of this probe

- The clock is advanced with the engine `endPhase` over the standard
  markets/finance/climate/events systems instead of 365 `advance_one_day`
  dispatcher calls, because the full raster kernel costs ~22 s/day in this
  container. The market, ledger and futures authorities are the same; every
  agent decision still uses `invokeTool`.
- No `--seed 1` full-agronomy run was attempted; the lens is the futures term
  structure, and the farm's operating economics are out of scope.

