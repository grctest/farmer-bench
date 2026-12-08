# Findings and fixes: output-feeds-enterprise farmer

Ranked. Each cites a file/symbol and a live-caller chain or a source-verified
arithmetic path. No dispatcher probe was run, so no finding claims a runtime
result.

## 09-F3 (Medium -> Low, source-verified): digestate value is expensed twice

- Re-verified: `settleBiogasRevenue` `src/farmbench/engine/diversified-enterprises.ts:1131-1164`;
  `applyDigestate` `:1276-1295`; `fertilizer` is an expense account
  (`src/farmbench/engine/ledger.ts:90`), `other_income` income (`:87`) and
  `inventory` an asset (`:66`). The mechanism is reproduced.
- Correction (severity and impact): the production `fertilizer` debit is offset
  by the matching `other_income` credit, so net income over the digestate
  lifecycle is unchanged (`R - V - H` either way) and NAV is **not** overstated:
  the inventory account and the digestate lot both move by the same value and
  reverse together at application. The real defect is a gross-up of both
  income and expense by the digestate value, not a money mint. Re-graded
  Medium -> Low for that reason.
- Fix assessment: needs improvement. The original fix keeps the
  `inventory`/`other_income` production entry *and* books the cash cost as
  `inventory`/`cash`, which debits inventory twice (2V) against a V-valued lot;
  the working-capital covenant reads the ledger inventory balance
  (`src/farmbench/engine/lender.ts:935-939`), so it would be inflated.
- Improved fix: in `settleBiogasRevenue`, drop the `other_income` recognition
  and post a single `inventory` debit / `cash` credit for the digestate value
  (keep the handling cost as `fertilizer`/`cash`); leave `applyDigestate`'s
  `fertilizer`/`inventory` entry as the one application expense. Positive
  regression: inventory ledger change equals the digestate lot value change on
  settlement, and after full application both return to their pre-settlement
  levels with `fertilizer` up by exactly the applied value plus handling.
  Negative regression: a partial application leaves inventory ledger and lot
  value equal; settling twice in one year still returns `ALREADY_SETTLED`
  (1107-1109) and applying twice on one field-day `ALREADY_APPLIED`
  (1237-1251).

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
- Re-verified: `src/farmbench/tools/registry/value-added-processing.ts:180-183`
  against `src/farmbench/engine/value-added-processing.ts:434-468` and the sale
  refusal at `src/farmbench/tools/registry/markets.ts:203-214`
  (source-verified). Fix assessment: valid as written; optionally also surface
  the lineage `UNKNOWN_LOT` refusal (`markets.ts:180-202`) in the same field.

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
- Re-verified: filter at
  `src/farmbench/tools/registry/value-added-processing.ts:168-169`, graded ids
  minted at `src/farmbench/engine/postharvest.ts:564-595`, graded price at
  `src/farmbench/engine/value-added-processing.ts:327-333` (source-verified).
  Fix assessment: valid as written.

## New findings (enhancement pass)

## NEW-01 (Low, source-verified): post-harvest trim loss leaves inventory without a loss posting

- File/symbol: `processHarvestLot` in `src/farmbench/engine/postharvest.ts`.
- Evidence: the raw remainder keeps `valuePerKg * (lotKg - consumedKg)`
  (`postharvest.ts:554-556`) and the graded lot is booked at
  `valuePerKg * keptKg * (1 + valuePremiumPct/100)` (`:550-553`), but the
  ledger posting (`:610-633`) records only labour, utilities, cash and the
  premium (`inventory`/`other_income`). The value of the mass removed as trim
  (`consumedKg - keptKg`) disappears from the lot rows with no matching
  `losses`/`inventory` entry.
- Why: the inventory account keeps the trimmed value forever while the lots
  that backed it are gone. `covenantInputsFromState` reads the ledger
  inventory balance as a current asset
  (`src/farmbench/engine/lender.ts:935-939`), so working capital is overstated
  and the income statement omits a real processing loss. It is the same
  ledger/lot reconciliation the shelf-life write-down explicitly fixes
  (`src/farmbench/engine/value-added-processing.ts:943-945`).
- Exact fix: in the `postLedgerEntry` at `postharvest.ts:610-633`, add a
  `losses` debit / `inventory` credit for
  `Math.round(valuePerKg * (consumedKg - keptKg))` when it is positive.
- Positive regression: after one trim pass, the change in ledger inventory
  equals `premiumCents - trimLossValueCents`, matching the change in summed lot
  values.
- Negative regression: a profile with zero trim loss posts no loss leg, and a
  fully consumed lot leaves no raw remainder value to double-count.

## Enhancement pass summary

- 09-F3: Corrected - mechanism confirmed; severity Medium -> Low; the NAV
  claim is corrected (gross-up, not over-stated NAV) and the proposed fix is
  marked needs-improvement with an improved fix and regression scenarios.
- 09-F1: Confirmed at the cited symbols; fix valid as written.
- 09-F2: Confirmed at the cited symbols; fix valid as written.
- NEW-01: New Low finding (unposted post-harvest trim-loss value).
- Counts: 2 confirmed / 1 corrected / 0 invalidated / 1 new.
- Evidence classes: all four source-verified; no runtime claims (runtime not
  re-probed); no superseded or needs-runtime findings.
- Cross-report note: NEW-01 is in the shared `processHarvestLot` path also
  audited by `entity-readiness/processing/postharvest-lines`; that report does
  not record the value-loss gap, so the fix belongs here as well as there.
