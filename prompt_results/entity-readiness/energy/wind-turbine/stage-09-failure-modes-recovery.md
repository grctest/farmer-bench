# Stage 09 — Failure modes and recovery — wind turbine site

Gate classification: **Partial**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: standing crop/`energyUse`/cap/cash guards | `diversified-enterprises.ts#convertFieldToEnergy:558-592` |
| source-verified: duplicate settlement guard | `diversified-enterprises.ts#settleEnergyContracts:734-746` |
| source-verified: caller kWh/price not accepted at tool layer | `diversification.ts:125-164,176-208` |
| source-verified: storm damage derates but does not reject | `infrastructure-assets.ts#applyStructureWeatherDamage:699-712`, `energyCapacityFactor` |
| source-verified: outage wipes meter, grid-down export allowed | `power-system.ts#reportGridOutage:146-163`, `#settlePowerExport:442-466` (F-02/F-03) |
| source-verified: native schema cannot express `technology` | F-01 |

## Full implementation trace

Public tool/actions: `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`/`settle_power_export`, `report_grid_outage`, `get_power_status`.
Schema/registration: one entry per name; guard codes `FIELD_HAS_CROP`, `ALREADY_CONVERTED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `ALREADY_SETTLED`, `NO_POWER_EXPORT`, `NOTHING_TO_SETTLE`, `VALIDATION_ERROR` are registered in `tool-codes.ts`.
Availability: M/A/E mutations, `*` reads; no state predicate hides a rejection, so agents receive specific codes with `enablingTool` hints.
Handler → engine mutation: every guard failure returns the original state object with no posting; success paths mutate as traced in stages 02/05/06.
Engine mutation: storm damage lowers `structure.condition`, reducing wind kWh through `energyCapacityFactor` at settlement; non-destructive and recoverable by repair paths.
Scheduler/Night: nightly outage via `events.ts` can erase meter totals (F-02); `advancePowerNight` alone preserves them.
Observation/alert: enabling hints exist for crop termination, borrowing, first settlement and power status; no export-specific grid-down or lien code (F-03/F-04).
Ledger/NAV/settlement: rejected calls post nothing; `ALREADY_SETTLED` is inert; successful export settlement vulnerable to grid-down mint and lien bypass.
Invariants: hub runs each tick but ignores meter fields (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

Conversion, cash, cap and duplicate guards are specific and recoverable. Native conversion fails schema validation (F-01), and meter corruption/mint paths remain (F-02/F-03/F-04).
