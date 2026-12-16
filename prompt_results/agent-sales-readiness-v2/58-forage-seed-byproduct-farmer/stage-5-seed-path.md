# Stage 5 - Seed path

- Status: **dead/missing** - seed is a cost-only input; there is no seed sale.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/input-market.ts#isSeedProductId` (517), `#seedOrderDepositCents`, `#mintOrderedSeedLot` (539), `src/farmbench/tools/registry/inputs.ts#relicense_seed` (516-604), `src/farmbench/engine/input-market.ts#relicenseSeedLot` (529).

## What works

Seed enters as a purchased input: seed SKUs mint named seed lots with deposit/restocking economics (`isSeedProductId`, `mintOrderedSeedLot`), and saved trait seed stays unlicensed until a recorded receipt exists.

## What is broken

There is no tool that sells, returns or credits seed. `relicense_seed` sounds like a seed outlet but only clears a licence breach so the lot can be planted: it requires `seed_receipt:<lot>`, charges the stewardship fine (`losses`/`cash` debit) and stamps `traitLicensed: true`. Both directions are cash-out, never cash-in. A farm holding excess seed can only plant it or hold it.

## Fix

If seed resale is intended, add a seed lot outlet to `sell_forage`/`sell_product` with a catalog seed price and the same consumption gates; otherwise document the absence in the input tool description (the current silence is the defect).
