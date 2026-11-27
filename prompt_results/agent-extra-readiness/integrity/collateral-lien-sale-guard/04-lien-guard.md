# Stage 4 — Lien guard

## Question

Does `lienSaleGuard` gate the actual sales handler, or only produce an advisory notice?

## Intended contract (docs)

`lat.md/finance.md#Lender covenants and collateral:25-29` names `lienSaleGuard` as the pledged-asset gate. `src/farmbench/engine/lender.ts#lienSaleGuard:485-493` delegates to `pledgedSaleAllowed(pledged, lenderConsent)` (`:503-515`), which returns `{allowed:false, code:'SALE_REQUIRES_LIEN_RELEASE'}` when an asset is pledged and no release is recorded.

## What works

- The guard is a **hard early return**, not a notice: each wired caller returns the code before any ledger posting or inventory mutation, with `state` unchanged.
- Live callers are real and reachable: `src/farmbench/tools/registry/markets.ts#sell_spot:173`, `#sell_product:1106`, and `src/farmbench/tools/registry/market-channels.ts#sell_direct:220`. All three were exercised by `--seed 1` probes and all three returned `SALE_REQUIRES_LIEN_RELEASE` on a pledged id.
- `isCollateralPledged` and `hasLienRelease` (`lender.ts:390-395`, `:459-464`) read the same `programsState.applications` markers written by `pledge_collateral` and `release_lien`; the A/B probe showed the guard turning off after a release.

## What is broken or missing for an AI agent

- **Coverage is 3 of ~10 sale paths.** The guard's own doc comment (`:480-482`) promises grain/equipment/livestock coverage, but only three tools call it. Equipment (`sell_machine`), land (`sell_land`), elevator grain (`settle_elevator`), forage, bulk lots, fish, perennial fruit and machine auctions are unwired (Stage 3).
- The id convention is implicit and caller-supplied: `sell_spot` checks `lotId` when present, otherwise the `crop` string (`:172-176`); `sell_product` checks `product` (`:1106-1109`); `sell_direct` checks `crop` (`:220-223`). An agent that pledges `"utility_tractor_75"` is safe from `sell_spot` but not from `sell_machine`; there is no canonical asset-id resolution shared by pledge and sale.
- `src/farmbench/engine/transaction-friction.ts:362-390` publishes `LIEN_LOCK_MODE = 'memo_only'` and `describeLienLock()` with `enforced: false`, and rationale claiming no pledge writer exists. This contradicts the live guard and the two live pledge writers. `describeLienLock` has no live caller and is not re-exported on the public barrel, so the contradiction is latent rather than agent-visible — but it will mislead the next maintainer.

## Fix

1. Keep the three wired call sites, but consolidate the id resolution into one helper so every sale tool checks the same canonical id the pledge writer stored.
2. Wire the seven uncovered sale paths listed in Stage 3 and add a registry-level test that asserts every tool whose name starts with `sell_` or equals `settle_elevator` either calls the guard or is explicitly allowlisted with a reason.
3. Delete or correct `LIEN_LOCK_MODE` / `describeLienLock`, and fix the `lienSaleGuard` doc comment to state actual coverage.

## Evidence citations

`src/farmbench/engine/lender.ts#lienSaleGuard:485-493`, `#pledgedSaleAllowed:503-515`, `#isCollateralPledged:390-395`, `#hasLienRelease:459-464`; `src/farmbench/tools/registry/markets.ts:173,1106`; `src/farmbench/tools/registry/market-channels.ts:220`; `src/farmbench/engine/transaction-friction.ts#LIEN_LOCK_MODE:362-390`; `--seed 1` probe fields `blockedLot`, `blockedCrop`, `sellProduct`, `sellDirect`, `machineSale`, `elevator`.
