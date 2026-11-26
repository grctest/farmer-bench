# Stage 08 — Failure modes and recovery — power export meter

Gate classification: **Partial**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: no meter → `NO_POWER_EXPORT`/`NOTHING_TO_SETTLE` + enabling tool | `power-system.ts:444-453`, `diversification.ts:236-240` |
| source-verified: caller kWh/price ignored | `diversification.ts:179-184,222-227` |
| source-verified: duplicate settlement inert (meter zero) | `power-system.ts:486` |
| source-verified: grid outage neither blocks nor preserves meter | `power-system.ts:146-163,442-466` (F-02/F-03) |
| source-verified: lien-blocked payout is not checked | export path (F-04) |
| source-verified: year stamp never read | grep (F-14) |
| source-verified: codes registered | `tool-codes.ts` contains `NO_POWER_EXPORT`, `NOTHING_TO_SETTLE`, `SALE_REQUIRES_LIEN_RELEASE` |

## Full implementation trace

Public tool/actions: `sell_power_export`, `settle_power_export`, `settle_energy_contracts`, `report_grid_outage`, `get_power_status`.
Schema/registration: one entry per name; all codes returned by these handlers are registered; no unregistered-code hazard (contrast digester F-05).
Availability: no state predicate hides a guard path, so every failure returns a structured envelope.
Handler → engine mutation: on rejection the original state is returned; no ledger, no meter change, no cash. `sell_power_export` echoes the pre-failure quote for diagnosis.
Engine mutation: on success the meter is zeroed and totals recorded; on grid-down or lien-blocked cases the current engine would still post cash (F-03/F-04); on outage the meter is erased before settlement is attempted (F-02).
Scheduler/Night: storm outages can occur in the `events` tick slot; `advancePowerNight` itself preserves the meter, so the corruption is in `reportGridOutage`.
Observation/alert: rejection data names `settle_energy_contracts`; outage alerts name `get_power_status`/`refuel_generator`; no export-specific blocked or lien code is produced.
Ledger/NAV/settlement: rejected calls post nothing; successful calls post once per balance; no cash mint from caller arguments, but cash can be minted from grid-down/lien states.
Invariants: hub checks ledger/cash equality; meter unchecked (F-10).
Evidence class: source-verified; no runtime probe.

## Recovery assessment

No-meter, caller-forged value and duplicate paths are specific and non-destructive. Grid outage destroys the balance with no recovery path (F-02), grid-down settlement mints cash (F-03), and a lien-blocked payout is not refused (F-04). Not fully recoverable.
