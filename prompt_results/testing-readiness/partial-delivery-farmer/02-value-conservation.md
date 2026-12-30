# Value conservation

## Scope

For every accepted delivery, `valueRemoved + remaining` must equal the starting value exactly.

## Design intent

- [doc] `lat.md/finance.md#Ledger`: every money movement is a balanced posting against a fixed chart of accounts; an unbalanced posting is rejected outright.
- [doc] `lat.md/invariants.md#Livestock and community`: herd invariants are structural checks run on every validated tick and persisted read.
- [source-verified] `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` computes `proportional = Math.round(startingValue * headRemoved / herd.head)` and then enforces `valueRemovedCents + remainingValueCents === startingValue` before returning (`RangeError('herd value write-down invariant failed')` otherwise). It also clamps a full removal to the whole starting value.
- [source-verified] `src/farmbench/engine/livestock-value.ts#livestockSaleBookValueEntries` builds a balanced sale posting and throws if debits != credits or an account repeats.
- [source-verified] `src/farmbench/engine/ledger.ts#assertLedgerBalanced` (line 438) re-derives debits/credits from every posting and rejects a mismatch.

## Direct-helper observations

[runtime-probed] `removeHeadAndValue` with hand-constructed herds:

| Start head / value | Removed | Returned head / value | `valueRemoved + remaining` | Exact? |
|---|---|---|---|---|
| 3 / 100 | 1 | 2 / 67 | 33 + 67 = 100 | yes |
| 3 / 100 | 2 | 1 / 33 | 67 + 33 = 100 | yes |
| 7 / 1000 | 3 | 4 / 571 | 429 + 571 = 1000 | yes |
| 60 / 48000 | 59 | 1 / 800 | 47200 + 800 = 48000 | yes |
| 10 / 1000 | 10 | 0 / 0 | 1000 + 0 = 1000 | yes |

## Runtime delivery sequence (seed 1)

Herd `H-001` started at `60` head / `48000` cents. Every accepted step left `assertStateInvariants` and `assertLedgerBalanced` clean.

| Step | Tool | Head before → after | Value before → after | Removed (reported / ledger `livestock` credit) | Conserved? |
|---|---|---|---|---|---|
| 1 | `manage_livestock action=sell head=1` | 60 → 59 | 48000 → 47200 | 800 / 800 | yes |
| 2 | `cull_livestock headCount=3` | 59 → 56 | 47200 → 44800 | 2400 (cumulative ledger 3200) | yes |
| 3 | `send_to_processing headCount=1` | 56 → 55 | 44800 → 44000 | 800 (cumulative ledger 4000) | yes |
| 4 | `manage_livestock action=sell head=7` | 55 → 48 | 44000 → 38400 | 5600 (cumulative ledger 9600) | yes |

- [runtime-probed] At every step: `beforeValue === afterValue + valueRemoved` exactly, with integer cents.
- [runtime-probed] `assertLedgerBalanced(state.ledger)` returned clean after each step; no unbalanced posting or duplicated account appeared.
- [runtime-probed] Whole-herd removal (removing all remaining head) zeroes the herd value and cannot leave a phantom value or phantom cohort (covered by the helper table and the existing `tests/unit/v6-livestock-sales.test.ts` cohort test).

## Score effects

- Rejected fractional delivery: zero change to herd, cash, ledger or NAV. [runtime-probed]
- Accepted partial deliveries: the ledger's `livestock` credit exactly matches the reduction in `herd.valueCents`, so there is no value mint and no hidden write-off. [runtime-probed]

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **PASS** — value conservation holds exactly at the helper boundary and through the dispatcher for every accepted partial delivery.
