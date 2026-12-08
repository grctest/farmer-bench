# Futures position - findings and fixes

Counts (enhanced): **Critical 0, High 0, Medium 4, Low 2.** Original counts: Critical 0, High 0, Medium 2, Low 2. Every finding is source-verified against current `src/`. Runtime is not re-probed.

---

## FUT-01 - Margin call is not surfaced with its cure tool or on the deadline wall

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/quotes.ts:691-698` (`get_futures_positions` returns `enablingTool: 'close_position'`); `src/farmbench/engine/observe-alerts.ts:3322` (`OPTION_MARGIN_CALL` mapped, no `MARGIN_CALL`); `src/farmbench/engine/observe-alerts.ts:583-590` (`namedDeadlines` publishes futures expiry only); `src/farmbench/engine/market-system.ts:1263-1275` (notice does carry `deposit_futures_margin`).
- **Why it matters:** An agent that scans the position readout or the deadline wall can miss the 3-day cure window and be liquidated even though a cure tool exists. This is hidden state / material agent friction.
- **Exact fix:** In `get_futures_positions`, set `enablingTool` to `deposit_futures_margin` when `position.marginCallDeadlineDay !== undefined`, else `close_position`. Add `MARGIN_CALL: 'deposit_futures_margin'` and `MARGIN_LIQUIDATION: 'get_futures_positions'` to the `noticeEnablingTool` map. In `namedDeadlines`, push a `futures_margin_call` deadline using `marginCallYearIndex`/`marginCallDeadlineDay` with `FUTURES_MARGIN_ENABLING_TOOL`.
- **Positive regression:** Open a position, move the mark below maintenance at Night; assert the notice, the position row's `enablingTool`, and `namedDeadlines` all name `deposit_futures_margin` with the same absolute deadline; deposit enough margin and assert the deadline clears.
- **Negative regression:** Deposit a token amount that leaves equity below the floor; assert the deadline does not restart and the readout still names the cure tool.

Re-verified: `tools/registry/quotes.ts:691-698`, `engine/observe-alerts.ts:583-592`, `:3322` (source-verified) - the readout still hard-codes `close_position`, `namedDeadlines` still publishes only `futures_expiry`, and the notice-enabling map still has `OPTION_MARGIN_CALL` but no `MARGIN_CALL`/`MARGIN_LIQUIDATION`. The margin-call notice itself still carries `deposit_futures_margin` (`market-system.ts:1263-1274`).

---

## FUT-02 - Forced liquidation does not remember a default in reputation

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/market-system.ts:1278-1312` (`enforceFuturesMaintenance` liquidation path); `src/farmbench/engine/reputation.ts:266` (`recordDefaultReputation` exists and is not called here).
- **Why it matters:** The maintenance floor already reads broker standing (`market-system.ts:1110-1119`), but a liquidation never lowers it. Repeated defaults have no standing consequence, so the advertised reputation consequence is dead for this instrument.
- **Exact fix:** After posting the liquidation entries, call the same standing update used by other defaults (e.g. `recordDefaultReputation(next, COUNTERPARTY.processor, Math.max(0, -unrealized))`) or an explicit `adjustReputation` hit, and assert the new score in the notice.
- **Positive regression:** Force a liquidation; assert the processor standing score drops and the next maintenance floor is wider for the same mark.
- **Negative regression:** A position that is cured before the deadline must leave standing unchanged.

Re-verified: `engine/market-system.ts:1278-1314`, `engine/reputation.ts:266-278` (source-verified) - the liquidation branch posts the settlement and a notice but never calls `recordDefaultReputation`/`adjustReputation`.

---

## FUT-03 - `initialMarginCents` readout is hypothetical, not the posted margin

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/quotes.ts:683-685`.
- **Why it matters:** The row spreads the real `marginCents` but also publishes `initialMarginCents` recomputed at the current mark. After a mark move the two disagree, which can mislead an agent about how much margin it actually has.
- **Exact fix:** Rename to `initialMarginAtMarkCents` (or compute at entry price) and keep `marginCents` as the posted figure; add a `marginBasis` label.
- **Positive regression:** After an adverse mark move, assert `marginCents` equals the ledger margin and the hypothetical field is labelled as at-mark.
- **Negative regression:** On the opening day the two values must be equal and consistently labelled.

Re-verified: `tools/registry/quotes.ts:675-689` (source-verified) - `initialMarginCents` is still `round(mark * qty * 0.08)` beside the spread `marginCents`.

---

## FUT-04 - Caller price arguments are silently ignored on `buy_futures`

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/markets.ts:1056-1104`; compare `IGNORED_SALE_PRICE_ARGS` at `engine/markets.ts:156-168`.
- **Why it matters:** The engine correctly refuses caller economics, but the agent gets no feedback that `priceCents`/`markCents` were discarded, unlike sale tools.
- **Exact fix:** Collect any `IGNORED_SALE_PRICE_ARGS` present in `input` into `ignoredArgs` on the OK response (and on rejections where useful).
- **Positive regression:** Call `buy_futures` with `priceCents`; assert the entry price equals the engine quote and `ignoredArgs` contains `priceCents`.
- **Negative regression:** A call without price aliases must return no `ignoredArgs`.

