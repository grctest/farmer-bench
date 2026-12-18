# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** — evidence class **source-verified** for static wiring; **no runtime probe**.

Persona seed `1`, ruleset `standard`, opening `buildStartingState`, horizon 365 days / 1,460 ticks — recorded, not executed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all pivot tools registered once |
| Reachable | NOT VERIFIED | prerequisites (qualification, financing, 28-day lead, shed for lay-up) not exercised |
| Executed | NOT VERIFIED | no dispatcher run; handlers/source verified only |
| Effective | PARTIAL | field water, yield channel, condition/NAV authorities source-wired; no executed season |
| Observable and recoverable | PASS | status, notices, alerts and codes source-verified |
| Settled and durable | PASS (static) | ledger once-keys, `assertStateInvariants` post-invoke, snapshots/NAV |
| Repeatable and economical | NOT VERIFIED | no fixed-seed 365-day year, no second-season repeat, no guard-path probe |

## Complete trace (static)

- **Public tool/action and schema.** Acquisition (`buy_machine`), operation (`irrigate_field`), upkeep (`calibrate_equipment`, `schedule_maintenance`, `repair_machine`, `refuel`, `lay_up_machine`, `winterise_irrigation`), disposal (`sell_machine`, auction tools) and reads (`get_machinery_status`, `get_water_status`, `get_nav_breakdown`, `get_observation`).
- **Registration/availability.** Verified once each; `TOOL_BY_NAME` throws on duplicates; `providerVisibleTools` hides placeholders. `availableToolsForState` applies phase/domain/external-labor gates only.
- **Handler → engine → Night → observation → ledger/scoring → invariants.** Mapped across stages 1–11: `buy_machine`→`buyMachine`→`applyDeliveryNotices`→`get_machinery_status`→equipment/cash posting→`assertStateInvariants`; `irrigate_field`→`applyIrrigateCompletion`→agronomy water-stress yield→electricity posting; lay-up/burst/repair→Night machinery & agronomy passes→once-keyed postings.
- **Scheduler/Night caller.** `src/farmbench/engine/tick.ts#runTick` runs `CANONICAL_SYSTEM_ORDER` and checks invariants by default; `src/farmbench/engine/facade.ts#endPhase` narrows to night-only validation in the season cadence; `src/farmbench/runner/dispatcher.ts` calls `assertStateInvariants(nextState)` after invoke (~1620).
- **Persisted state/invariants.** Machines, water rights/events, fields, work orders, ledger and programs state persist across ticks/years. `assertStateInvariants` checks unique ids, ledger/cash parity, non-negative safe integers, work-order/effect coupling, field/zone bounds, and per-domain delegates; `assertStateInvariants` runs on post-invoke and snapshot reads.
- **Observation/alert.** `buildObservation` projects field water, work orders, alerts, deadlines, notices and prior-day results; NAV follows the terminal-basis rule.
- **Ledger/NAV settlement.** `scoreFarmRun` returns holding and forced-liquidation bases; `computeDetailedNav` includes the `machinery` bucket summing `resaleValueCents`; forced machinery haircut 0.75; `terminalSettlementPosting` posts only on the forced basis. Purchase, maintenance, repair, lay-up (8,500¢), field winterisation (6,000¢), burst (65,000¢), fuel/water/electricity and auction fees all post to the single ledger; sale posts once.

## Reconciliation (source-derived, not executed)

- Capital: 12,000,000¢ new on a 28-day lead. Opening cash 10,000,000¢, so the purchase requires `financed:true` (equipment_loan max 20,000,000¢, default rating B) or an operating-line draw; no used or lease path exists to shorten the lead (verified `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE`).
- Operating costs with live authorities: pump fuel `12 L/h × delivered price` from the 100 L tank; water electricity via `irrigationEnergyCostCents`; routine service at `machineMaintenanceCostCents`; repair at `machineRepairQuote`; lay-up 8,500¢; field winterisation 6,000¢; burst 65,000¢ if missed; auction 3% + 15,000¢; relist 7,500¢.
- Benefit: only via `irrigationEvents` → `etWaterQualityFactor`/`etDeficitYieldFactor` relieving water stress. No source-derived calculation establishes that this exceeds the 12,000,000¢ capital plus operating costs on seed `1`; neither generic reference profitability nor one seed is claimed to prove entity profitability.
- Repeatability (static): machines/water/year-stamps and condition/hours/service clock persist in state; `layUpThroughYearIndex` and `winterisedYearIndex` are year-scoped. A second season is structurally representable, but no second-season execution was performed.

## Guard paths (static)

Saturated field, freeze/burst, empty fuel buffer, breakdown, missed winterisation deadline, wrong-field bind, used/lease rejection and lien-blocked sale all have source-wired refusals/state consequences with enabling tools (stage 11). Guard behavior under a real dispatcher was not re-probed; the only fallback gap is PV-02 (no irrigation contractor service).

## Findings

- No new finding at this stage. Economic viability and repeatability are **Not verifiable** by source-only evidence; PV-01/PV-02/PV-03 bear on the economics and fallback paths and are recorded in `findings-and-fixes.md`.

Back to the [pack index](README.md).
