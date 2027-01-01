# Stage 4 — Repair jobs (`manage_shop open|complete` vs `repair_machine`)

Persona question: can the agent open a bay-and-parts-gated shop job, pay a fair
engine-derived quote, wait the quoted downtime, complete it once, and fall back to
`repair_machine vendor=dealer|yard` when the shop is not the right path?

## Post-remediation status (2026-12-31)

**Stage verdict: Fully functional.** Shop quotes now use the NAV-restoring dealer
basis (MSH-16); the provider schema admits `machineId`/`partId`/`jobId` (MSH-13);
`order`/`open` results disclose `costCents`, replacement cover and ready day
(MSH-31); `complete` resumes the paused work orders with operator/trafficability
gates (MSH-32); the yard gate is replenishable through on-hand shop parts (MSH-38);
and `cancel` + priced bay upgrades close the lifecycle (MSH-35). Verified by
targeted tests.

### Pre-remediation audit snapshot (2026-12-29)

**Original stage verdict (superseded): Partially functional.** Both paths exist and enforce real gates,
but (a) the shop quote is charged on the wrong value basis (MSH-16), (b) the shop
api is invisible to a schema-driven provider (MSH-13), (c) completing a shop job
does not resume the order it paused (MSH-32), and (d) the yard repair path has an
un-replenishable `spare-parts` gate (MSH-38).

## Shop path trace

| Element | Exact source | Evidence |
|---|---|---|
| Public tool | `manage_shop action=open` — `tools/registry/shop.ts#shopToolEntries` | source-verified |
| Handler reads | `machineId`, `partId`; **no** `express`, **no** `vendor`, **no** `kind` | source-verified |
| Provider schema | `machineId`/`partId` absent (MSH-13) | source-verified |
| Engine mutation | `engine/shop.ts#openRepairJob(state, machineId, partId, clock, kind='repair', express=false)` | source-verified |
| Gates, in order | machine exists (`UNKNOWN_ID`); not already out-of-service / no open job on this machine (`JOB_ALREADY_OPEN`); open-job count < `MAX_REPAIR_JOBS=12` (`RECORD_CAP_EXCEEDED`); booked bay hours + 4 ≤ `shop.bayHours` (`CAPACITY_EXCEEDED`); `onHandParts >= 1` (`INSUFFICIENT_INVENTORY`); cash ≥ quote (`INSUFFICIENT_FUNDS`) | source-verified |
| Quote basis | `appliedGain = min(20, 100-condition)`; `quoteCents = repairQuoteCents(fullConditionValueCents(machine), appliedGain, express)` — **pre-haircut full-condition basis** | source-verified |
| Downtime | `repairDowntimeDays({conditionGain:max(1,appliedGain), express:false, partsInStock:true, peakSeason, vendor:'yard'})` → 1 day in practice (base 2 − 1 yard, parts in stock) | source-verified |
| Ready tick | `readyTickAfterDays(clock.ticks, days)` — 4 ticks/day | source-verified |
| Persisted job | `RepairJobRecord` with id `JOB-<year>-<day>-<seq>`, `conditionGain`, `quoteCents`, `labourHours:4`, `complete:false`; `boundedShopJobs` keeps the list ≤ 12 by dropping the oldest completed rows | source-verified |
| Persisted machine | `outOfService:true`, `readyTick`, `repairTimeDays`, `partsStatus`, `workshopJobId`; does **not** set `repairResumeWorkOrderIds` | source-verified |
| Parts | decrements the chosen line by 1 | source-verified |
| Ledger | `pay()` posts `repairs` debit / `cash` credit; cash recomputed | source-verified |
| Complete handler | `manage_shop action=complete` → `engine/shop.ts#completeRepairJob` | source-verified |
| Complete gates | job exists (`NOT_FOUND`); not already complete (`ALREADY_CONTAINED`); current day ≥ ready ordinal (`NOT_READY`) | source-verified |
| Complete effect | `repairMachine(machine, job.conditionGain, 0)` (clamps at 100, recomputes resale); clears `outOfService`/`readyTick` unless another open job exists on the same machine; for `kind==='service'` resets `lastServiceEngineHours`, `odometerKm`, `maintenanceScheduled` | source-verified |
| Idempotency | second `complete` → `ALREADY_CONTAINED`; charge paid once at open | source-verified |
| Observation / alerts | `shopAlerts`: `shop:ready:<id>` when ready, `shop:replacement:<machine>` for out-of-service machines with a priced custom-hire window; `manage_shop status` lists jobs | source-verified |
| Pause/resume | a shop-opened job sets `outOfService`; the scheduler pauses the bound active order on the next progress pass with reason `machine breakdown`; `completeRepairJob` does **not** resume it, and the job never stored pause ids (MSH-32) | source-verified |
| Invariant | `assertShopState`: `jobs.length ≤ 12`, non-negative `quoteCents`/`labourHours`/`readyDay`; unique ids are NOT asserted | source-verified |

