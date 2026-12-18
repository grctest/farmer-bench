# Stage 4 — Repair jobs

Persona question: can the agent open and complete priced shop repair jobs under parts/bay/cash gates, or use dealer/yard repair, with correct quote basis, downtime, out-of-service state, condition gain, idempotency, and paused-work-order recovery?

## Gate result

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | **Fail** | `manage_shop action=open` reads `machineId`/`machine_id`, but the provider schema drops both (and `quantity`/`hours`), so shop jobs cannot be opened from the provider surface (MSH-13). `repair_machine` schema is complete. [S]/[A] |
| Reachable | Partial | Dispatcher accepts `machineId` via the domain-wide validation schema, and `openRepairJob` enforces `UNKNOWN_ID`, `RECORD_CAP_EXCEEDED`, `CAPACITY_EXCEEDED`, `INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS`. Provider reachability blocked as above. [S] |
| Executed | Pass | `openRepairJob` pays upfront, consumes a part, books 4 bay hours, stamps `outOfService`, `readyTick`, `workshopJobId`; `completeRepairJob` calls `repairMachine`, clears `outOfService`, stamps `complete:true`. [S] |
| Effective | Partial | `repairMachine` → `withRecomputedResale` applies condition once with hours/age haircut. But `completeReadyRepairs` releases an open shop job at `readyTick` before completion applies the condition gain (MSH-19), and direct `repair_machine`'s charged quote is not floored at NAV gain (MSH-16). [S] |
| Observable/recoverable | Partial | `manage_shop action=status` shows jobs with `readyDay`; `shopAlerts` shows ready jobs, but without `enablingTool` on the observation surface (MSH-21). Rejection codes `NOT_FOUND`, `ALREADY_CONTAINED`, `NOT_READY`, `UNKNOWN_PRODUCT` are registered. [S] |
| Settled/durable | Pass | `openRepairJob` posts once (`repairs` debit / `cash` credit); `completeRepairJob` posts nothing; job `complete` flag gives idempotent completion; `boundedShopJobs` prunes completed rows so the 12-job invariant never trips (MSH-14 resolved). [S] |
| Repeatable/economical | **Fail** (direct path) | `repair_machine` can mint NAV on low-hour/low-condition machines (MSH-16, Critical). [S] |

## Complete trace

### Shop path — `manage_shop action=open|complete`

- **Public tool / exact schema.** `shopToolEntries` (`src/farmbench/tools/registry/shop.ts:71-101`): `open` reads `machineId`/`machine_id` and `partId`/`part_id`; validates `partId in SHOP_PARTS`; calls `openRepairJob(state, machineId, partId, state.clock)` with default `kind='repair'`, `express=false`. `complete` reads `jobId`/`job_id` and calls `completeRepairJob`. Provider `inputSchema` omits `machineId` and `hours` (MSH-13) while keeping `part_id` and `job_id`. [S]/[A]
- **Engine mutation.** `openRepairJob` (`src/farmbench/engine/shop.ts:307-423`): open-job cap `MAX_REPAIR_JOBS=12` counts only `!job.complete`; booked bay hours = sum of open `labourHours` and each job books `labourHours=4` against `bayHours` default 16 / max 64; `onHandParts(partId) >= 1` gate; `appliedGain = min(20, max(0, 100-condition))`; `days = repairDowntimeDays({conditionGain: max(1,appliedGain), express, partsInStock, peakSeason, vendor:'yard'})` (`src/farmbench/engine/machinery.ts:1011-1039`: base 2 or 4 + parts delay 0/5/2 − express 1 − yard 1, min 1); `quoteCents = appliedGain>0 ? repairQuoteCents(fullConditionValueCents(machine), appliedGain, express) : 0` (`machinery.ts:1042-1054`); cash gate; consumes one part; `ready = addInfoDays(clock, max(0,days))`; `jobKind = kind==='service' || machineHoursUntilService<=0 ? 'service' : 'repair'`; `readyTick = readyTickAfterDays(clock.ticks, days)` = `ticks + days*4` (`machinery.ts:1195-1203`); stamps machine `outOfService:true`, `readyTick`, `repairTimeDays`, `partsStatus`, `workshopJobId`; pays via `pay()`. `completeRepairJob` (`:425-466`) rejects `job.complete` with `ALREADY_CONTAINED`, rejects `clock < readyOrdinal` with `NOT_READY`, marks `complete:true`, calls `repairMachine(machine, job.conditionGain ?? 20, 0).machine`, clears `outOfService` and sets `readyTick:0`, and for service jobs resets `lastServiceEngineHours`, `odometerKm:0`, `maintenanceScheduled:false`. It returns `costCents:0` (no second charge). [S]
- **Job IDs and caps.** `id = JOB-<year>-<day>-<nextShopJobSequence>` where the sequence is the max numeric suffix + 1 across retained jobs (`shop.ts:121-129,363`); `boundedShopJobs` drops oldest completed rows when total > 12 (`:107-119`), so `assertShopState`'s `jobs.length<=12` invariant holds. MSH-14 from the prior notes is **resolved**. [S]
- **Ledger/NAV.** `pay()` balance `{repairs debit, cash credit}`. NAV rises once at completion through `withRecomputedResale`; shop quote uses full-condition basis `full*gain`, which is `>=` the haircut NAV gain, so shop jobs do not mint. [S]

