# Stage 9 — Failure modes and recovery

**Verdict: Fully functional.** Every enumerated blade failure mode has a specific, non-destructive rejection/pause with a named enabling tool and a recovery path.

**Persona:** seed `3`, `standard`, 365 days. **Runtime:** not re-probed; source-verified.

## Evidence matrix

| Failure | Where detected | Code / reason | Non-destructive? | Enabling tool / recovery | Source symbol | Class | Verdict |
|---|---|---|---|---|---|---|---|
| Missing attachment | `configure_machine#resolveFleetBinding` | `UNKNOWN_MACHINE` | yes (state unchanged) | `buy_machine` | `registry/machinery-configure.ts#resolveFleetBinding` (46–60) | source-verified | Pass |
| Mismatched job | `constructAttachmentGate`, `machineCapabilityVerdict` | `WRONG_ATTACHMENT` / `IMPLEMENT_INCOMPATIBLE` + detail | yes | `configure_machine` (or priced `misuseOverride` +25%) | `application-constraints.ts` (2001), `machine-capability.ts` (382–479) | source-verified | Pass |
| Grounded site/machine | Night pass `machineGrounded` | `MACHINE_GROUNDED`, order paused `machine grounded — service required` | yes (pause, no loss) | `repair_machine` / `schedule_maintenance`, then activate | `machinery-system.ts` (335, 541, 638), `observe-alerts.ts#noticeEnablingTool` | source-verified | Pass |
| Empty tank | Night `fuelBurnAgainstReserve` dry | `FUEL_EMPTY`, order paused `machine refuel — tank dry` | yes | `refuel`, then `activate_work_order` | `machinery-system.ts` (413–419, 588–600), `observe-views.ts` (4930–4932) | source-verified | Pass |
| Breakdown | Night `machineBreakdownProbability`/roll | `MACHINE_BREAKDOWN`, order paused, `outOfService`/`readyTick` | yes | `repair_machine`, then `activate_work_order` | `machinery-system.ts` (421–437, 559–570), `observe-views.ts` (4927–4929) | source-verified | Pass |
| Cold-start refusal | `machineCapabilityVerdict` at activation | `COLD_START_REFUSED`, 'summer diesel cannot start a cold machine' | yes | `refuel` (winter diesel) / `lay_up_machine` | `machine-capability.ts` (270–288), `tool-codes.ts#COLD_START_REFUSED` | source-verified | Pass |
| Lien-blocked sale | `sell_machine` | `SALE_REQUIRES_LIEN_RELEASE` | yes | `pay_off_lien`, then `release_lien` | `registry/machinery.ts#sell_machine` (1489–1503) | source-verified | Pass |

## Complete trace

- **Missing attachment.** Configuring a blade that is not owned returns `UNKNOWN_MACHINE` with `enablingTool: buy_machine`; the dispatcher treats the rejection as a tool-level `rejected`/`error`, not a harness fault, and commits no state.
- **Mismatched job.** A `dig`/`lift`/`carry` construct job bound to a blade is refused at configuration (`WRONG_ATTACHMENT`, detail lists `suitable: grade`) and at activation (`IMPLEMENT_INCOMPATIBLE`, `enablingTool: configure_machine`). An overload above the blade's 1.2 t rating returns `LOADER_OVERLOAD` with `overloadRatio`. The only acceptance of a wrong attachment is the explicit `misuseOverride: true`, which prices +25% hours and is disclosed in the result — free will, not a silent bypass.
- **Grounded / frozen / dry / breakdown.** The Night pass detects each and pauses the order with a distinct `pausedReason` while leaving the machine and ledger intact; notices and observation messages name the next tool. A grounded machine stops wear and hours on the pause tick; a dry unit cannot draw fuel.
- **Cold start.** Activation of a summer-diesel blade in freezing season returns `COLD_START_REFUSED` with `enablingTool: refuel`; `refuel` with winter grade clears `coldStartRiskPct` to 0, and lay-up removes the exposure entirely.
- **Lien sale.** `lienSaleGuard` refuses sale of a pledged blade with `SALE_REQUIRES_LIEN_RELEASE`, naming `pay_off_lien`/`release_lien`; no cash or asset moves.

**Finding(s):** none. Back to the [pack index](README.md).
