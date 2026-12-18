# Stage 8 — Failure modes and recovery

**Verdict: Fully functional.**

Every enumerated failure mode has a specific, registered, non-destructive code and an actionable recovery path; none mints cash.

## Evidence matrix

| Failure mode | Code / data | Exact source symbol | Evidence class |
|---|---|---|---|
| No meter | `NO_POWER_EXPORT` (alias remap `NOTHING_TO_SETTLE`), `enablingTool:'settle_energy_contracts'` | `power-system.ts#settlePowerExport` L693–702; `diversification.ts#settlePowerExportTool` L132–137 | source-verified |
| Caller-supplied kWh | ignored, echoed in `ignoredArgs`; meter from state | `diversification.ts` L105–107; `power-system.ts#powerExportQuoteCents` L607–610 | source-verified |
| Duplicate settlement | `ALREADY_SETTLED` with sequence diagnostics | `power-system.ts#settlePowerExport` L673–692 | source-verified |
| Caller-supplied price | ignored, echoed in `ignoredArgs`; tariff from `catalogPowerPrices` | `diversification.ts` L104–107; `power-system.ts#catalogPowerPrices` L69–87 | source-verified |
| Grid outage | `GRID_DOWN` → registry `PRECONDITION_FAILED`, `enablingTool:'get_power_status'`, meter intact | `power-system.ts` L659–669; `diversification.ts` L132–135 | source-verified |
| Lien-blocked payout | `SALE_REQUIRES_LIEN_RELEASE`, `enablingTool:'release_lien'` | `diversification.ts#powerExportLienBlock` L82–95, L117–123 | source-verified |
| Missing enabling tool | `settle_energy_contracts` named by no-meter refusal and opportunity surface | `profit-opportunities.ts` L1050–1057; `power-system.ts` L698 | source-verified |
| Duplicate site-year | `ALREADY_SETTLED` / `NOT_DUE` | `diversified-enterprises.ts#settleEnergyContracts` L911–932 | source-verified |
| Invalid outage input | `VALIDATION_ERROR` / `ALREADY_OUT` | `power-system.ts#reportGridOutage` L268–286 | source-verified |

## End-to-end trace

- **Public tool / action / schema.** `sell_power_export`, `settle_power_export`, `settle_energy_contracts`, `report_grid_outage`, `get_power_status`. Codes are drawn from the registered vocabulary (`tools/tool-codes.ts#SALE_REQUIRES_LIEN_RELEASE` L388; `core/errors.ts` L45, L91).
- **Registration / availability predicate.** As in stages 4–6; all refusals occur inside a phase-admitted, validated call or at the dispatcher boundary.
- **Handler.** Boundary validation first (`dispatcher.ts` L1346–1381: shape → `validateToolArgs` → `unsupportedArgs` policy), then lien (`powerExportLienBlock`), then engine `settlePowerExport` with ordered gates grid → duplicate → positive quote. Each failure returns the original `state` object.
- **Engine mutation.** Only the success branch of `settlePowerExport` mutates state; refusal branches return unchanged state, so no cash or meter drift on failure.
- **Scheduler / Night caller.** `runTick` asserts invariants after each tick; failed calls leave state untouched, so no invariant violation arises from rejection.
- **Persisted state / invariants.** Unchanged on refusal; once-keys and sequence stamps durably block replay (`hasLedgerOnceKey`).
- **Observation / alert.** Refusal `data` carries the specific reason and next tool; `get_power_status` supplies the outage/hazard view; opportunity surface supplies the state-aware next tool.
- **Ledger / NAV settlement.** No posting on any refusal; no receivable or cash minted.
- **Evidence class:** source-verified.

## Recovery paths

- **No meter →** call `settle_energy_contracts` at day 365 M/A/E; meter appears; retry sale.
- **Caller price/kWh →** remove them (or leave them echoed in `ignoredArgs`); settlement still uses state truth.
- **Duplicate →** wait for a fresh meter credit sequence (a new site-year settlement); replay is a no-op, not a double pay.
- **Outage →** read `get_power_status`, wait for `advancePowerNight` to restore the grid or call `refuel_generator` for farm load; retry sale on a live grid.
- **Lien →** call `release_lien` after payoff; retry sale.
- **Wrong phase →** retry in M/A/E; night/reflection refusals are non-destructive.

Back to the [pack index](README.md).