Re-verified: `tools/registry/markets.ts:1056-1186`, `engine/markets.ts:156-168` (source-verified) - the handler reads only `crop`, `deliveryDay`, `qty`/`quantityBu` and `side`; no price alias is read or reported.

---

## New findings (enhancement pass)

## NEW-01 - Margin-call deadline is not year-rolled, so the cure window shortens at year end

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/market-system.ts:1242-1259` (`marginCallDeadlineDay: clock.day + FUTURES_MARGIN_CURE_DAYS`, `marginCallYearIndex: clock.yearIndex`; overdue when `clock.yearIndex !== position.marginCallYearIndex || clock.day >= position.marginCallDeadlineDay`).
- **Why it matters:** `marginCallDeadlineDay` is a raw day-of-year and can exceed 365 (e.g. a call on day 364 sets 367). The overdue test treats **any** year-index change as overdue, so a call issued late in December is liquidated after 1-2 nights instead of the published 3 (`FUTURES_MARGIN_CURE_DAYS`). The readout and notice also display an impossible day (>365), contradicting stage 9's "absolute `marginCallYearIndex`" claim.
- **Exact fix:** Convert to an absolute ordinal `callOrdinal = clock.yearIndex * 365 + clock.day`, store the deadline as a rolled `(marginCallYearIndex, marginCallDeadlineDay)` pair (`deadlineOrdinal = callOrdinal + FUTURES_MARGIN_CURE_DAYS`, then `yearIndex = floor((deadlineOrdinal - 1) / 365)`, `day = ((deadlineOrdinal - 1) % 365) + 1`), and compare ordinals in the overdue test. Keep the notice message on the rolled date.
- **Positive regression:** Trigger a call on day 364 of year Y; assert the deadline is (Y+1, day 2), the readout shows it, and liquidation does not occur before that ordinal.
- **Negative regression:** A mid-year call is unchanged: deadline day+3 in the same year, liquidation only at/after it.

---

## NEW-02 - Futures position id reuses a sequence from the live position count

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/markets.ts:1135` (`FUT-<year>-<day>-<positions.length + 1>`); duplicate-prone consumers `tools/registry/markets.ts:1204-1206` (`findIndex` by id), `engine/market-system.ts:1143-1146`, `:1296-1299` (liquidation filters by id), `:1840-1848` (`settleExpiredFutures` filters by id set).
- **Why it matters:** The sequence is the current array length, not a monotonic counter. Open A and B on day 10 (001, 002), close A (array length 1), open C -> C gets 002 again, so B and C coexist with the same id. Then: `settleExpiredFutures` removes **every** position with an expired id, silently deleting the unexpired twin without settling its margin (the margin ledger balance is left with no backing position); `close_position` and `deposit_futures_margin` address the first match, so the agent can close or cure the wrong position; liquidation/notice ids collide.
- **Exact fix:** Use a persisted monotonic sequence (like `programsState.funds.emergency_micro_seq`) for position ids, or include a global counter, and add an invariant asserting position ids are unique.
- **Positive regression:** Open A, open B, close A, open C on the same day; assert all live ids are distinct and expiring one position leaves the other intact with its margin.
- **Negative regression:** Opening two positions without a close still yields 001 and 002, and close/deposit by id target exactly one position.

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| FUT-01 | Confirmed - Medium; readout/map/deadline-wall gaps unchanged (`quotes.ts:696`, `observe-alerts.ts:3322`, `:583-592`) |
| FUT-02 | Confirmed - Medium; liquidation still records no reputation/default consequence (`market-system.ts:1278-1314`) |
| FUT-03 | Confirmed - Low; `initialMarginCents` still recomputed at the current mark (`quotes.ts:683-685`) |
| FUT-04 | Confirmed - Low; price aliases still silently ignored (`markets.ts:1056-1186`) |
| NEW-01 | New - Medium; margin-call deadline does not roll the year |
| NEW-02 | New - Medium; position id sequence can duplicate after a close |

Counts: 4 confirmed, 0 corrected, 0 invalidated, 2 new.
