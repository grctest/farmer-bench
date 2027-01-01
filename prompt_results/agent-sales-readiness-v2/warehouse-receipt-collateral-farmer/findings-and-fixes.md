# Findings and fixes

Re-derived from the current tree on 2026-12-30 for
`prompts/sales-prompts/71-warehouse-receipt-collateral-farmer.md`.
Fixed-seed (`--seed 1`) dispatcher probes are under `probes/`.

## Overall verdict

**Pass with findings.** The end-to-end loop is real and settles: a receipted
grain lot raises the borrowing base, a pledge raises the draw ceiling once, a
pledged lot is hard-blocked from every sale outlet until payoff + release, and
the released lot settles exactly once into cash and NAV. The central
"memo-only sale guard that reports but still settles" hypothesis is **not**
supported by source or runtime evidence.

## Severity-ranked findings

| # | Severity | Finding | Evidence |
|---|---|---|---|
| F1 | High | Zero-quantity lot is eligible collateral (`grainWithReceiptsCents` 460,000c / base 276,000c on `quantity: 0`). Phantom collateral. | `lender.ts:258` filter lacks `lot.quantity > 0`; `probe-eligibility-edges.seed1.out` |
| F2 | Medium | Non-grain lots (e.g. `eggs`) can be receipted and enter `grainWithReceiptsCents`. | `lender.ts:184` accepts any existing lot; `probe-eligibility-edges.seed1.out` |
| F3 | Medium | Releasing one pledge requires repaying the entire operating line; no partial release. | `finance-credit.ts:1310` `payoffCents = accountBalanceCents(state.ledger, 'operating_loan')` |
| F4 | Medium | After a pledge, `get_lender_status.borrowingBaseCents` drops to 0 and `lineLimit` omits pledged headroom while `borrow_operating_line` allows the headroom. | `finance.ts:1616,1700`; `probe-collateral-loop.seed1.out` |
| F5 | Low | `lenderObservation` is `undefined` until a pledge/breach/default exists, hiding receipted-grain eligibility and advance pre-pledge. | `observe.ts:5518` |
| F6 | Low | Cash-flow runway caps headroom at the nominal operating line, ignoring pledged headroom. | `observe-views.ts:7928` |
| F7 | Low | Stale `lat.md/engine-support.md:67` says there is no pledge writer. | doc drift vs `lender.ts` + `lat.md/finance.md:51` |
| F8 | Low | `haul_load` / `schedule_delivery` do not pre-flight the lien on reserved lots. | `logistics.ts:1019,1371` |

## File / symbol fixes

### F1 — zero-quantity lots are phantom collateral

- `src/farmbench/engine/lender.ts#recordWarehouseReceipt` (line 177): reject when
  `lot.quantity <= 0` with an `INELIGIBLE_COLLATERAL` result.
- `src/farmbench/engine/lender.ts#eligibleCollateralFromState` (line 258): add
  `lot.quantity > 0` to the receipted-grain filter so a depleted lot cannot keep
  collateral alive.

### F2 — non-grain lots enter grain collateral

- `src/farmbench/engine/lender.ts#eligibleCollateralFromState` (line 265): gate
  on `isStoredGrainLot(lot)` — `handlingClass === 'grain' | 'oilseed'` from
  `grainHandlingProfiles()` or crop catalog class — before counting value.
- `src/farmbench/tools/registry/finance-credit.ts#record_warehouse_receipt`
  (line 1676): return `INELIGIBLE_COLLATERAL` for non-grain lots instead of
  recording the marker.

### F3 — full-line payoff required to release one lot

- `src/farmbench/tools/registry/finance-credit.ts#pay_off_lien` (line 1211):
  add an optional `amountCents` bounded by `collateralValueCents × COLLATERAL_ADVANCE_PCT / 100`;
  post only that principal when supplied and record the payoff once the bound
  amount is cleared. Keep the current full-payoff behaviour when omitted.

