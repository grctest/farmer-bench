# Stage 3 — Book value

`resaleValueCents`: is it a live state field the sale debits, or a display-only number?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Persisted field | `engine/state/land-state.ts` MachineState `resaleValueCents` (39) | source-verified | Live field |
| Book-value helper | `machinery.ts#machineBookValueCents` (1786-1801) | source-verified | Works |
| Used for gain/loss | `tools/registry/machinery.ts` (1498-1503) | source-verified | Works |
| Posted to ledger | 1514-1540 (`equipment` credit, gain/loss) | source-verified | Works |
| NAV bucket | `scoring.ts` (575) sums `machine.resaleValueCents` | source-verified | Works |

## Trace

`resaleValueCents` is persisted on each machine, is the NAV machinery mark, and the sale uses `machineBookValueCents` (purchase cost capped by the equipment ledger, else the full-condition basis) to size the equipment credit and the gain/loss.

## Agent view

- **Works:** the book number is not display-only; it is debited and reconciled against the equipment ledger.
- **Broken:** the prompt cites `machinery.ts#resaleValueCents` as a function; it is a state field, not a symbol in `machinery.ts` (F48-4).
- **Fix:** correct the reference to the field plus `machineBookValueCents`.