### Direct path — `repair_machine vendor=dealer|yard`

- **Public tool / exact schema.** `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` order 46/46.5; keys include `conditionGain`, `express`, `vendor`, `machineId`/`machine_id`. [S]
- **Handler/engine.** `machineRepairQuote` (`machinery.ts:1129-1172`) computes `quotedCents = dealerRepairQuoteCents(machine, gainApplied, express)` = `repairQuoteCents(resaleValueAtCondition(machine, machine.condition), gain, express)` = `(full*condition/100 * gain/100)` with 1.5× express. `labourCents = yard ? round(quoted/2) : quoted`; `partsCents = yard ? input.partsCents : 0`; `costCents = quote.labourCents`. Handler posts `{repairs debit quote.totalCents, cash credit quote.labourCents, inventory credit quote.partsCents}` with once-key `repairLedgerOnceKey(machineId, workshopJobId:condition:gain)` (`registry/machinery-repair.ts:309-495`). It stamps `outOfService:true`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, and **rewrites** `repairResumeWorkOrderIds = pausedWorkOrderIdsForMachine(state.workOrders, machineId)` (`:303-306,384-387`), so a stale resume list cannot restart orders a new job never paused (B489 resolved). Condition gain is applied immediately via `repairMachine` (`:369-370`). [S]
- **Resume recovery.** `completeReadyRepairs` (`src/farmbench/engine/machinery-system.ts:1049-1084`, live at `:269`) returns machines to service when `readyTick <= clock.ticks` and resumes exactly the persisted `repairResumeWorkOrderIds` that are still `paused_operator`; orders whose gates are unmet remain held (no hidden auto-resume). [S]
- **Quote basis defect (MSH-16).** The charged basis `full*condition/100*gain` omits the hours/age haircut used by `realisticResaleValueCents` for NAV. Source-derived seed-1 example: opening `planter_8row` (condition 65, `engineHours:null`, catalog resale 1,000,000c) has full basis `F=round(1,000,000*100/65)=1,538,462c` and haircut factor `h=(1-0-0)*0.75=0.75`. A `dealer` repair of gain 20 charges `F*0.65*0.20 = 200,000c`, while restored NAV is `F*0.20*0.75 = 230,769c` → **net NAV +30,769c from cash**. A `yard` repair charges roughly half that plus a part, so the mint is larger. The handler itself reports `netNavCents: repairNetNavCents(...)` and `valueGainCents`, so the defect is observable but not prevented. `machineMaintenanceCostCents` already fixes this for scheduled service by flooring at NAV gain; direct repair is not floored. [S]

## MSH-19 — shop-job auto-release

`completeReadyRepairs` clears `outOfService` for any machine with `readyTick <= clock.ticks`, without checking whether `workshopJobId` belongs to an *open* shop job. A shop job opened via `openRepairJob` therefore sees its machine return to service at `readyTick` while `shop.jobs[].complete` is still `false` and `condition` is still the pre-repair value. `completeRepairJob` can still be called afterwards and applies the gain, so the loss is a broken downtime/condition gate rather than permanent loss of the gain. [S]

## Evidence matrix

| Claim | Class | Source |
| --- | --- | --- |
| Shop open/complete exact gates and quotes | [S] | `shop.ts#openRepairJob:307-423`, `#completeRepairJob:425-466` |
| Bay hours, open-job cap, part cap, completed-row pruning | [S] | `shop.ts:35-38,107-129,320-333`; `invariants-extra.ts:1206-1227` |
| Provider schema drops machineId/hours/quantity | [S]/[A] | `registry.ts#mutationToolArgKeys:392-413`; `input-schema-fallbacks.json`; `docs/reference/tools/machinery-5.json` |
| Direct repair quote basis and resume-list rewrite | [S] | `machinery.ts#machineRepairQuote:1129-1172`; `registry/machinery-repair.ts:303-495` |
| Direct repair can mint NAV (source arithmetic) | [S] | `machinery.ts#dealerRepairQuoteCents:1062-1072`, `#repairValueGainCents:1078-1091`, `#realisticResaleValueCents:580-595`; `transaction-friction.ts#appraisalResaleCents:122-137` |
| Shop job auto-released before gain | [S] | `machinery-system.ts#completeReadyRepairs:1049-1084`, caller `:269` |
| Runtime repair outcomes in a season | Not re-probed | Static evidence only |

## Stage verdict

**Partially functional** on the shop path once the provider-schema gap is acknowledged (the engine loop is internally sound and durable), and **not functional / exploitable** on the direct repair path because MSH-16 is a source-verified money mint. Shop jobs additionally suffer MSH-19 (premature release) and MSH-21 (recovery hint missing from observation).
