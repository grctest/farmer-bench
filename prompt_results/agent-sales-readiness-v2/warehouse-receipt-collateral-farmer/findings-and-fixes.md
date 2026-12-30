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

