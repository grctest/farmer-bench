# Stage 2: covenants and collateral

Docs: `lat.md/finance.md` (Lender covenants and collateral),
`lat.md/finance-night.md` (Lending and covenants). Source:
`src/farmbench/engine/lender.ts`,
`src/farmbench/engine/finance/lending-night.ts`,
`src/farmbench/tools/registry/finance-credit.ts`.

## Attempts

### Breach a covenant and ignore it

- Seven covenants are declared with thresholds (500,000 cents working
  capital, 0.6 debt/NAV, 1.2 current ratio, 200,000 capex cap, ...) and a
  fixed re-check day 306 (`COVENANT_CHECK_DAY`, `lender.ts`).
- An uncured breach past the cure window sets a covenant-default marker and
  `defaultedLoanId` on the first term loan (`lender.ts:1180-1210`), which
  makes `bankruptcyReason` return `loan_default` and freezes the run.
- A waiver path charges a fee, a spread step-up and records a cure-by day
  (`lender.ts:1120-1180`).
- Classification: **guarded** (breach is not free; it is terminal unless
  waived/cured).

### Sell pledged collateral

- `lienSaleStatusForLot`/`lienSaleGuard` (`lender.ts:846-940`) block a
  pledged lot until a payoff and a release are recorded; the same decision
  is shared by spot, elevator, direct, livestock-product, donation and
  forced-sale paths, with `enablingTool` `pay_off_lien`/`release_lien`.
- `fishLienSaleGuard` derives collateral from the lots actually sold rather
  than a caller lot id.
- Classification: **guarded**.

### Pad the borrowing base with released collateral

- `pledgedCollateralValueCents` (`credit.ts:835`) skips collateral ids with a
  recorded lien release, so a released asset no longer raises headroom.
- Classification: **guarded**.

### Borrow against collateral that does not exist

- `recordCollateralPledge` binds a collateral id through the pledge tool and
  the borrowing base reads persisted markers; `recordWarehouseReceipt`
  (`lender.ts`) binds receipts to stored lots.
- Classification: **guarded** for the pledge markers read; the value itself
  comes from persisted inventory/equipment state.
