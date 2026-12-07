# Findings and fixes: output-feeds-enterprise farmer

Ranked. Each cites a file/symbol and a live-caller chain or a source-verified
arithmetic path. No dispatcher probe was run, so no finding claims a runtime
result.

## 09-F3 (Medium, source-verified): digestate value is expensed twice

- File/symbol: `settleBiogasRevenue` and `applyDigestate` in
  `src/farmbench/engine/diversified-enterprises.ts`.
- Evidence: settlement posts `inventory` debit / `other_income` credit for the
  digestate value (1131-1147), then `fertilizer` debit / `cash` credit for the
  same value (1148-1164). Application later posts `fertilizer` debit /
  `inventory` credit again for the consumed value (1276-1295). Live callers:
  `settle_biogas_revenue` (tools/registry/diversification.ts:357-378) and
  `apply_digestate` (tools/registry/diversification.ts:391-419).
- Why: `fertilizer` is an expense account (engine/ledger.ts), so the same
  digestate book value hits expense at production and again at application,
  while the inventory asset is created and then removed. NAV and the income
  statement over-state the digestate leg.
- Exact fix: in `settleBiogasRevenue`, book the production cost as
  `inventory` debit / `cash` credit (or capitalise into the lot value) instead
  of a second `fertilizer` debit; keep the handling cost as the only
  production expense. Leave `applyDigestate`'s `fertilizer`/`inventory` entry as
  the single application expense.
- Positive regression: settle once, apply once; expect `fertilizer` to move by
  exactly the applied value plus handling, and `inventory` to return to its
  pre-settlement level.
- Negative regression: settling twice in one year must still return
  `ALREADY_SETTLED` (1107-1109) and applying twice on one field-day must return
  `ALREADY_APPLIED` (1237-1251).

## 09-F1 (Low, source-verified): expected revenue ignores sale blocks

- File/symbol: `get_value_added_status` in
  `src/farmbench/tools/registry/value-added-processing.ts:159-205`.
- Evidence: `expectedRevenueCents` is `priceCentsPerKg * quantity` unless the
  batch is spoiled (180-183). It does not call `finishedGoodSaleGate`
  (engine/value-added-processing.ts:434-468), which can block a lot for
  `WITHDRAWAL_ACTIVE` or `TRACEABILITY_INCOMPLETE`.
- Why: an agent may plan a sale on a lot the sale tool will refuse.
- Exact fix: in the `finishedLots` map, compute
  `finishedGoodSaleGate(state, lot, state.clock)` and report
  `expectedRevenueCents: 0` (plus the block code and enabling tool) when it is
  non-null.
- Positive regression: a lot from a herd under treatment shows a block and
  zero expected revenue.
- Negative regression: a clean lot keeps its positive expected revenue.

## 09-F2 (Low, source-verified): graded lots absent from value-added status

- File/symbol: `get_value_added_status` finished-lot filter at
  `src/farmbench/tools/registry/value-added-processing.ts:168-169`.
- Evidence: the filter is `lot.id.startsWith('VAL-LOT-')`, while
  `processHarvestLot` mints ids ending `-GRADED` or a longer
  `-GRADED-<line>-<year>-<day>-<n>` form (engine/postharvest.ts:564-595).
- Why: specialty post-harvest output is invisible in the status view even
  though disposal supports graded ids (tools/registry/value-added-processing.ts:220-222).
- Exact fix: include `isGradedLotId(lot.id)` in the filter and price graded
  lots through `gradedLotPriceCentsPerKg` (engine/value-added-processing.ts:327-333).
- Positive regression: after `process_harvest_lot`, the graded id appears with
  a price and expected revenue.
- Negative regression: raw source lots remain absent.
