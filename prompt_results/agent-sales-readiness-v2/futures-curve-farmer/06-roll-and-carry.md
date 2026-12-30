# 06 — Roll and carry

**Question:** can the agent roll from a near to a deferred contract and realize a
different price?

**Verdict:** **Working**, with transparency gaps. `roll_futures` closes the near
leg at the engine mark, opens the deferred leg at `futuresQuoteCents`, settles
the near-leg P&L and posts a balanced ledger; the reported spread is unrealized
and the tool does not say so.

## Design intent

`lat.md/events-markets.md#Contracts and futures` describes the futures curve and
nightly marks; `lat.md/marketing-channels.md` requires caller terms to be clamped
or ignored, and `src/farmbench/tools/registry/advanced-systems.ts#rollFuturesTool`
advertises "close the near leg at its mark, open the deferred leg with one
balanced margin/P&L posting and report the captured spread. Prices are never
caller-supplied."

## Source trace

`src/farmbench/tools/registry/advanced-systems.ts#rollFuturesTool` (`roll_futures`):

1. finds the `positionId` in `market.positions`,
2. validates `deliveryDay` 1..365 and computes `expiryYearIndex`,
3. `exitPriceCents = futuresMarkPriceCents(market, position, clock.yearIndex,
   clock.day)` — the engine mark of the near leg,
4. `entryPriceCents = futuresQuoteCents(market, marketCrop(position.crop),
   deliveryDay, clock.day, clock.yearIndex, expiryYearIndex)` — the deferred
   quote,
5. realizes near-leg `pnlCents`, computes new `marginCents` (8% of deferred
   notional) and one `exchangeFeeCents`,
6. posts `futuresSettlementEntries` (near leg) then margin for the new leg, then
   the fee,
7. removes the old position and appends the rolled position with the new
   `expiryDay`/`expiryYearIndex` and `entryPriceCents`, clearing stale marks and
   margin-call fields.

## Runtime evidence (seed 1)

From `probes/probe-futures-curve.seed1.ts`:

- `ROLL_NEAR_TO_DEFERRED` — d90 short (entry 470, 5,000 bu) rolled to d180:
  - `exitPriceCents: 470`, `entryPriceCents: 458`
  - `pnlCents: 0` (same instant, so the near leg settles flat)
  - `spreadCents: 60,000` = `(458 - 470) × 5000 × -1`
  - `feeCents: 229`, `marginCents: 183,200`
  - `cashDeltaCents: +4,571` = margin refund `188,000 - 183,200 = 4,800`
    minus `229`
  - new position `FUT-0-1-003` carries `expiryDay: 180`,
    `entryPriceCents: 458`, `markCents: 458`.
- `LEDGER_AFTER_ROLL` — `assertLedgerBalanced` passed; cash ledger equals cash
  mirror (9,815,878c); margin ledger equals open-position margin (183,200c).
- `ROLL_CLEAN_ARGS` — a later roll (opened day 181) rolled d220 → d300, reporting
  `exitPriceCents: 419`, `entryPriceCents: 456`, `spreadCents: -37,000` on 1,000
  bu; the engine quote wins and the ledger balances.
- `AFTER_EXPIRY_NIGHT` / `rolledPostings` — the rolled d180 position did not reach
  expiry: it was margin-called on day 7 and liquidated with
  `cash debit 103,200 / margin credit 183,200 / marketing debit 80,000`. The
  curve exposure is real, but the 8%/6% margin model can terminate carry before
  the deferred leg converges.

## What works

- Rolling is a genuine state mutation: the old position is retired, a new
  position with the deferred expiry and entry is stored, the near-leg P&L is
  booked, and cash/margin move with a balanced ledger.
- The deferred entry is a different price from the near entry (470 → 458),
  proving the roll changes the price basis as intended.

## What is broken or missing

1. **Spread wording (low):** `spreadCents` is the difference between the two
   quotes times quantity times direction; it is *not* settled cash. With a
   same-instant roll the near-leg `pnlCents` is 0, and the spread is unrealized
   until the new leg settles. `roll_futures` returns no `spreadSettled: false`
   or `unrealizedSpreadCents` field, unlike `roll_forward_contract`, which does.
2. **Backward rolls (low):** the description says "to a later delivery", but the
   handler only validates `1..365` and accepts same-day or earlier deliveries
   (the unit test even asserts a zero-spread same-day roll). There is no guard or
   notice.
3. **Carry is not a fee-adjusted certainty:** the roll into d180 moved from a
   470 quote to a 458 quote for a short (a 12c/bu lower lock), and the position
   was margin-liquidated at a loss before expiry. The agent must weigh term
   structure against margin maintenance, and the observation that shows margin
   risk is pruned (F-02).

## Fixes

- Add `spreadSettled: false` and `unrealizedSpreadCents: spreadCents` to the
  `roll_futures` result (mirroring `roll_forward_contract`).
- Reject or warn on `deliveryDay <= position.expiryDay` (or document same-day
  rolls explicitly) to match the "later delivery" description.
- Surface the rolled position and its margin risk in the observation (F-02 fix).

