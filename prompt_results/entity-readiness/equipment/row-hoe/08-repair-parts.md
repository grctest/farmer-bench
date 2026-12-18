# Stage 8 — Repair and parts

**Stage verdict: Fully functional.** Evidence classes: `source-verified` (quote/downtime math, tool handler), `committed-artifact` (multipliers). No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_machine` registered once with an exact dealer/express/yard schema. |
| Reachable | PASS | Dealer (cash), express (1.5×), yard (stocked part + skill ≥0.5 + 4 crew-hours) all admitted. |
| Executed | PASS | `repair_machine.invoke` quotes once, posts once, stamps `readyTick`/resume list. |
| Effective | PASS | Condition restored, cash/inventory posted, paused orders resumed at completion. |
| Observable and recoverable | PASS | Rejected quote consumes nothing; `repairQuote`/`repairNetNavCents` disclosed; enabling tools on refusals. |
| Settled and durable | PASS | `partsCents + labourCents = repairs` debit; post-call invariants. |
| Repeatable and economical | NOT RE-PROBED | Static only. |

## Complete trace

| Element | Value / source |
|---|---|
| Public tool / action | `repair_machine` (`machinery-repair.ts#repairToolEntries`), `action: 'repair'`; plus `repair_structure` / `recalibrate_sensor`. |
| Schema | `machineId`, optional `vendor: dealer|yard`, `express: boolean`, assigned `workerId`, `conditionGain`; yard path requires an employed worker. |
| Registration / availability | Domain `machinery`, phase `M/A/E`, provider-visible; `REJECTED`/`UNKNOWN_ID`/skill gates. |
| Handler | `repair_machine.invoke` builds one `machineRepairQuote` (machinery.ts:1129), posts `repairs` debit and `cash`/`inventory` credits, stamps `outOfService`, `readyTick`, `repairResumeWorkOrderIds`. |
| Engine mutation | `repairMachine(machine, gain, cost)` (machinery.ts:466) → `withRecomputedResale(machine, condition + gain)`. |
| Scheduler / Night caller | `completeReadyRepairs` in `createMachinerySystem.run` resumes exactly `repairResumeWorkOrderIds` when `readyTick` passes. |
| Persisted state / invariants | `condition`, `resaleValueCents`, `repairJobId`, `repairResumeWorkOrderIds`, `outOfService`, `readyTick`; post-call invariants. |
| Observation / alert | `get_machinery_status` publishes out-of-service/ready state; quote readout with `repairNetNavCents`. |
| Ledger / NAV settlement | `quote.totalCents` = `partsCents + labourCents`, exactly the `repairs` debit; yard labour half-price plus stocked-part inventory credit; post-call invariants. |

## Entity-specific checks (all source-verified)

- **Parts pricing:** `repairQuoteCents` prices `resaleValueCents × conditionGain / 100` (floored at 1¢); `repairPartsDelayDays` = 0 in stock / 5 peak season / 2 baseline; `isPeakRepairSeason` = days 110–150 or 270–310.
- **Downtime:** `repairDowntimeDays` = base 2 (gain ≤20) or 4, + parts delay − 1 if express − 1 if yard, floored at 1.
- **Express 1.5× / yard half cash:** `REPAIR_EXPRESS_MULTIPLIER = 1.5`; `machineRepairQuote` sets yard `labourCents = quoted/2` plus `partsCents` from a stocked spare-parts lot; yard requires skill ≥ 0.5 (`REPAIR_YARD_LABOUR_HOURS = 4` crew-hours) — refusals name `hire_worker`/`order_parts`.
- **Full/express/yard reachable:** all three are one registered tool with exact schema; no shadow registration.
- **Rejected quote consumes nothing:** the handler refuses before any ledger or state write; the second-claim guard prevents re-quoting a 1¢ visit.
- **Restored condition/hours match quote:** `repairMachine` writes `condition + conditionGainApplied` through `withRecomputedResale`; `readyTick` uses `quote.days`; the resume list is rewritten on every job so a stale list cannot resume orders the job never paused.

## Resolved since prior audit

- No open finding. Repair-as-time (B489) resume semantics are live in `createMachinerySystem`.

## Findings

None stage-specific.

Back to the [pack index](README.md).
