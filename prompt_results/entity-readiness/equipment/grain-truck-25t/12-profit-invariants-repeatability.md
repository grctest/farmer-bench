# 12. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year (purchase/lease, distance fuel, maintenance, repair,
lay-up, sale/auction, freight, receivables and NAV). Repeat a second season to prove hours,
kilometres, condition and the 500 km service clock persist; prove guard paths fail safely;
verify `assertStateInvariants` and `scoreFarmRun` include the asset and haul costs; report
technical support and economic viability separately.

## Evidence matrix

| Stage gate | Public tool / symbol | Exact source | Consumer | Persisted truth | Evidence |
|---|---|---|---|---|---|
| Horizon / clock | `runTick` (`src/farmbench/engine/tick.ts`) | 4 phases/day × 365 days | runner | `clock` | source-verified |
| Invariants | `state/invariants.ts#assertStateInvariants` | id/ref/bounds checks incl. machinery ids | `runner/dispatcher.ts` (post-invoke) | — | source-verified |
| Scoring | `scoring.ts#scoreFarmRun` | opening vs terminal `computeNav` | runner | `nav.machinery` = SUM(resaleValueCents); liquidation 0.75 | source-verified |
| Ledger | `ledger.ts#postLedgerEntry` | balanced debit/credit | all tools + Night | `state.ledger` | source-verified |
| Ownership persistence | `buyMachine` / `sellMachine` / `leaseMachineCostCents` | asset list + `finance` | tools | `machinery.machines` | source-verified |
| Service persistence | `engineHours`, `lastServiceEngineHours`, `odometerKm` | persisted on MachineState | `machineHoursUntilService`, `machineServiceOverdue` | survives tick/year | source-verified |
| Repeatable guard paths | `haulLoadGate`, `machineCapabilityVerdict`, `applyHaulWorkOrder` | deterministic, state-derived | tools + Night | — | source-verified |

## Trace

- A 365-day run drives the four-phase clock through `runTick`; machinery work orders accrue
  `engineHours`/`odometerKm` and condition via `applyMachineWear`, resale via
  `withRecomputedResale`, and `scoreFarmRun` nets the opening and terminal NAV so the truck's
  `resaleValueCents` enters both sides.
- Hours (`engineHours`), km (`odometerKm`), condition and `lastServiceEngineHours` are
  persisted MachineState fields, so they survive the next tick, phase and year boundary.
- Guard paths are pure/state-derived and return typed refusals rather than throwing;
  `assertStateInvariants` validates machinery ids and references on post-invoke state.
- Freight is posted to `marketing` at `haul_load`; the handling fee to `storage` at
  completion; queue idle only at settlement (F-GT-05); fuel is booked as `fuel`/`inventory`
  at the delivered rate.

## Technical support vs economic viability

- **Technical support: Partially functional.** In source, the purchase/lease, haul, wear,
  service, repair, lay-up, settlement, sale/auction and NAV paths all have live callers.
  Open defects: F-GT-01 (fuel distance), F-GT-02 (dead `unload_grain`), F-GT-03 (56 lb/bu
  payload), F-GT-04 (unreachable CDL gate), F-GT-05 (queue idle not posted at haul),
  F-GT-06 (recorded-only contractor haul), F-GT-07 (no trailer config), F-GT-08 (opening NAV
  double-counts hours as age).
- **Economic viability: not established.** No fixed-seed 365-day dispatcher probe was run.
  Source arithmetic shows the fuel-distance defect would under-burn road fuel, so any reported
  profit would be optimistic relative to the published 0.35 L/km rate; the prompt's warning
  that reference profitability does not prove this entity is upheld.

## Status

- Evidence: `source-verified`; runtime not probed.
- Outcome: **Not verifiable** for economic viability; **Partially functional** for technical
  support.

