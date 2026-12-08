# Stage 1 — Orientation

Does `buildObservation` surface machine condition, book value and resale estimate before a sale?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Machine sale slice | `observe-views.ts` `assetSales.machines` (1366-1376) | source-verified | Partial |
| Resale quote | 1371 `realisticResaleValueCents(machine, condition, clock)` | source-verified | Works |
| Book value | 1372 `machineBookValueCents(machine)` | source-verified | Works |
| Enabling tool | 1373 `'sell_machine'` | source-verified | Correct |
| Condition / in-use / lien / delivered | not included in the slice | source-verified | Missing (delivered status added by enhancement NEW-01) |

## Trace

Each machine is listed with `quoteCents` and `bookCents` and the correct enabling tool. The slice does not include `condition`, whether the machine is bound to a work order, `leased`, or lien state.

## Agent view

- **Works:** the agent sees what a sale would quote and the carrying value, and the tool name is real.
- **Broken:** it cannot see the condition driving the quote, nor that a sale would be refused for work-order binding or lien until it tries.
- **Fix:** add `condition`, `inUse` (from `boundMachineIds`), `leased` and `lien` to the slice.
