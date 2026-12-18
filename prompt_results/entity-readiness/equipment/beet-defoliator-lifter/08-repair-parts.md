# Stage 8 — Repair and parts

**Stage verdict: Fully functional.** Evidence: source-verified.

## Requirement → implementation trace

| Requirement | Source authority | Evidence |
|---|---|---|
| Parts delay 0 / 5 peak / 2 baseline | `machinery.ts#repairPartsDelayDays` (997–1003): `partsInStock → 0`, `peakSeason → 5`, else `2`; `isPeakRepairSeason` days 110–150 / 270–310 | source-verified |
| Downtime 2 or 4 days | `machinery.ts#repairDowntimeDays` (1011–1039): `base = conditionGain ≤ 20 ? 2 : 4`, plus parts delay, minus express/day and yard day, floored at 1 | source-verified |
| Express 1.5× | `REPAIR_EXPRESS_MULTIPLIER = 1.5`; `repairQuoteCents` multiplies base | source-verified |
| Yard repair half cash, skill ≥0.5, 4 crew-hours | `machinery-repair.ts#repair_machine`: `vendor` union dealer/yard (76–78); yard skill gate (179–187, 225–235); `REPAIR_YARD_LABOUR_HOURS = 4` (39–40, 357, 405); `machinery.ts#machineRepairQuote` sets `labourCents = quotedCents/2` for yard, `partsCents` from stocked lot | source-verified |
| `repairToolEntries` exposes full/express/yard with exact schema | `tools/registry/machinery-repair.ts#repairToolEntries` → spread into `machineryToolEntries` (`machinery.ts:1608`); closed inputSchema with `vendor`, `express`, `workerId` aliases | source-verified |
| Rejected quote consumes nothing; restored condition/hours match quote | quote built first, cash/parts guards before posting; `applyIdempotentRepair`/`repairCompletionKey` prevent double apply; `repairMachine` writes condition via canonical seam | source-verified |

## Complete loop trace

Exposed: single `repair_machine` tool (full/express/yard variants via args). ✅ Reachable: yard requires an employed worker with skill ≥0.5 and a stocked part; dealer requires cash; both report specific codes (`LOW_SKILL`, `NO_STOCKED_PARTS`, `INSUFFICIENT_FUNDS`) with enabling tools. ✅ Executed: query → quote → guards → ledger posting → `applyMachineWear`/`repairMachine` → `readyTickAfterDays` → paused-order resume list. ✅ Effective: condition, resale/NAV, out-of-service, ready tick and resume list all persist; cash debited once. ✅ Observable: status exposes `partsStatus`, `repairTimeDays`, `repairVendor`, `readyTick`, `repairResumeWorkOrderIds`; `IMPLEMENT_STRUCTURAL_BREAK` notices name `repair_machine`. ✅ Settled/durable: idempotency keys, invariant checks. ✅ Repeatable: express/yard/dealer paths bounded and deterministic. ✅

## Evidence matrix

| Symbol | What it proves | Class |
|---|---|---|
| `machinery.ts#repairPartsDelayDays/#isPeakRepairSeason/#repairDowntimeDays/#repairQuoteCents` | 0/5/2, 2/4, 1.5× | source-verified |
| `machinery.ts#machineRepairQuote` | yard half-cash + parts, resume list | source-verified |
| `machinery-repair.ts#repairToolEntries` | exact schema, skill/crew gate | source-verified |
| `machinery.ts#applyIdempotentRepair/#repairCompletionKey` | no double application | source-verified |
| `machinery-system.ts#completeReadyRepairs/#readyTickAfterDays` | Night completion + resume | source-verified |

## Findings

None. Repair economics are state-derived; no caller-supplied price is honored (ignored price keys are echoed).
