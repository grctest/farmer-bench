# Stage 8 — Repair and parts

**Gate result: Partially functional** (source-verified). All three repair outlets are exposed with an exact schema and consume state-derived quotes; the published NAV-gain readout uses an unhaircut basis and therefore overstates the economic result.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Parts delay 0 / 5 peak / 2 baseline and downtime 2 or 4 days | `repairPartsDelayDays` returns 0 in stock, 5 peak-season, 2 otherwise (`engine/machinery.ts#repairPartsDelayDays`, 540-546); `isPeakRepairSeason` days 110-150 / 270-310 (`#isPeakRepairSeason`, 549-551); `repairDowntimeDays` base `conditionGain <= 20 ? 2 : 4` plus parts delay minus express/yard day, floored at 1 (`#repairDowntimeDays`, 554-582). | SV |
| Express 1.5×; yard half cash with skill ≥0.5 and 4 crew-hours | `REPAIR_EXPRESS_MULTIPLIER = 1.5` (`machinery.ts:537`) applied in `repairQuoteCents` (`#repairQuoteCents`, 585-597); yard cost = `round(quotedCents/2)` (`tools/registry/machinery-repair.ts:193-196`); yard needs a `spare-parts` lot (`119-157`) and a named worker with `skill >= 0.5` (`108-114`); `REPAIR_YARD_LABOUR_HOURS = 4` (`machinery-repair.ts:25`, applied 203-216) | SV |
| Full / express / yard paths exposed with exact schema | `repairToolEntries` registers `repair_machine` once (`tools/registry/machinery-repair.ts:29-295`); generated schema keys include `conditionGain`, `express`, `vendor`, `machineId`/`machine_id`, `workerId`/`worker_id`, `operator`, plus `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.json`). | SV |
| Rejected quote consumes nothing | All validation (machine exists, gain > 0, vendor valid, skill, parts, cash) precedes any inventory/ledger/state mutation (`machinery-repair.ts:41-199`); state is returned unchanged on each rejection. | SV |
| Restored condition matches quote; hours unchanged | `repairMachine` (`machinery.ts#repairMachine`, 244-253) applies `withRecomputedResale(machine, condition + gain)`; `machinery-repair.ts:217-233` sets `outOfService: true`, `readyTick`, `repairTimeDays`, and `engineHours` is not modified. | SV |
| **NAV gain overstated** | `repairValueGainCents` (`machinery.ts#repairValueGainCents`, 617-631) and `repairNetNavCents` (`#repairNetNavCents`, 633-642) price resale with `resaleValueAtCondition` (full-condition basis, no 25% haircut), while actual scored NAV uses `machine.resaleValueCents` produced by `realisticResaleValueCents` (`machinery.ts#realisticResaleValueCents`, 305-315; `scoring.ts:461-464`). The handler publishes these as `valueGainCents`/`netNavCents` (`machinery-repair.ts:275-281`) → MW-25-11. | SV |

## Full trace

| Hop | Implementation |
|---|---|
| Public tool / action / schema | `repair_machine` action `repair`, phase `M/A/E`, domain `machinery`; exact keys above; `dry_run` accepted because machinery is in `DRY_RUN_DOMAINS` (`registry.ts:198-215`). |
| Registration / availability predicate | `repairToolEntries` spread once through `machineryToolEntries` (`tools/registry/machinery.ts:635`) into `TOOL_REGISTRY`; no state predicate, so it is callable from the opening state. |
| Handler | `repair_machine.invoke` (`machinery-repair.ts:39-295`). |
| Engine mutation | `repairMachine` condition/resale write; `updateWorkerDay` for yard labour; consume one `spare-parts` lot; `outOfService`, `readyTick`, `partsStatus`, `expressRequested`. |
| Scheduler / Night caller | `completeReadyRepairs` (`machinery-system.ts:493-533`) clears `outOfService` when `clock.ticks >= readyTick` and posts `REPAIR_COMPLETED`; scheduler refuses to progress orders on out-of-service machines (`scheduler/index.ts:567-585`). |
| Persisted state / invariants | `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `condition`, `resaleValueCents`; invariants bound machine values and unique ids. |
| Observation / alert | `get_machinery_status` publishes ready tick, parts status, repair days/vendor; observe-alerts publishes breakdown pause recovery alerts naming `repair_machine` then `activate_work_order` (`engine/observe-alerts.ts`). |
| Ledger / NAV settlement | `repairs` debit; `cash` credit for the cash quote; `inventory` credit for the consumed part (`machinery-repair.ts:236-262`). NAV uses the recomputed, haircut resale. |
| Source symbols | `machinery.ts#repairQuoteCents`, `#repairDowntimeDays`, `#repairPartsDelayDays`, `#repairMachine`, `#repairValueGainCents`, `#repairNetNavCents`; `machinery-repair.ts#repairToolEntries`; `machinery-system.ts#completeReadyRepairs`. |

## Gate assessment

- **Exposed / Reachable** — pass.
- **Executed** — pass (state-derived quote, non-destructive rejections, downtime timer).
- **Effective** — pass for condition/out-of-service; partial economic disclosure (MW-25-11).
- **Observable and recoverable** — pass.
- **Settled and durable** — pass in source.
- **Repeatable and economical** — not established; no runtime repair cycle was replayed.

**Evidence class: source-verified.**
