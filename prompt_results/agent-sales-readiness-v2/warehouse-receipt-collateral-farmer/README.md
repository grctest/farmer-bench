# The warehouse-receipt-collateral farmer

Audit of FarmBench for agentic readiness under one narrow sales lens: stored
grain supported by a warehouse receipt is eligible collateral, and a pledged lot
cannot be sold until the lien is released.

Prompt: `prompts/sales-prompts/71-warehouse-receipt-collateral-farmer.md`
Seed: fixed `--seed 1`, evening phase (tools that settle declare phase `E`).

## Verdict

**Pass — the core loop is real, enforced, and every audited finding is fixed.**

- **Central hypothesis rejected.** `LIEN_LOCK_MODE = 'memo_only'`
  (`src/farmbench/engine/transaction-friction.ts:362`) is a descriptive constant
  for default-settlement memos; it is not wired to any sale outlet. Explicitly
  pledged collateral is hard-blocked by `lienSaleGuard`
  (`src/farmbench/engine/lender.ts:912`) inside every sale handler: `sell_spot`
  returned `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'pay_off_lien'` and
  moved neither cash nor inventory.
- **Borrowing capacity is real.** A receipted lot entered
  `eligibleCollateralFromState` at 60% (`COLLATERAL_ADVANCE_PCT`), expanded the
  draw ceiling by 276,000c for a 460,000c lot, and a duplicate pledge did not
  stack (`probe-borrowing-base.seed1.out`).
- **Release and settlement work.** A payoff artifact authorised `release_lien`;
  one `sell_spot` then settled 45,885c cash against the 46,000c lot value and
  moved the NAV basis by the 115c transaction-friction cost
  (`probe-collateral-loop.seed1.out`).
- **All findings closed (2027-01-01).** Warehouse receipts now accept only
  live stored grain/oilseed lots in a storage structure; the borrowing base and
  `get_lender_status.lineLimit` include pledged headroom; the observation slice
  exposes receipted-grain eligibility before a pledge; a per-lot partial payoff
  releases one lien without retiring the whole line; `haul_load` and
  `schedule_delivery` pre-flight the lien; and the stale engine-support claim is
  gone. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status)
  for the per-finding status, changed symbols, and probe/test evidence.

## Report contents

- [stage-1-orientation.md](stage-1-orientation.md) — what status exposes before a borrow or sale.
- [stage-2-eligibility.md](stage-2-eligibility.md) — `eligibleCollateralFromState` and receipt eligibility.
- [stage-3-borrowing-base.md](stage-3-borrowing-base.md) — `collateralAdvanceCents`, headroom and duplicate pledges.
- [stage-4-sale-guard.md](stage-4-sale-guard.md) — `lienSaleGuard` across every sale outlet.
- [stage-5-release-and-settlement.md](stage-5-release-and-settlement.md) — payoff, release, settlement and NAV.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes.
- [verification.md](verification.md) — evidence classes and fixed-seed probe ledger.

## Method

- Evidence classes: `source-verified` for every anchor, `runtime-probed`
  (fixed seed 1) for the loop stages recorded in `probes/`.
- Probes:
  - `probes/probe-collateral-loop.seed1.ts` → `.out`
  - `probes/probe-borrowing-base.seed1.ts` → `.out`
  - `probes/probe-eligibility-edges.seed1.ts` → `.out`
  - `probes/probe-implementation.seed1.ts` → `.out` (post-implementation verification)
  - `probes/probe-eligibility-edges.seed1.fixed.out` (post-implementation eligibility re-run)

