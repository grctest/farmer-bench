# Stage 4 - Lien gate

With the export asset pledged, `lienSaleGuard` must block settlement on both the canonical `sell_power_export` and the `settle_power_export` alias, returning the release enabling tool.

## Trace

- **Exposed.** `pledge_collateral`, `pay_off_lien`, `release_lien` (plus aliases) in `finance-credit.ts`; both export names in `diversification.ts`.
- **Reachable.** `pledge_collateral` requires a collateral id that `resolveCollateralValueCents` resolves (machine, structure with positive resale value, or receipted inventory lot). A converted energy site is persisted as a structure with `id = site.id`, so it is pledgeable; the bare `power_export` id is not resolvable.
- **Executed.** `powerExportLienBlock` runs before `settlePowerExport` for both names (one shared `settlePowerExportTool`) and checks `lienSaleGuard(applications, 'power_export')` and every energy-site id. A block returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: release_lien` when a payoff artifact exists, else `pay_off_lien`.
- **Effective.** The guard reads only persisted `programsState.applications` markers (`collateral_pledge:`, `lien_payoff:`, `lien_release:`); no caller flag clears it. Both tool names hit the same block and the same settlement.
- **Observable.** Rejection data includes the reason and enabling tool; `lienSaleStatusForLot` reports the same pledge/payoff/release state for lot badges.
- **Settled.** No cash posts while blocked. After release the export settlement posts once.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Pledge | `pledge_collateral` | credit handler | applications marker | `programsState.applications` | [[src/farmbench/engine/lender.ts#recordCollateralPledge]] | source-verified |
| Guard | both export names | `powerExportLienBlock` | none | applications | [[src/farmbench/engine/lender.ts#lienSaleGuard]] | source-verified |
| Guard callers | `sell_power_export`, `settle_power_export` | `settlePowerExportTool` | none | - | [[src/farmbench/tools/registry/diversification.ts#powerExportLienBlock]] | source-verified |
| Payoff | `pay_off_lien` | credit handler | payoff marker + ledger | applications, operating_loan | [[src/farmbench/engine/lender.ts#recordLienPayoff]] | source-verified |
| Release | `release_lien` | credit handler | release marker | applications | [[src/farmbench/engine/lender.ts#recordLienRelease]] | source-verified |

## Findings in this stage

- **MEX-03 (Low):** the `power_export` collateral id checked by `powerExportLienBlock` has no asset record (no structure, machine or lot with that id), so `pledge_collateral` can never pledge it and that guard branch is dead. Only converted energy-site ids can be pledged.

## Result

**Fully functional through the energy-site pledge; one dead guard branch.** Both export names share one lien gate. Not runtime-probed.
