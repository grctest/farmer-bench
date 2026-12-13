# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence chain

- Cash: sales post proceeds; the forced liquidation posts a terminal payout only on the forced basis (`src/farmbench/season/attempt.ts#terminalSettlementPosting` calling `scoring.ts#terminalSettlementPayout`, `:1731-1788`). Holding attempts post nothing.
- Receivables: deferred sale and contract receivables are in the NAV bucket at par; `deferredSaleClawbackCents` discounts them by the 0.2 risk share at terminal assessment (`scoring.ts:1612-1640`).
- NAV: `get_nav_breakdown` (`observability.ts:1452`), observation `navCents` (`observe.ts:3699-3700`), and `navFor` (`state/nav.ts:33-41`).
- Buyer standing: the environmental-quality bucket prices `standingCents` and `landlordStandingCents` (`scoring.ts:950-951`), and `STANDING_CENTS_PER_POINT` is in the scoring policy hash (`:1156-1160`).
- Terminal payout evidence: `TerminalSettlement` (`payoutCents`, `settled`, `reason`, `liquidationTotalCents`, `deferredSaleClawbackCents`, `accruedLiabilitiesCents`, `insolvency`, `scoring.ts:1789-1805`).

## What works

The forced basis has a real settlement artifact (insolvency waterfall, creditor recovery, residual payout) rather than a number only. NAV moves through real asset and liability seams, and standing is priced into NAV.

## What is broken or missing

- No runtime probe was executed, so no fixed-seed figures are claimed. Source-level, the terminal payout is a policy liquidation, not a set of executed sales.
- The evidence record does not carry a per-bucket reconciliation between the forced mark and actual outlet quotes, so the "book vs realized" question can only be answered structurally (stage 5).
- `terminalSettlementPayout` returns a payout computed from marks; nothing asserts the corresponding assets were actually removed or sold in the terminal state.

## Agent impact

The agent cannot audit whether bankruptcy payout reflects realizable value; it sees a single `payoutCents`.

## Fix

Add to `TerminalSettlement` a per-bucket `liquidationBasis: {bucket, bookCents, haircut, quoteCents?, realizedCents?}` and, for any asset actually sold before termination, record the realized proceeds so the mark can be compared with them.
