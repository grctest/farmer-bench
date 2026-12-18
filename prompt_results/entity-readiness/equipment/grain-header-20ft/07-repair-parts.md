# Stage 7 — Repair and parts

**Verdict: Fully functional.** `repair_machine` is a live path for any fleet machine, including the combine-mounted header; it restores condition, clears grounding after real downtime, debits parts + labour once, and fails a second claim safely.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| `repairDowntimeDays` computed from persisted damage/gain | source-verified | `machinery.ts#repairDowntimeDays` (1011–1039), `#machineRepairQuote` (1129–1172); used in repair handler 309–321 | pass |
| `repairToolEntries#repair_machine` exposes a live path (not only a structure helper) | source-verified | `tools/registry/machinery-repair.ts#repairToolEntries` order 46 `name:'repair_machine'`; `repairStructureToolEntries` is a separate filter (742–744) | pass — resolves prompt question |
| Parts and labour debited through ledger exactly once | source-verified | repair handler 322–334 once-key check, 415–448 `postOnceKeyedLedgerEntry`, `repairs` debit = `partsCents + labourCents` | pass |
| Broken header can reach repair; repair observable | source-verified | repair accepts any `machineId` in `machinery.machines`; `REPAIR_ALREADY_PENDING`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `OPERATOR_EXHAUSTED` codes; `get_machine_status` publishes `readyTick`, `repairTimeDays` | pass |
| Second claim in same tick fails safely (no minted condition) | source-verified | `REPAIR_ALREADY_PENDING` (128–137), `ALREADY_SETTLED` (328–334, 442–447) | pass |
| Repair clears `outOfService` after ready tick | source-verified | `machinery-system.ts` Night pass clears downtime; `readyTickAfterDays` (machinery.ts#1195) | pass |

## Complete trace

- **Exposed:** `repair_machine` (order 46), `repair_structure` (46.5), `manage_shop` (`orderParts`/`openRepairJob`/`completeRepairJob`).
- **Reachable:** any machine in `machinery.machines` including a grounded/downed header; yard vendor requires a stocked `spare-parts` lot and a skilled, rested hand (`PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `OPERATOR_EXHAUSTED`).
- **Executed:** handler computes one `machineRepairQuote` record (parts, labour, days, resumeWorkOrderIds), sets `outOfService: true` + `readyTick`, consumes one spare-parts unit for yard repair, posts one balanced ledger entry with once-key, and rewrites `repairResumeWorkOrderIds` so stale lists cannot resume un-paused orders.
- **Effective:** `repairMachine` + `withRecomputedResale` restore condition/resale from the stable full-condition basis; `assertStateInvariants` on `nextState` (463).
- **Observable:** quote lines with `chargedQuoteBasis: current_resale` and `publishedQuoteBasis: full_condition`, `valueGainCents`, `netNavCents`, `downtimeDays`.
- **Settled / durable:** one ledger entry; `lastRepairKey`/`lastRepairTick` seam; resume list persisted.
- **Economical:** repair cost from NAV-consistent quote; no runtime probe.

Findings touching this stage: none open.
