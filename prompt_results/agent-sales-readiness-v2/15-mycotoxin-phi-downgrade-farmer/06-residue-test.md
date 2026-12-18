# Stage 6 — Residue test

**Question:** invoke the residue screen through its public surfaces
(`run_residue_test`, and `residueTestAcrossLots` inside the livestock sale path);
does a failure reject or reprice the lot?

## What the docs say

- `lat.md/compliance-trade.md` (Food safety): `residueTestOutcome` decides pass
  or fine; `RESIDUE_TEST_FEE_CENTS` is 1,500 and `RESIDUE_TEST_FINE_CENTS` 30,000;
  `RESIDUE_TESTED_PRODUCTS` is a static authority.
- `lat.md/scoring.md` (Settlement trust boundaries): the draw is keyed on the
  stable `productId:lotId` coordinate of the `events` stream and a persisted
  result is replayed rather than re-rolled.

## Live-caller chains (verified)

- Tool: `src/farmbench/tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries`
  registers `run_residue_test` (order 63.71, `observe`, M/A/E),
  `cancel_residue_test` (63.72) and `clear_honey_residue` (63.73).
  `#residueLabGate` refuses a live withdrawal/quarantine before the draw; the
  draw is `food-safety.ts#residueTestOutcome` with
  `withdrawalActive: false` (safe only because the gate already refused).
- Sale paths: `engine/livestock-sale-gate.ts#livestockResidueTest` and
  `tools/livestock/registry-livestock-sales.ts` (rejection + fine),
  `tools/registry/markets.ts` (`sell_product` persists the outcome first,
  ~1048-1082), `tools/registry/quotes.ts` (`get_residue_status` readout).
- Persistence: `food-safety.ts#withPersistedResidueResults` writes
  `lot.residueTestResult`; every later draw replays it (`residueTestOutcome`
  returns `persisted` first).

## Verdict

**Works as a gate, but the failure state is a dead end.**

What works:

- A failed screen **rejects** the livestock product sale with `RESIDUE_REJECTED`,
  posts a 30,000-cent fine once (`residueFineOnceKey`), records a violation and
  docks `livestock_buyer` standing by 10
  (`registry-livestock-sales.ts` ~796-909).
- NAV also moves: `engine/scoring.ts` prices +100 cents per persisted pass and
  −500 per persisted fail, capped at ±10,000 (`RESIDUE_NAV_*`).
- The draw cannot be re-rolled on another day: `residueTestOutcome` keys
  `rngPhaseCoordinate(0,'stable',kind, productId:lotId)`, with no clock in the
  coordinate.

What is broken:

- **M-03 (High): a failure is permanent and has no named remedy.**
  `residueTestResult` has exactly one writer (`withPersistedResidueResults`) and
  no clearing writer anywhere in `src/` (grep-verified). `cancel_residue_test`
  returns `ALREADY_TESTED` for a completed screen, `get_food_safety_status`
  does not publish the result, and `RESIDUE_REJECTED` carries no `enablingTool`.
  An agent that uses the advertised lab service on an untraceable lot can
  permanently block that lot with no in-game cure.
- **M-08 (Medium): readouts disagree with the gate.**
  `get_food_safety_status` omits the persisted `residueTestResult`, and
  `quotes.ts#getResidueStatus` calls `residueTestAcrossLots` with an aggregate
  `withdrawalActive` but no per-lot `withdrawalActiveForLot`, while the sale
  gate uses the per-lot probe (`food-safety.ts#lotWithdrawalProbe`). The
  preview can therefore say "withdrawal" for a clean lot, or miss a held one.
- If cash is below the fine, the sale path records the violation but skips the
  fine and the `residueFinePosted` marker; the lot is still permanently blocked.

## Fix

- Add a recovery path: after the underlying cause is gone (withdrawal lapsed,
  traceability repaired), allow one paid re-sample that replaces the persisted
  result, or name disposal as the only exit in `RESIDUE_REJECTED`.
- Publish `residueTestResult` (and the remedy) in `get_food_safety_status` and
  on `SaleableLotObservation`/`ProductLotObservation`.
- Make `get_residue_status` use `withdrawalActiveForLot` like the sale gate.
- Add `enablingTool` to the `RESIDUE_REJECTED` payload.

## Evidence

Source-verified: `engine/food-safety.ts#residueTestOutcome`,
`#residueTestAcrossLots`, `#withPersistedResidueResults`,
`#lotWithdrawalProbe`, `#RESIDUE_TEST_FEE_CENTS`, `#RESIDUE_TEST_FINE_CENTS`;
`tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries`,
`#residueLabGate`; `engine/livestock-sale-gate.ts#livestockResidueTest`;
`tools/livestock/registry-livestock-sales.ts`; `tools/registry/markets.ts`;
`tools/registry/quotes.ts#getResidueStatus`; `engine/scoring.ts`
(`RESIDUE_NAV_PASS_CREDIT_CENTS`, `RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS`,
`RESIDUE_NAV_BUCKET_CAP_CENTS`).
