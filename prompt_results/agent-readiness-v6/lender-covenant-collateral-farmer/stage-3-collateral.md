# Stage 3 — Collateral

## Stage verdict

Partially functional. Eligibility, borrowing base, pledge/release and lien-sale guards have live callers and state-derived values; no runtime replay of duplicate pledge/release was executed (source-verified; runtime not re-probed).

## Scope

Verify `pledge_collateral`, `release_lien`, `request_credit collateralId=...` and `borrow_operating_line`: asset-derived vs caller-stated value, pending pledges, headroom, duplicate pledges/releases, lien-sale guards on every outlet and release recovery.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `pledge_collateral`/`release_lien`/`request_credit` in `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`; `borrow_operating_line` in `financeToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `collateralId`, `collateralValueCents`, `assetId` keys; caller value ignored by engine. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `financeCreditToolEntries` invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `#borrowingBaseFromState`, `#recordCollateralPledge`, `#recordLienRelease`, `#lienSaleGuard`; consumers in markets/machinery/logistics/market-channels tool entries. | source-verified |
| Scheduler / Night caller | Lien state persisted across Night. | source-verified |
| Persisted state / invariants | Pledge/lien markers on `state.lender`; unique ids; `assertStateInvariants`. | source-verified |
| Observation | `get_lender_status` borrowing-base/headroom view; `LIEN_RELEASED` enabling tool at `observe-alerts.ts:1426`. | source-verified |
| Ledger / NAV / scoring | Draw/line cash via `postLedgerEntry`; scoring lien-agnostic (LC-16). | source-verified |

## Positive path

The agent pledges eligible owned-land equity at the single advance rate, gains headroom, borrows the operating line, and releases the lien after repayment; sale outlets honor the lien guard.

## Negative / guard path

A caller-stated collateral value is ignored; an ineligible asset or duplicate pledge/release returns a specific rejection; a liened asset cannot be sold on any outlet.

## Citations

`src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`; `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `#borrowingBaseFromState`, `#recordCollateralPledge`, `#recordLienRelease`, `#lienSaleGuard`.

## Stage findings

No new stage-specific defect confirmed (source-verified); scoring lien-agnosticism is LC-16 (stage 7).
