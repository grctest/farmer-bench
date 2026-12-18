# Stage 8 — Winter lay-up and cold start

**Stage verdict: Fully functional**

Persona seed `combine-c9-audit`, ruleset `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| `lay_up_machine` posts 8,500¢ and is provider-visible with explicit codes | `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS = 8500`; `machinery-logistics.ts#lay_up_machine` (1520); `tool-codes.ts` `NO_COVERED_STORAGE`/`SHED_FAILED` | source-verified / committed-artifact | Confirmed (COMMON-08 resolved) |
| `applyMachineLayUp` invoked by machinery system at Night | `machinery-system.ts:677` | source-verified | Confirmed |
| Cold start summer diesel in freeze → risk 0.25 | `machinery.ts#COLD_START_UPSET_PCT = 0.25`, `#coldStartFailureRisk` (1589) | source-verified | Confirmed |
| `machineColdExposureLossPct` up to 8%/night | `machinery.ts#machineColdExposureLossPct` (1615) | source-verified | Confirmed |
| Loss decays with exposures AND now capped annually | `machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`; `machinery-system.ts#applyMachineColdExposure` (2643, 2658) | source-verified | Confirmed — **C9-03 resolved** |
| Consumes persisted state, not just a notice | `MachineState.winterDiesel`, `coldExposureCount`, `lastColdExposureYearIndex`, `condition`, `resaleValueCents` | source-verified | Confirmed |

## Complete trace

- **Public tool / schema.** `lay_up_machine` (`machinery-logistics.ts:1520`, domain `machinery`, phase `M/A/E`) accepts `machineId`, `daysUntilFreeze`, `fuelLitres`, `action: lay_up|draw`; explicit codes `NO_COVERED_STORAGE`, `SHED_FAILED`, `INSUFFICIENT_CASH` with enabling tools.
- **Registration / availability.** Single registration; `provider-visible`; requires a covered-storage shed (a failed shed refuses non-destructively).
- **Handler / engine mutation.** Lay-up posts one 8,500¢ ledger line (debit storage/maintenance, credit cash), stamps `layUpRequested`, `laidUp`, `layUpYearIndex`/`layUpDay` and clears `coldStartRiskPct`; draw returns the machine to service at the same published cost.
- **Scheduler / Night caller.** `machinery-system.ts#applyMachineLayUp` (Night pass, line 677) lays up only machines with an explicit `layUpRequested` (or automatic in enabled rulesets), posts the cost once and clears the request stamp. `applyMachineColdExposure` (Night, line 678) charges unstored machines: derives temperature from `weatherForRunDay`, checks `isFreezingSeason`, skips laid-up/out-of-service/fuel-less units, computes `risk = coldStartFailureRisk(winterDiesel, true)` (0 if winter diesel, 0.25 if summer), `loss = min(8, severity×(4+risk×16)) × max(0.1, 1/(1+count×0.25))`, writes condition/resale via `withRecomputedResale`, increments `coldExposureCount`, and emits `MACHINE_COLD_EXPOSURE` notice.
- **Persisted state / invariants.** `MachineState.winterDiesel`, `fuelTankL`, `laidUp`, `layUpYearIndex`, `layUpRequested`, `coldExposureCount`, `lastColdExposureYearIndex`, `coldStartRiskPct`, condition/resale; invariants bound these seams.
- **Observation / alert.** `get_machinery_status` publishes `laidUp`, `layUpYearIndex`, `coldStartRiskPct`, `coldExposureApplicable`, `winterDiesel`, `setupHint`, and the advisory `machineColdExposureComparator` (`settlementInput: false`) comparing exposed vs laid-up loss with enabling tool `lay_up_machine`. `MACHINE_COLD_EXPOSURE` notice names `lay_up_machine`.
- **Ledger / NAV.** One 8,500¢ lay-up posting; cold-exposure condition loss recomputes resale from the stable basis (NAV follows condition once); no separate notice-only claim.
- **Rejection / rollback.** `NO_COVERED_STORAGE`, `SHED_FAILED`, `INSUFFICIENT_CASH` — non-destructive; a laid-up machine takes zero exposure loss and is excluded from binding.

## Resolved since prior audit

**C9-03 / C9-COLD-CAP is resolved in current source.** The prior pack reported "no annual cap" — current `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (`machinery.ts:1609`) is imported and enforced by `applyMachineColdExposure` (`machinery-system.ts:2643`), with per-year reset via `coldExposureCount`/`lastColdExposureYearIndex`. Worst-case annual cold loss is now bounded (~32% even at severity 1 with summer fuel). The prompt's post-remediation note that C9-03 "remains Medium" does not match current source; this re-run reports the source-verified reality. See [verification.md#resolved-since-prior-audit](verification.md#resolved-since-prior-audit).

Back to the [pack index](README.md).