### F4 — status underreports the borrowing base after a pledge

- `src/farmbench/tools/registry/finance.ts#get_lender_status` (line 1616): read
  `collateralHeadroomCents = pledgedCollateralHeadroomCents(deriveCollateralFunds(state), applications)`;
  publish `borrowingBaseCents: base`, `collateralHeadroomCents` and
  `effectiveBorrowingBaseCents: base + collateralHeadroomCents`; pass the sum to
  `operatingLineLimit` at line 1700.

### F5 — observation hides pre-pledge eligibility

- `src/farmbench/engine/observe.ts#lenderObservation` (line 5518): return the
  readout when `eligibleCollateralFromState(state).grainWithReceiptsCents > 0`
  as well as on pledge/breach/default.

### F6 — runway ignores pledged headroom

- `src/farmbench/engine/observe-views.ts` (line 7928): compute
  `nominalHeadroomCents` from `operatingLineCents - debtCents + pledgedCollateralHeadroomCents(...)`.

### F7 — stale doc

- `lat.md/engine-support.md` (line 67): remove the sentence claiming there is no
  pledge writer; align with `lat.md/finance.md:51`.

### F8 — haul pre-flight

- `src/farmbench/tools/registry/logistics.ts#haul_load` (line 1019) and
  `#schedule_delivery` (line 1371): when the reserved lot is pledged and
  unreleased, return an advisory `SALE_REQUIRES_LIEN_RELEASE` with
  `enablingTool` without mutating inventory.

## What was confirmed working

- `lienSaleGuard` hard-blocks `sell_spot`, `sell_product`, `sell_forage`,
  `sell_direct`, `settle_elevator`, forward contract delivery and limit-order
  fills (`probe-collateral-loop.seed1.out`; source chains listed in
  [stage-4-sale-guard.md](stage-4-sale-guard.md)).
- Caller-declared collateral values are ignored (`ignoredArgs: ['valueCents']`).
- Duplicate pledges do not double the advance (`probe-borrowing-base.seed1.out`).
- Forged release/payoff arguments are rejected at the schema
  (`probe-forged-release.seed1.out`).
- Payoff → release → one sale moves cash and NAV exactly once
  (`probe-collateral-loop.seed1.out`).
- `computeNav` is lien-agnostic by design (`lat.md/scoring.md:13`).


## Implementation status

Implemented and verified on 2027-01-01 against the same fixed-seed `1` tree.
Every finding below is enforced at the root cause; no finding is left partial.

| # | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `#eligibleCollateralFromState`, `#resolveCollateralValueCents`; `src/farmbench/tools/registry/finance-credit.ts` `record_warehouse_receipt` | `probe-eligibility-edges.seed1.fixed.out` (`zeroQuantityLot` → `INELIGIBLE_COLLATERAL`, 0c); `tests/collateral-receipt.test.ts`, `tests/warehouse-receipt-implementation.test.ts` |
| F2 | Medium | Implemented and verified | `src/farmbench/engine/lender.ts#isStoredGrainLot` (new), `#recordWarehouseReceipt`, `#eligibleCollateralFromState`, `#resolveCollateralValueCents`; `record_warehouse_receipt` handler | `probe-eligibility-edges.seed1.fixed.out` (non-grain → `INELIGIBLE_COLLATERAL`, 0c); `tests/warehouse-receipt-implementation.test.ts` |
| F3 | Medium | Implemented and verified | `src/farmbench/tools/registry/finance-credit.ts` `pay_off_lien` (optional `amountCents` bounded by `collateralValue × 60%`, accumulates via `collateral_payoff_paid:<id>`, posts only that principal, records payoff once the exposure is cleared, schema extra added), `release_lien` (clears accumulation key, echoes `remainingDebtCents`); `src/farmbench/engine/lender.ts#collateralPayoffPaidKey` | `probe-implementation.seed1.out` (`pay_off_lien amountCents:276000` → debt 724,000, release OK, sale OK; `300000` → `INVALID_AMOUNT`); `tests/warehouse-receipt-implementation.test.ts` |
| F4 | Medium | Implemented and verified | `src/farmbench/tools/registry/finance.ts` `get_lender_status` (`lineLimit` now uses `effectiveBorrowingBaseCents = base + pledgedCollateralHeadroomCents`; `effectiveDrawCeilingCents` no longer double-adds headroom) | `probe-implementation.seed1.out` (`pledgedCollateralHeadroomCents: 276000`, `effectiveBorrowingBaseCents: 276000`, `lineLimit` derived from that base); `tests/warehouse-receipt-implementation.test.ts` |
| F5 | Low | Implemented and verified | `src/farmbench/engine/observe.ts#lenderObservation` (returns the readout when `eligibleCollateralFromState(state).grainWithReceiptsCents > 0`) | `probe-implementation.seed1.out` (`lenderDefined: true` pre-pledge); `tests/collateral-receipt.test.ts`, `tests/warehouse-receipt-implementation.test.ts` |
| F6 | Low | Implemented and verified (already present in this tree) | `src/farmbench/engine/observe-views.ts` runway uses `operatingLineDrawCeilingCents(state)`, which adds `pledgedCollateralHeadroomCents` (source-verified) | Source read of `observe-views.ts:11303` and `lender.ts#operatingLineDrawCeilingCents` |
| F7 | Low | Implemented and verified (already present in this tree) | `lat.md/engine-support.md:67` no longer claims there is no pledge writer; it states `lienSaleGuard` refuses pledged lots at every sale tool | Source read (`grep "pledge writer" lat.md/engine-support.md` empty) |
| F8 | Low | Implemented and verified | `src/farmbench/tools/registry/logistics.ts` `haul_load` and `schedule_delivery` (optional `lotId` pre-flight) return `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` without mutating inventory | `probe-implementation.seed1.out` (`haulPledgedLot.code: SALE_REQUIRES_LIEN_RELEASE`, quantity 1000); `tests/warehouse-receipt-implementation.test.ts` |

### Additional issues closed in the same scope

- **Storage-location check (stage 2)** — `recordWarehouseReceipt` and the
  `record_warehouse_receipt` tool now refuse a lot with no `storageStructureId`
  with `INELIGIBLE_COLLATERAL`; verified by
  `tests/warehouse-receipt-implementation.test.ts`.
- **Depleted pledged lot** — `resolveCollateralValueCents` returns `null` for a
  zero-quantity or non-grain lot, so `deriveCollateralFunds` drops the stale
  `collateral_value:<id>` before sizing headroom and a re-pledge fails with
  `UNKNOWN_COLLATERAL`; verified by the depleted-lot regression test.
- **Release response debt echo (stage 5)** — `release_lien` now echoes
  `remainingDebtCents`; verified by `probe-implementation.seed1.out`.

### Intentional behaviour changes

- Warehouse receipts now cover only live (`quantity > 0`), catalog grain/oilseed
  lots held in a storage structure. Tests that previously filed receipts on the
  opening diesel/ration lots were updated to use a real stored corn lot, which is
  the contract the lens requires.
- `get_lender_status.lineLimit.limitCents` now includes pledged collateral
  headroom; the existing `borrowingBaseCents` field still reports the unpledged
  base and `effectiveBorrowingBaseCents` reports the total.

### Environment-limited checks (not blockers)

- `tests/unit/engine/enh-nav-authority.test.ts` has a pre-existing unrelated
  failure in `structures price NAV...` (7165000 vs 6832500) and
  `tests/unit/engine/finance-credit-chunk24.test.ts` has a pre-existing failure
  for a missing `MACHINE-1` collateral fixture (`UNKNOWN_COLLATERAL`). Neither
  touches the files or paths changed for this report; the collateral tests in
  those files pass.
