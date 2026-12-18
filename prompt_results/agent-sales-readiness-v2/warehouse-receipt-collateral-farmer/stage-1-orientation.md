# Stage 1 — Orientation

**Question.** Before the agent borrows or sells, does status expose eligible collateral value, pledged ids, payoff prerequisites and the release tool?

**Verdict: PARTIAL.** Value, pledged ids and payoff/release *flags* are exposed, but the next tool is not named in the lender status, receipted lots are not listed, and the collateral headroom the draw accepts is missing from the credit status.

## What works

- `get_lender_status` (`src/farmbench/tools/registry/finance.ts#financeToolEntries`, entry `get_lender_status`) returns `borrowingBaseCents`, `lineLimit`, `persistedLineLimitCents`, `pledgedCollateralIds`, `payoffReadyIds`, `releasedLienIds` and a per-id `pledgedCollateral` row with `valueCents`, `lienRelease`, `lienPayoff` and `pledged`. Live caller: `financeToolEntries` → `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`).
- The observation carries a lender block with `pledgedCollateralIds`, `payoffReadyIds`, `releasedLienIds`, per-lot `warehouseReceipt`/`payoffReady`/`lienReleased`, `receiptedGrainCents`, `advanceCents`, `enforcementActive` and `payoffEnablingTool: pay_off_lien` (`src/farmbench/engine/observe.ts#lenderObservation`, called by `buildObservation`).
- A sale refusal names the remedy: `SALE_REQUIRES_LIEN_RELEASE` maps to `release_lien` in `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (line 4435), and `lienSaleStatusForLot` returns `enablingTool: pay_off_lien | release_lien` (`src/farmbench/engine/lender.ts#lienSaleDecision`), consumed by `market-channels` and `logistics`.

## What is broken or missing for an AI agent

1. **The release tool is not named by the lender status.** `get_lender_status` publishes `payoffReadyIds` and `releasedLienIds` but no `enablingTool`/`nextTool` per id, and the observation names only `pay_off_lien` (`lenderObservation`, `payoffEnablingTool`). An agent that has already posted the payoff is not told that `release_lien` is the next call. Evidence: `src/farmbench/tools/registry/finance.ts#financeToolEntries` (data shape at the `pledgedCollateral` return) and `src/farmbench/engine/observe.ts#lenderObservation`; no `release_lien` literal appears in either projection (`grep release_lien`).
2. **Receipted-but-unpledged lots are invisible.** `pledgedCollateralIds` only contains `collateral_pledge:` entries. A lot with a `warehouse_receipt:` marker but no pledge is not listed anywhere, so an agent cannot see which lots are one `pledge_collateral` call away from adding headroom. The observation exposes only the aggregate `receiptedGrainCents`. Evidence: `finance.ts#financeToolEntries` filters `COLLATERAL_PLEDGE_PREFIX`; `observe.ts#lenderObservation` does the same.
3. **The lender block is absent until a pledge, breach or default exists.** `lenderObservation` returns `undefined` when `collateralIds.length === 0 && breaches.length === 0 && defaultedLoanId == null`, so a fresh farm gets no collateral/payoff orientation in the observation at all; it must know to call `get_lender_status`. Evidence: `src/farmbench/engine/observe.ts#lenderObservation` early return.
4. **Credit status reports a smaller line than the draw accepts.** `get_credit_status` publishes `availableLineCents = operatingLineCents - debtCents`, but `borrow_operating_line` admits `operatingLineCents + collateralHeadroomCents` (and `persistedLineLimit + headroom`). Evidence: `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`availableLineCents`) versus `borrow_operating_line` in the same `financeToolEntries` (`effectiveLimitCents`).
5. **A released pledge stays in the released/receipt lists forever.** The pledge marker is never removed, so after a completed release the id still appears in `pledgedCollateralIds` and `releasedLienIds`. This is noisy but not dangerous; it does mean "pledged ids" cannot be read as "encumbered ids". Evidence: `src/farmbench/engine/lender.ts#recordLienRelease` keeps the pledge marker.
6. **No grain exists at opening, and the line rolls at day 275.** `src/farmbench/engine/scenario.ts` `INVENTORY` holds diesel, layer-ration, straw and spare parts only, so the grain-collateral leg needs a purchase or harvest first, while `src/farmbench/engine/lender.ts#OPERATING_LINE_DUE_DAY` is 275. The year-one window is therefore harvest-dependent (an inference from the opening state and calendar; no season was run).

## How to fix it

- In `src/farmbench/tools/registry/finance.ts` (`get_lender_status` data), add `nextTool` per collateral id: `release_lien` when `lienPayoff && !lienRelease`, `pay_off_lien` when `pledged && !lienPayoff`, `record_warehouse_receipt` for receipted-unpledged lots, and `sell_*` once released.
- In `src/farmbench/engine/observe.ts#lenderObservation`, return a minimal block (or at least `receiptedGrainCents`, `advanceCents`, `payoffEnablingTool`, `releaseEnablingTool`) whenever a warehouse receipt exists, not only when a pledge or breach exists; list receipted lot ids and mark pledged/unpledged.
- In `finance.ts` (`get_credit_status`), publish `availableLineCents` including `pledgedCollateralHeadroomCents(deriveCollateralFunds(state), applications)` so the readout matches the draw gate.
