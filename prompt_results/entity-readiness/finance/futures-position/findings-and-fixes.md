# Futures position - findings and fixes

Counts: **Critical 0, High 0, Medium 2, Low 2.** Every finding is source-verified against current `src/`. Runtime is not re-probed.

---

## FUT-01 - Margin call is not surfaced with its cure tool or on the deadline wall

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/quotes.ts:691-698` (`get_futures_positions` returns `enablingTool: 'close_position'`); `src/farmbench/engine/observe-alerts.ts:3322` (`OPTION_MARGIN_CALL` mapped, no `MARGIN_CALL`); `src/farmbench/engine/observe-alerts.ts:583-590` (`namedDeadlines` publishes futures expiry only); `src/farmbench/engine/market-system.ts:1263-1275` (notice does carry `deposit_futures_margin`).
- **Why it matters:** An agent that scans the position readout or the deadline wall can miss the 3-day cure window and be liquidated even though a cure tool exists. This is hidden state / material agent friction.
- **Exact fix:** In `get_futures_positions`, set `enablingTool` to `deposit_futures_margin` when `position.marginCallDeadlineDay !== undefined`, else `close_position`. Add `MARGIN_CALL: 'deposit_futures_margin'` and `MARGIN_LIQUIDATION: 'get_futures_positions'` to the `noticeEnablingTool` map. In `namedDeadlines`, push a `futures_margin_call` deadline using `marginCallYearIndex`/`marginCallDeadlineDay` with `FUTURES_MARGIN_ENABLING_TOOL`.
- **Positive regression:** Open a position, move the mark below maintenance at Night; assert the notice, the position row's `enablingTool`, and `namedDeadlines` all name `deposit_futures_margin` with the same absolute deadline; deposit enough margin and assert the deadline clears.
- **Negative regression:** Deposit a token amount that leaves equity below the floor; assert the deadline does not restart and the readout still names the cure tool.

---

## FUT-02 - Forced liquidation does not remember a default in reputation

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/market-system.ts:1278-1312` (`enforceFuturesMaintenance` liquidation path); `src/farmbench/engine/reputation.ts:266` (`recordDefaultReputation` exists and is not called here).
- **Why it matters:** The maintenance floor already reads broker standing (`market-system.ts:1110-1119`), but a liquidation never lowers it. Repeated defaults have no standing consequence, so the advertised reputation consequence is dead for this instrument.
- **Exact fix:** After posting the liquidation entries, call the same standing update used by other defaults (e.g. `recordDefaultReputation(next, COUNTERPARTY.processor, Math.max(0, -unrealized))`) or an explicit `adjustReputation` hit, and assert the new score in the notice.
- **Positive regression:** Force a liquidation; assert the processor standing score drops and the next maintenance floor is wider for the same mark.
- **Negative regression:** A position that is cured before the deadline must leave standing unchanged.

---

## FUT-03 - `initialMarginCents` readout is hypothetical, not the posted margin

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/quotes.ts:683-685`.
- **Why it matters:** The row spreads the real `marginCents` but also publishes `initialMarginCents` recomputed at the current mark. After a mark move the two disagree, which can mislead an agent about how much margin it actually has.
- **Exact fix:** Rename to `initialMarginAtMarkCents` (or compute at entry price) and keep `marginCents` as the posted figure; add a `marginBasis` label.
- **Positive regression:** After an adverse mark move, assert `marginCents` equals the ledger margin and the hypothetical field is labelled as at-mark.
- **Negative regression:** On the opening day the two values must be equal and consistently labelled.

---

## FUT-04 - Caller price arguments are silently ignored on `buy_futures`

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/markets.ts:1056-1104`; compare `IGNORED_SALE_PRICE_ARGS` at `engine/markets.ts:156-168`.
- **Why it matters:** The engine correctly refuses caller economics, but the agent gets no feedback that `priceCents`/`markCents` were discarded, unlike sale tools.
- **Exact fix:** Collect any `IGNORED_SALE_PRICE_ARGS` present in `input` into `ignoredArgs` on the OK response (and on rejections where useful).
- **Positive regression:** Call `buy_futures` with `priceCents`; assert the entry price equals the engine quote and `ignoredArgs` contains `priceCents`.
- **Negative regression:** A call without price aliases must return no `ignoredArgs`.
