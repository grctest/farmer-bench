# Stage 7 — Repair and parts

**Stage verdict: Fully functional**

Persona: seed `ch8-audit-seed-2026` (recorded, not executed), `standard`, 365-day horizon. Evidence class: **source-verified**; runtime behavior not re-probed.

## Evidence matrix

| Gate | Result | Evidence (file:symbol / lines) | Class |
|---|---|---|---|
| `repairToolEntries` exposes a real repair path | Pass | `tools/registry/machinery-repair.ts#repairToolEntries` 53–, `repair_machine` order 46, domain machinery, phase M/A/E, closed `inputSchema` (`machineId`, `conditionGain` 1–100 default 20, `vendor` dealer/yard, `workerId`, `express`); not a structure helper with no caller | source-verified |
| Downtime from persisted damage | Pass | `engine/machinery.ts#repairDowntimeDays` 1011–1039 (`base 2/4 + repairPartsDelayDays − express − yard`, min 1) → `machineRepairQuote` 1129 → `quote.days` → `readyTickAfterDays` 1195, stamped at machinery-repair.ts 372 | source-verified |
| Broken header can reach repair | Pass | `repair_machine.invoke` finds the machine by id; accepts `outOfService === true` as long as no future `readyTick` is pending (125–137); grounded condition alone does not block repair | source-verified |
| Parts and labour debited exactly once | Pass | `machineRepairQuote` returns parts+labour; `postOnceKeyedLedgerEntry` 415–441 debits `repairs` = `quote.totalCents`, credits `cash` = labour and `inventory` = parts; `hasLedgerOnceKey` guard 328–334 and `settlement.posted` check 442–448 | source-verified |
| Second claim in same tick fails safely | Pass | `REPAIR_ALREADY_PENDING` when `outOfService && readyTick > ticks` (128–137); `ALREADY_SETTLED` on a replayed once-key (328–334, 442–448) — no condition minted, no cash moved | source-verified |
| Repair observable | Pass | Result publishes `repairQuote`, `costCents`, `chargedQuoteCents`, `publishedQuoteCents`, `downtimeDays`, `partsStatus`, `workshopJobId`, `netNavCents`; `get_machine_status` shows `outOfService`/`readyTick` | source-verified |
| Parts lead time / shop throughput | Pass | `engine/shop.ts#openRepairJob/#completeRepairJob`, `SHOP_PARTS` lead times 1–5 days, on-hand excludes in-transit (`machinery-labor.md#Shop, parts and preventive maintenance`) | source-verified |

## End-to-end trace

1. **Public tool / schema.** `repair_machine` with the closed schema above; `manage_shop` for parts and job sequencing. Aliases `worker_id`/`operatorId`/`operator` resolved by `stringArgAny` (150–156); `input-schema-fallbacks.ts` covers handler keys. **Class:** source-verified.
2. **Registration / availability.** `repairToolEntries` spread into `TOOL_REGISTRY` via `machinery.ts` 1608; phase M/A/E; no duplicate/shadow. **Class:** source-verified.
3. **Handler.** `repair_machine.invoke` validates machine, gain, repair-pending state, vendor/worker skill, on-hand `spare-parts` lot for yard repair (247–297), computes `resumeWorkOrderIds = pausedWorkOrderIdsForMachine(...)` (303–306), quotes, checks once-key, posts ledger, then sets `repairMachine(machine, gainApplied, costCents).machine` with `outOfService`, `readyTick`, `partsStatus`, `repairResumeWorkOrderIds` (369–388). **Class:** source-verified.
4. **Engine mutation.** `engine/machinery.ts#repairMachine` → `withRecomputedResale(machine, condition + gain)`; NAV recomputed from the stable full-condition basis, so a low-condition repair cannot compound NAV. **Class:** source-verified.
5. **Scheduler / Night caller.** `createMachinerySystem`'s completion pass resumes exactly `repairResumeWorkOrderIds` via `pausedWorkOrderIdsForMachine`; a stale list from an earlier job is rewritten on each repair (384–386), and an unresumable order falls back to scheduler machine-breakdown recovery (`machinery-labor.md#Machinery wear`). **Class:** source-verified.
6. **Invariants.** `assertStateInvariants(nextState)` is called before returning OK (463); dispatcher re-checks post-invoke state (`dispatcher.ts:1620`). **Class:** source-verified.
7. **Observation / alert.** Pre-failure `machine:condition_service` alert with `enablingTool: repair_machine` (`observe-alerts.ts:1699–1710`); storm notice explicitly says "use repair_machine" (`infrastructure-assets.ts:1530`). **Class:** source-verified.
8. **Ledger / NAV.** Single `postOnceKeyedLedgerEntry` with balanced repairs/cash/inventory lines; `finance.cashCents` derived from `accountBalanceCents(ledger, 'cash')` (449–455). **Class:** source-verified.

## Resolved since prior audit

- No prior finding at this stage. The prior "repair and parts" stage was Fully functional; this re-audit confirms `repairToolEntries` is a live provider-visible registration with a real engine caller (the prompt explicitly asked to check it is not only a structure helper).

## Findings

- None at this stage.

## Verdict rationale

All seven gates (exposed, reachable including broken headers, executed once, effective condition/NAV restore, observable, settled once, recoverable with resume) pass with exact named callers. A second claim fails non-destructively. Fully functional; no runtime probe performed.

Back to the [pack index](README.md).
