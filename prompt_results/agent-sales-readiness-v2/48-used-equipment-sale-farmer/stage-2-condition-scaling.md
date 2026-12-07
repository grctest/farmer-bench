# Stage 2 — Condition scaling

Trace `resaleValueAtCondition` and `fullConditionValueCents`; does condition actually move the quote?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Full-condition basis | `machinery.ts#fullConditionValueCents` (483-485) → `assetFullConditionValueCents` (474-480) | source-verified | Works |
| Condition scaling | `machinery.ts#resaleValueAtCondition` (488-500) | source-verified | Works |
| Hours/age haircut | `realisticResaleValueCents` (565-580), `USED_MACHINE_SALE_HAIRCUT_PCT` (1765) | source-verified | Works |
| Sale quote | `machineSaleQuoteCents` (1773-1778) | source-verified | Works |
| Used at sale | `tools/registry/machinery.ts` (1495) | source-verified | Works |

## Trace

`fullConditionValueCents` returns the stamped basis (or derives it from resale/condition). `resaleValueAtCondition` scales it by a clamped condition percentage. `realisticResaleValueCents` then applies engine-hours/age depreciation and the 25% used-sale haircut, and `machineSaleQuoteCents` is exactly that function at the current condition. The sale handler calls it at machinery.ts:1495.

## Agent view

- **Works:** condition genuinely moves the settled quote; the helper is on the live settlement path.
- **Broken:** nothing.
- **Fix:** none.
