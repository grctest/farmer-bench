# Stage 7 — NAV reflection

Does the removed machine and posted cash change the scored machinery bucket?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Machinery NAV | `scoring.ts` (575) sums `machine.resaleValueCents` | source-verified | Works |
| Structure NAV | `scoring.ts` (282-288) | source-verified | Works |
| Cash NAV | ledger cash balance | source-verified | Works |
| Sale removes machine | tools/registry/machinery.ts:1553-1555 | source-verified | Works |

## Trace

NAV marks machinery at `resaleValueCents`; a sale removes the machine from `state.machinery.machines` and posts net proceeds to cash. The machinery bucket therefore falls by the removed mark while cash rises by proceeds, and the terminal mark reflects the difference (gain/loss already booked).

## Agent view

- **Works:** the sale is NAV-visible in both bases.
- **Broken:** nothing.
- **Fix:** none.
