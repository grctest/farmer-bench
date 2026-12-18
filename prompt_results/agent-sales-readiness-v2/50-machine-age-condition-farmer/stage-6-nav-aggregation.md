# Stage 6 - NAV aggregation

**Question:** trace `collectRawSums`; does the repaired machine value enter the machinery bucket?

**Status: works.** The machinery bucket is condition-scaled resale, and a repair enters it in the same write.

## What the docs promise

`lat.md/scoring.md#NAV and outcomes` makes NAV the single source of farm value with both holding and forced bases. `lat.md/scoring.md#Single-authority valuation adjustments` says machinery NAV reads the recorded `resaleValueCents` through `withRecomputedResale`. `lat.md/state-model.md#NAV views` says `navFor` tags the basis and `get_nav_breakdown` publishes per-lot lines.

## What the code does (live chain)

- `src/farmbench/engine/scoring.ts#collectRawSums` (`scoring.ts:766-878`): `const machinery = state.machinery.machines.reduce((total, machine) => total + machine.resaleValueCents, 0)` (`780-783`). It does **not** read `purchaseCostCents` anywhere.
- `assembleNav` (`scoring.ts:886-1014`) applies `FORCED_LIQUIDATION_HAIRCUTS.machinery = 0.75` on the forced basis and 1 on the holding basis (`1054-1080`, `1086-1108`), then folds `machinery` into `total` (`949-971`).
- `navCore` (`scoring.ts:1021-1028`) is shared by `computeNav`, `forcedLiquidationBreakdown` and `computeDetailedNav`; `scoreFarmRun` returns both bases (`scoring.ts` opening/terminal).
- The repair handler commits a replacement `machinery.machines` array (`machinery-repair.ts:389-390,457-462`), so the next `collectRawSums` sees the new resale.
- Agent read: `get_nav_breakdown` (`observability.ts:1450-1520`) publishes `machinery` in both basis sections and `reconcileNavBreakdown`.

## What works

- The suspected dead seam is refuted: machinery NAV is not purchase cost. A repaired machine's resale is in the bucket immediately (probe P2: 5,130,000 -> 5,233,846 after one repair).
- Both bases are always returned, and the bucket is reconciled through the same fold, so a leaderboard cannot silently switch basis.
- Leased machines carry `resaleValueCents: 0` (`machinery.ts:1868`), so leased assets do not inflate the bucket.

## What is broken or missing for an AI agent

1. **The forced basis haircuts an already-haircut quote.** `resaleValueCents` is produced by `realisticResaleValueCents`, which already applies `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (`machinery.ts:1897`, `transaction-friction.ts:136`). `FORCED_LIQUIDATION_HAIRCUTS.machinery = 0.75` applies a second 25% to it. The actual direct-sale outlet realises the first haircut only (minus 3% commission and 15,000c transport), and the auction outlet realises even more. `lat.md/glossary.md` warns not to read a haircut twice.
2. **The bucket is a stored mark, not an as-of mark.** `collectRawSums` sums the resale written at the last condition change, computed with the hours-proxy age; the sale quote uses calendar age. Between writes the bucket does not move with hours.
3. **Basis label says `basis`, the value is `resale`.** `NAV_BUCKET_BASES.machinery` is `'basis'` (`scoring.ts:125`), whose documented meaning includes "an outlet quote may further discount"; but the stored number already is the outlet quote. This is why the forced haircut reads as a double discount.
4. **Undelivered ordered machines count at cost.** `buy_machine` appends the machine at order time (`machinery.ts:1165+`), and `collectRawSums` sums it before delivery; that is not a mint (cash was paid) but NAV shows an asset the farm cannot use or sell cleanly yet.

## Fixes

- Price the machinery bucket from the full-condition basis and apply the outlet haircut exactly once in `assembleNav`, or keep the current quote and set the forced machinery haircut to 1 (with a comment recording that the outlet quote is already distressed).
- Recompute the machinery bucket as-of the clock in `collectRawSums` (or write resale on every clock-driven event) so holding NAV and the sale quote agree.
- Correct `NAV_BUCKET_BASES.machinery` to `'resale'` if the stored value stays a quote.
- Exclude undelivered machines from NAV or mark them `in_transit` with a delivery date.

## Evidence

| Claim | Evidence |
|---|---|
| Bucket = resale, not purchase cost | source-verified: `scoring.ts:780-783` |
| Repair enters bucket | runtime-probed P2: 5,130,000 -> 5,233,846 |
| Second haircut | source-verified: `scoring.ts:1056`; `machinery.ts:1897`; `transaction-friction.ts:136` |
| Basis label | source-verified: `scoring.ts:125` |
