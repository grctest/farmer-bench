# Stage 2 — Pledge

Filing lender documents must make an asset pledged collateral with no release present.

## Intent (docs)

`lat.md/finance.md#Lender covenants and collateral`: `recordCollateralPledge`, `recordLienRelease`, `lienSaleGuard` govern pledged assets; markers live in `programsState.applications`.

## Source-verified

- `src/farmbench/tools/registry/finance-credit.ts:663` (`pledge_collateral`), `:753` (`release_lien`), `:831` (`pay_off_lien`) are registered in the normal tool registry and reachable by phase-gated dispatch. **[source-verified]**
- Writer chain: `pledge_collateral` → `src/farmbench/engine/lender.ts#COLLATERAL_PLEDGE_PREFIX:425` / `COLLATERAL_PLEDGE_PENDING_PREFIX:428`; Night pending-pledge settlement promotes pending markers; release requires `LIEN_PAYOFF_PREFIX:434` then `LIEN_RELEASE_PREFIX:431`. **[source-verified]**
- `src/farmbench/engine/transaction-friction.ts#describeLienLock:379` still claims "three writers that do not exist yet", but those writers are live. It has zero callers (grep finds only its own definition) and is not in `src/farmbench/public/*`. **[source-verified]**

## Verdict

**Functional.** Pledge/payoff/release are live state mutations, not notices. The only defect is stale dead-code prose in `describeLienLock` (F2, Low).