## Direct repair path trace

| Element | Exact source | Evidence |
|---|---|---|
| Tool | `repair_machine` — `tools/registry/machinery-repair.ts#repairToolEntries` (order 46), phase `M/A/E`, hand-written closed schema (`machineId`, `conditionGain`, `vendor`, `workerId`, `express`) | source-verified |
| Quote authority | `engine/machinery.ts#machineRepairQuote` → `dealerRepairQuoteCents` (current realistic resale, hours/age/haircut applied) | source-verified |
| Gates | unknown machine; `conditionGain>0`; full condition (`MACHINE_AT_FULL_CONDITION`); in-flight repair (`REPAIR_ALREADY_PENDING`); invalid vendor; worker/owner availability + skill (yard); `PARTS_UNAVAILABLE` for yard without a `spare-parts` lot; idempotency `ALREADY_SETTLED`; cash | source-verified |
| Effect | `withRecomputedResale` + `outOfService`/`readyTick`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds` (captured from `pausedWorkOrderIdsForMachine`) | source-verified |
| Ledger | `repairs` debit = `partsCents + labourCents`; `cash` credit = labour leg; `inventory` credit = parts leg (yard) | source-verified |
| Night completion | `completeReadyRepairs` returns machines to service at `readyTick`, resumes exactly the persisted `repairResumeWorkOrderIds`, clears them, and emits `REPAIR_COMPLETED` | source-verified |
| Yard parts | requires an inventory lot `productId === 'spare-parts'`; opening state has **one** such lot and no tool replenishes it (MSH-38) | source-verified |

## Shop vs dealer economics (source-derived)

For `row_crop_tractor_150` from the opening `starting_fleet` (condition 55, 5,800 h,
anchor 3,800,000c):

- `fullConditionValueCents` = 6,909,091c
- persisted `resaleValueCents` = 427,500c (0.6 wear + 0.25 age, × 0.75 haircut)
- a 20-point shop repair quotes **1,381,818c** and restores **155,455c** of NAV → net **−1,226,363c**
- the same 20-point dealer repair quotes **85,500c** → net **+69,955c**
- the shop path is **16.2×** the dealer quote for the identical result

This is the MSH-16 defect: the shop uses `fullConditionValueCents` (no wear/age/haircut)
while the NAV it restores is priced by `realisticResaleValueCents` (with all three).
The shop repair path is strictly dominated and always NAV-negative.

## Gate check

| Gate | Result | Note |
|---|---|---|
| Exposed | **Fail** | both tools registered and visible, but the shop's provider schema cannot express `machineId`/`partId`/`jobId`/`hours` (MSH-13). |
| Reachable | **Pass** | shop needs a part first (reachable via stage 2 once the schema is fixed). |
| Executed | **Pass (source)** | both handlers mutate synchronously and gate correctly. |
| Effective | **Fail** | the shop job restores real condition but at a price that loses NAV every time (MSH-16). |
| Observable | **Partial** | `shop:ready` alerts and `status` exist; `open`/`complete` results drop the quote and cover (MSH-31). |
| Settled | **Pass (source)** | balanced ledger entries; job list bounded; complete is idempotent. |
| Repeatable | **Partial** | bay cap and one-job-per-machine work; no cancel path (MSH-35); shop job never resumes the order it paused (MSH-32). |

## Evidence matrix

| Check | Evidence class | Result |
|---|---|---|
| Shop open gates (machine, dup, cap, bay, parts, cash) | source-verified | pass |
| Unique job id and deduped open jobs | source-verified | pass |
| Early / duplicate complete rejected | source-verified | pass |
| Condition gain applied and resale recomputed | source-verified | pass |
| Shop quote matches the NAV it restores | source-verified | **fail (MSH-16)** |
| `boundedShopJobs` prunes completed jobs (MSH-14 previously open) | source-verified | **fixed** |
| Dealer vs yard quote and downtime split | source-verified | pass |
| Yard `spare-parts` gate replenishable | source-verified | **fail (MSH-38)** |
| Pause/resume on shop completion | source-verified | **fail (MSH-32)** |
| Duplicate settlement protection | source-verified | pass (once-key for direct; `complete` flag for shop) |
| Runtime: open → wait → complete | runtime-probed | **not re-probed** |
