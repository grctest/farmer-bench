# Stage 2 — Pledge

The agent files a collateral record so the asset becomes encumbered with no lien release; this stage verifies that the record is real state and that its value is derived from an actual asset.

## Intent (docs)

`lat.md/finance.md#Lender covenants and collateral` names `recordCollateralPledge` as the pledge authority and says the borrowing base is bounded by eligible collateral.

## Source-verified chain

- Tool: `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral:663-748` (order 21.8, phase M/A/E). It resolves `collateralId` from `collateralId`/`collateral_id`, rejects empty ids with `VALIDATION_ERROR`, and calls `src/farmbench/engine/lender.ts#resolveCollateralValueCents:570-591`, which searches `state.machinery.machines`, `state.structures`, and `state.inventory` and returns `null` unless a real machine/structure/lot exists with a positive finite value — caller-supplied `collateralValueCents` is explicitly ignored (`:682-689`).
- Mutation: `finance-credit.ts:706-734` calls `recordCollateralPledge(applications, collateralId)` (`lender.ts:501-512`, idempotent) after `deriveCollateralFunds(state)` (`lender.ts:594-610`) and writes the `collateral_value:<id>` funds key plus a `COLLATERAL_PLEDGED` notice. The new state is returned; this is real state mutation, not a memo.
- Release requires two gates: `pay_off_lien` (`finance-credit.ts:831-918`) records `lender_payoff:<id>` (and posts a balanced `operating_loan` debit / `cash` credit at `:901-917`), then `release_lien` (`finance-credit.ts:753-825`) calls `recordLienRelease` (`lender.ts:613-630`) which refuses without both a pledge and a payoff.

## Verdict

**Functional.** Pledge and release are live, state-derived, and ordered (payoff before release). The gap is purely observability (F1) and the stale memo-only description (F2).
