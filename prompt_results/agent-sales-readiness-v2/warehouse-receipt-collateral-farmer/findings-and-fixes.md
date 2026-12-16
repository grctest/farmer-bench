# Findings and fixes - warehouse receipt collateral

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and caller chain. No runtime probe was executed; probe convention `--seed 1`.

## Medium

### F71-1 - Warehouse receipt does not require a stored lot
- `src/farmbench/engine/lender.ts#recordWarehouseReceipt` (`:166-186`) checks only that the id exists in `state.inventory`; `eligibleCollateralFromState` (`:226-299`) then counts any receipted lot that passes the outlet decision, with no storage-structure check.
- Caller chain: `financeCreditToolEntries` -> receipt action (`src/farmbench/tools/registry/finance-credit.ts:1384`) -> `recordWarehouseReceipt` -> `borrowingBaseFromState` (`lender.ts:302-304`).
- Fix: require a positive quantity and a `storageStructureId` (stored grain) before stamping the receipt, and re-check at each base read.

## Low

### F71-2 - Pledge status omits per-lot value and release state
- `src/farmbench/engine/observe.ts:3959-3975` publishes pledged ids and the aggregate eligible picture but not each id's resolved value or `payoffPosted`/`releaseRecorded`.
- Fix: join `resolveCollateralValueCents` and `hasLienPayoff`/`hasLienRelease` per id in the lender status.

## Passing checks (no finding)

- Receipt is bound to a real lot and is idempotent (`lender.ts:157-186`).
- Eligible collateral is state-derived and outlet-gated; no caller value (`:226-299`).
- Advance rate expands the borrowing base used by the line (`:302-344`).
- Lien guard blocks every outlet with a named enabling tool; caller release args are ineffective (`:621-812`; outlet callers listed in stage 4).
- Release requires a posted payoff (`:787-804`).
- NAV is lien-agnostic; pledging does not change inventory NAV (`scoring.ts#collectRawSums`; LC-16 in `lat.md/scoring.md`).
- Stale pledge funds are rebuilt from live state (`deriveCollateralFunds:766-784`).
