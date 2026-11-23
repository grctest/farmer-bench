# Stage 2 — Pledge

## Question

Can the agent file lender documents and turn an ordinary asset into pledged collateral with no lien release, through the public tool surface?

## Intended contract (docs)

`lat.md/finance.md#Lender covenants and collateral:25-29` names `recordCollateralPledge` and `recordLienRelease` as the pledge/lien writers, and `LENDER_COVENANTS` includes `no_collateral_sale_without_consent`. `lat.md/enterprise-economics.md#Upkeep, insurance, and lending:19-23` describes the lender terms. `LENDER_PACKAGE_DOCUMENTS` and `file_lender_package` are the documented way to arm covenant checking.

## What works

- `file_lender_package` (`src/farmbench/tools/registry/finance-credit.ts:345-390`) writes six `lender_doc:*` application keys from the closed `LENDER_PACKAGE_DOCUMENTS` set. The season probe filed all six successfully (`filedCount` reflected in state) and the resulting run posted a waiver fee — proving the marker activates the covenant path.
- `pledge_collateral` (`src/farmbench/tools/registry/finance-credit.ts:437-534`) writes a `collateral_pledge:<id>` application via `recordCollateralPledge`. The `--seed 1` probe returned `pledgeOk: true`, `pledgeWritten: true` for `L-001`, `corn`, `eggs`, and `utility_tractor_75`.
- Pledge writers are **not** hypothetical: a second writer exists in `src/farmbench/engine/finance.ts:454-471`, where a scheduled credit disbursement converts a `collateral_pledge_pending:*` marker into a real pledge. `recordPendingPledge` is called by the credit-request tool at `finance-credit.ts:273`.
- `release_lien` (`finance-credit.ts:541-589`) calls `recordLienRelease`; the probe returned `releaseOk: true`, `released: true` for the pledged lot. `recordLienRelease` correctly refuses to release an unpledged id (`lender.ts:442-456`).

## What is broken or missing for an AI agent

- Pledges and releases live only in `programsState.applications` string markers. No read tool exposes them (Stage 1), so after a successful `pledge_collateral` the agent gets `alreadyPledged`/`collateralValueCents` in the call result but cannot re-discover the encumbrance later from `get_lender_status` or the observation.
- The `no_collateral_sale_without_consent` covenant's input is `applications.includes('collateral_sold_without_consent')` (`lender.ts:599-601`). No tool or Night system writes that marker anywhere in `src/` (verified by repository-wide search). The pledge itself writes `collateral_pledge:*`, not the covenant marker, so pledging an asset never arms that covenant.
- The stale comment on `src/farmbench/engine/lender.ts:479-484` still claims "Nothing pledges collateral in the current catalogue, so the guard is a no-op until a pledge writer exists." Both pledge writers above are live, so the documented rationale is wrong.

## Fix

1. Expose pledge/lien markers through the new `get_lender_status` fields from Stage 1 rather than relying on the one-shot tool result.
2. Have `pledge_collateral` also record `collateral_sold_without_consent` intent semantics for the covenant, or remove that dead covenant (see F3 in `findings-and-fixes.md`).
3. Update the `lienSaleGuard` comment at `lender.ts:479-484` to describe the now-live pledge writers and the actual (partial) guard coverage.

## Evidence citations

`src/farmbench/tools/registry/finance-credit.ts#file_lender_package:345-390`, `#pledge_collateral:437-534`, `#release_lien:541-589`; `src/farmbench/engine/lender.ts#recordCollateralPledge:398-409`, `#recordLienRelease:442-456`, `#covenantInputsFromState:575-603`; `src/farmbench/engine/finance.ts:454-471`; `--seed 1` probe fields `pledgeOk`, `pledgeWritten`, `releaseOk`, `released`.
