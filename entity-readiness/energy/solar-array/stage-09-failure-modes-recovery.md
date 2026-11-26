# Stage 09 — Failure modes and recovery — solar array

Gate classification: **Partial**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: standing crop → `FIELD_HAS_CROP` + `terminate_crop` hint | `diversified-enterprises.ts#convertFieldToEnergy:561-567` |
| source-verified: 20-site cap → `RECORD_CAP_EXCEEDED` | `diversified-enterprises.ts:571-574`; code registered |
| source-verified: insufficient cash → `INSUFFICIENT_FUNDS` + borrow hint | `diversified-enterprises.ts:578-592` |
| source-verified: duplicate settlement → `ALREADY_SETTLED`, no posting | `diversified-enterprises.ts:738-746`; code registered |
| source-verified: caller kWh price not accepted through tool | `diversification.ts:125-164`, `:176-208` |
| source-verified: storm damage reduces structure condition (non-destructive) | `infrastructure-assets.ts#applyStructureWeatherDamage:699-712` |
| source-verified: outage wipes meter and export can settle anyway | `power-system.ts#reportGridOutage:146-163`, `#settlePowerExport:442-466` (F-02/F-03) |
| source-verified: native schema cannot supply `technology` | `input-schema-fallbacks.ts` (F-01) |

## Full implementation trace

Public tool/actions: `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`/`settle_power_export`, `report_grid_outage`, `get_power_status`.
Schema/registration: one entry per name; error codes `FIELD_HAS_CROP`, `ALREADY_CONVERTED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `ALREADY_SETTLED`, `NO_POWER_EXPORT`, `NOTHING_TO_SETTLE`, `VALIDATION_ERROR` are registered in `tool-codes.ts`.
Availability: all mutations M/A/E except `report_grid_outage`/`get_power_status` (`*`); no state predicate hides a guard path, so the agent receives specific codes rather than tool absence.
Handler → engine mutation: guard failures return the original state object (no ledger, no site, no meter change). Success paths are the mutations already traced in stages 02/05/06.
Engine mutation: storm damage is the only physical degradation path and changes `structure.condition`, which derates generation via `energyCapacityFactor`; it does not reject settlement.
Scheduler/Night: nightly outage via `events.ts` can erase meter state (F-02); `advancePowerNight` itself preserves it.
Observation/alert: rejection data includes `enablingTool` for crop termination, borrowing and first settlement; `get_power_status` plus `observe-alerts.ts#power` alerts disclose outages. No export-specific blocked code exists (F-03).
Ledger/NAV/settlement: rejected paths post nothing; `ALREADY_SETTLED` returns the unchanged state; successful export settlement posts once but is vulnerable to grid-down mint and lien bypass (F-03/F-04).
Invariants: hub runs after every tick; no invariant detects meter erasure because `assertLeverageState` ignores meter fields (F-10).
Evidence class: source-verified; no runtime probe.

## Recovery assessment

Conversion, cash, cap and duplicate guards are specific, non-destructive and recoverable via named enabling tools. Native conversion is blocked by F-01; an outage can silently destroy the export balance (F-02) and an unguarded export settlement can post cash while the grid is down (F-03). Not fully recoverable.
