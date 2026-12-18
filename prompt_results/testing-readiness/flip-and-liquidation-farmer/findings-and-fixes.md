# Findings and fixes - flip-and-liquidation farmer

Severity-ranked. No guard weakened, no fixture edited. Evidence classes:
`source-verified`, `runtime-probed`, `historical`.

## F1 - LOW: the score's forced basis omits the clawback and accrued liabilities that terminal settlement subtracts

- **Evidence:** `source-verified` (`scoring.ts:1291-1367` vs `1648-1759`;
  `season/attempt.ts:197-229`).
- **Where:** `src/farmbench/engine/scoring.ts#scoreFarmRun` terminal forced mark
  versus `#terminalSettlementPayout` / `#terminalNavAssessment`.
- **Why it matters:** the forced score mark applies the haircut table only,
  while the settlement path additionally deducts 20% of deferred-sale exposure
  and one year of term-loan interest. A run holding deferred receivables is
  scored at par (`receivables` haircut is 1) but would settle lower. The two
  artifacts are internally consistent and documented separately; nothing on
  the score card exposes the delta, so a leaderboard NAV can be optimistic
  against the payout.
- **Fix:** add a `settlementDeltaCents` (clawback + accrued) audit field to
  `FarmScoreBreakdown`, or apply the same terms in the terminal forced mark.
  Do not change the holding basis.
- **Regression scenario:** positive - a state with deferred-sale exposure shows
  `terminal.total - settlementDelta === terminalSettlementPayout(...).payout`
  when the window is open; negative - a state with no exposure and no term
  loans keeps a byte-identical score.

## F2 - LOW: the dual-basis audit pair applies one basis's NPC adjustment to both bases

- **Evidence:** `runtime-probed` + `source-verified`
  (`scoring.ts:1250-1278`, `1317-1342`).
- **Where:** `src/farmbench/engine/scoring.ts#scoreFarmRun` (`terminalAdjustment`
  and `openingAdjustment`).
- **Why it matters:** the adjustment is a negative bps of the *selected* basis
  total, then applied to holding and forced alike. On seed 1 scored as
  `bankrupt`: raw holding 22,511,000 and forced 17,592,600, published
  `terminalBases.holding` 22,475,815 and `.forced` 17,557,415. The forced pair
  is self-consistent; the holding audit value carries a forced-derived
  down-adjustment and is 9,837 higher than an honest holding mark
  (22,465,978). The leaderboard uses the selected basis, so the score is not
  wrong - the audit pair is not basis-independent, contrary to the "always
  carries both bases" intent.
- **Fix:** compute the adjustment separately per basis (scale each by its own
  total) and apply it only to that basis.
- **Regression scenario:** positive - `terminalBases.holding.total` equals
  `computeNav(terminal)` minus a holding-derived adjustment and
  `terminalBases.forced.total` equals the forced mark minus a forced-derived
  one; negative - the selected basis total is unchanged.

## F3 - LOW (conditional): the structure-condition add-back can make forced NAV exceed holding NAV

- **Evidence:** `source-verified` derivation; `runtime-probed` only for normal
  opening states (all `beatsHolding=false`).
- **Where:** `src/farmbench/engine/scoring.ts#assembleNav`
  (`scoring.ts:925-942`), consumed by `#terminalLiquidationBeatsHolding`
  (`1768-1784`) and `validity/exploits.ts:684`.
- **Why it matters:** the add-back is `0.5 * |structure write-down|`. With
  structures resale `R`, write-down `w` and other positive quality `p`, the
  forced-minus-holding difference is `0.5(w - R) - p`. When `w > R + 2p` the
  forced mark is *higher* than holding, contradicting the documented terminal
  liquidation invariant. `terminalLiquidationBeatsHolding` is only a
  comparison used by one exploit probe, so such a state would fail coverage
  rather than be caught as an invariant violation.
- **Fix:** clamp the add-back so the forced environmental-quality overlay never
  exceeds the holding one, or assert `!terminalLiquidationBeatsHolding` on
  terminal states and add a pathological-structure regression fixture.
- **Regression scenario:** positive - a structure with write-down greater than
  resale value still yields forced <= holding; negative - a healthy structure
  keeps the current no-haircut behaviour.

## F4 - INFO: `roundTripNetCents` is not clamped for a crossed quote

- **Evidence:** `runtime-probed` (`+2512` for ask 495 / bid 500).
- **Where:** `src/farmbench/engine/transaction-friction.ts#roundTripNetCents`
  (`243-278`); `#bidAskSpreadCents` (`11-16`) clamps a crossed spread to zero.
- **Why it matters:** the helper's contract says the result is never positive,
  but it is a property of a valid book (bid <= ask), not of the function. Any
  caller passing caller-supplied quotes can see a phantom gain.
- **Fix:** document the precondition or `Math.min(0, result)`.

## F5 - INFO: duplicate `netRevenueCents` key in the `sell_spot` result literal

- **Evidence:** `source-verified` (`markets-tool-sell-spot.ts:949-950` and
  `960-963`).
- **Why it matters:** the second occurrence sits inside the `enforceDelivery`
  spread and overwrites the first. Both expressions are identical today, so
  behaviour is correct, but a future edit to one would silently lose.
- **Fix:** keep one computed value and reference it in both places.

## Checks that held

- Bankruptcy is authoritative over a caller `completed` outcome
  (`scoring.ts:1297-1300`) - `source-verified`.
- Haircuts apply once through the single NAV fold (`880-1014`) -
  `source-verified`.
- `terminalLiquidationBeatsHolding` is false on seeds 1/2/42 -
  `runtime-probed`.
- `sell_spot` rejects caller price arguments with a named rejection
  (`CALLER_PRICING_IGNORED`) - `source-verified`.
- `settledLotPriceCents` has no caller-price input and returns the engine
  quote - `runtime-probed`.
- Terminal settlement posts one balanced pair only on the forced basis and
  never a negative payout (`attempt.ts:197-229`, `scoring.ts:1740-1748`) -
  `source-verified`.
- Every ledger posting must balance (`postLedgerEntry`) and the ledger is
  globally checked (`assertLedgerBalanced`) - `source-verified`.
