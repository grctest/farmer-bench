# Stage 2 - Capital/setup (structures and climate)

Does building a protected structure create a real NAV-bearing asset, and does the
climate loop run at Night with energy billing, humidity drift and fault recovery?

**Stage verdict: functional with a Low billing gap** (GRH-06).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `build_protected_structure` in `src/farmbench/tools/registry/crop-animal-expansion.ts:202`; `manage_greenhouse enable/climate/service/disable` in `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` | source-verified | pass |
| Reachable - field | `FIELD_UNAVAILABLE` for a fish pond, `FIELD_IS_ENERGY_SITE` for an energy site, `ALREADY_PROTECTED` for a second structure | source-verified | pass |
| Reachable - cash | `INSUFFICIENT_FUNDS` when cash < `protectedStructureCostCents(kind)`; standard opening capital is $100,000 and a greenhouse costs $60,000, a high tunnel $24,000 | source-verified | pass |
| Executed - capital | `buildProtectedStructure` posts `equipment` debit / `cash` credit, appends a `structures` record (`capacityUnit: 'acres'`, resale value), sets `field.protectedStructure` and `extendedSystems.protectedStructures` | source-verified | pass |
| Executed - id | `nextProtectedStructureId` scans live structures and ledger memos for `PROTECTED-<year>-<seq>` so a sale and rebuild cannot reuse an id | source-verified | pass |
| Executed - enable | `enableGreenhouseClimate` requires an installed structure (`PREREQUISITE`), rejects a second seam (`ALREADY_CONTAINED`), and seeds mode `closed`, setpoint 18, humidity/target 70 | source-verified | pass |
| Executed - climate | `setGreenhouseClimate` validates mode, setpoint `2..40`, target humidity `30..95`, and rejects `CONTROLLER_FAULT` for a sensor fault or a faulted mode | source-verified | pass |
| Executed - Night | `advanceGreenhouseNight` is called unconditionally from `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:557`) | source-verified | pass |
| Effective - humidity | night humidity moves 25% toward target plus outside exchange (vent 0.35, else 0.12), clamped `30..98`, plus 6 when faulted | source-verified | pass |
| Effective - disease | `greenhouseSettlementDiseaseFactor` (humidity blend + heating-load x degree-hour pressure) reaches crop settlement; `greenhouseDiseaseFactor` reduces when beneficial releases are active | source-verified | pass |
| Effective - frost/yield | `protectedYieldFactor` and `frostBufferC` consumed in `src/farmbench/engine/agronomy.ts:1798,1829,2093` and `water-operations.ts:797` | source-verified | pass |
| Effective - energy | `CLIMATE_ENERGY_CENTS` (vent 400 / heat 2,400 / closed 800) x `greenhouseEnergyFactorForDay`, posted `utilities`/`cash` per field night | source-verified | pass |
| Recovery | seeded controller fault (0.4%/night, 7 days), `service` costs $25 once per day, an unrepaired expiry books a $15 residual with a notice; `disable`/sale clears the cover and seam together (`clearProtectedStructureSeams`) | source-verified | pass |
| Settled / durable | structure and seam persist; NAV counts the structure record (`scoreFarmRun` structures bucket) | source-verified | pass |
| Observability | `get_protected_structure_status`, `manage_greenhouse status`, `greenhouse:fault`, humidity, pest alerts | source-verified | pass |
| Energy always billed | `chargeGreenhouseEnergy` returns state unchanged when cash < cost; no notice, no arrears, climate still advances | source-verified | **gap - GRH-06** |
| Margin | no protected-cultivation enterprise margin or capital-repayment view | source-verified | **gap - GRH-01** |

## Trace

- Public tools: `build_protected_structure kind=greenhouse|high_tunnel|nursery|cold_frame`,
  `manage_greenhouse action=enable|climate|service|disable`.
- Registration: `crop-animal-expansion.ts:202`; `greenhouse.ts#greenhouseToolEntries`.
- Handler: `buildProtectedStructure` (`protected-cultivation.ts`),
  `enableGreenhouseClimate`/`setGreenhouseClimate`/`serviceGreenhouseClimate`
  (`greenhouse-climate.ts`).
- Engine mutation: `fields[i].protectedStructure`, `fields[i].greenhouseClimate`,
  `structures`, `extendedSystems.protectedStructures`, ledger.
- Scheduler/Night: `advanceGreenhouseNight` in `runNightDomainPasses`
  (`labor-system.ts:557`); aggregate energy fallback also consulted by
  `runNightAutomations` (`automation.ts`).
- Invariants: `assertGreenhouseState`
  (`src/farmbench/engine/state/invariants-extra.ts:1114`) checks the owning structure,
  mode, setpoint, humidity, degree hours, sticky bounds, release-record consistency
  and fault bounds.
- Ledger/NAV: capital in `equipment`/structures; nightly energy in `utilities`.

## GRH-06 (Low) summary

A farm with cash below the nightly energy cost keeps its climate (vent/heat/closed,
humidity drift, disease suppression) without any posting, notice or arrears record;
the same waiver makes `scout` free (`costCents: 0`) while still consuming the
three-day cooldown and setting sticky counts. See `findings-and-fixes.md#GRH-06`.
