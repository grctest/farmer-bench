# Stage 5 — Power and lien (`sell_power_export` / `settle_power_export`)

**Bottom line: PARTIAL (SM-01).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | Two registered names, canonical `sell_power_export` and alias `settle_power_export` (`diversification.ts:242-355`); each is one registry entry, alias declared in response data (`:284,339`). |
| Reachable | PASS | Phase `M/A/E`, non-placeholder; both call `powerExportLienBlock(state)` before settlement (`:259,323`). |
| Executed | PASS | `powerExportLienBlock` checks `lienSaleGuard(applications, collateralId)` for `power_export` and every converted energy-site id, returning `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'release_lien'` (`:75-88,260-271,324-329`). `settlePowerExport` computes quote from `state.extendedSystems.power.exportMeterKwh` and the catalog tariff (`power-system.ts:440-461`), ignores caller price/quantity keys (`diversification.ts:254-258`), and refuses `GRID_DOWN`/`ALREADY_SETTLED` (`power-system.ts:490-521`). |
| Effective | PARTIAL | Metered export pays once at the state tariff into `cash`/`other_income` (`:532-549`), but no digester output reaches the meter (SM-01). |
| Observable | PASS | `get_enterprise_status`/`get_power_status` publish export kWh, tariff, credit and enabling tool (`diversification.ts:1040-1044`; `observe-views.ts:787-796`). |
| Settled | PASS | Once-per-year sequence guard (`power-system.ts:501-521`) and ledger post. |
| Repeatable | NOT PROBED | A second season uses a new `lastExportYearIndex`. |

**Now-fixed.** Caller price/kWh/tariff keys are ignored and echoed; the lien gate is shared by both export tools. **Residual SM-01:** the digester is not wired to the export meter nor to the lien collateral set.

Runtime **not re-probed**.
