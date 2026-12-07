# Stage 4 - Top-up

Verdict: **partially functional**.

A deposit posts one balanced cash-to-margin transfer and raises the recorded
margin; it clears the call only if the resulting equity reaches the floor. It
has no idempotency key, so a retried call deposits twice.

## Evidence matrix

| Item | Value |
| --- | --- |
| Public tool | `deposit_futures_margin` `src/farmbench/tools/registry/markets.ts:1270`, phase `*` |
| Handler | `markets.ts:1276-1299` |
| Engine authority | `depositFuturesMargin` `src/farmbench/engine/market-system.ts:1126` |
| Validation | unknown position -> `UNKNOWN_POSITION`; non-integer/<=0/over-cash -> `INVALID_DEPOSIT` (`:1147-1154`) |
| Posting | `margin` debit / `cash` credit (`:1155-1171`) |
| Cure test | `equityAfter >= floorAfter` (`:1175-1184`); deadline cleared only when cured (`:1185-1198`) |
| Persisted state | `position.marginCents`, optional `marginCallDeadlineDay`/`marginCallYearIndex` |
| Evidence class | source-verified |

## Trace

- Cash is read from state and debited in the ledger (`:1151`, `:1155-1170`);
  the tool cannot draw more than the farm owns.
- A token deposit that does not reach the floor still succeeds and leaves the
  call deadline in place (`:1172-1197`).
- No dedupe key exists: two dispatcher calls with the same arguments post two
  transfers and add margin twice (FMN-02). This is not a cash mint (cash
  decreases), but it is not idempotent.
