# Stage 5 - Period close

Trace `closePeriod`; does it seal the period against later mutations?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `close_period` tool |
| Reachable | Yes | source-verified | finance registry |
| Executed | Not re-probed | - | runtime not re-probed |
| Effective | **No** | source-verified | tool clears `closed` immediately |
| Settled/durable | **No** | source-verified | flag not persisted true |

## Stage trace

- Tool/schema: `close_period` (`finance-tax.ts:398-455`).
- Registration/availability: finance domain, phase `M/A/E`.
- Handler: guards on `state.ledger.closed === true || applications.includes(marker)` (`412`), calls `closePeriod(...)` (`419`).
- Engine mutation: `closePeriod` posts income/expense into retained earnings and returns `{ ...ledger, closed: true, closedAtTick }` (`ledger.ts:544-548`).
- **Then** the tool builds `const postableLedger = { ...ledger, closed: false };` and stores that (`finance-tax.ts:424-428`).
- Scheduler/Night caller: not applicable.
- Persisted state/invariants: stored ledger has `closed: false`; only `programsState.applications` holds `period_closed:${yearIndex}`.
- Observation/alert: transient notice `PERIOD_CLOSED`.
- Source symbol: `src/farmbench/tools/registry/finance-tax.ts#close_period`; `src/farmbench/engine/ledger.ts#closePeriod`.
- Evidence class: source-verified.

## Assessment

The pure helper seals correctly, but the live tool deliberately unseals before storing. The `closed` guard in `postLedgerEntry` therefore never fires after a close. See FB12-H1.
