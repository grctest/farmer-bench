# Stage 4 - Repair jobs

Persona compares shop repair jobs (`manage_shop action=open|complete`) with direct dealer/yard repair (`repair_machine`) on price, downtime, gates and recovery. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Path | Source | Phase | Gates |
| --- | --- | --- | --- |
| `manage_shop action=open` | `registry/shop.ts:71-90` -> `engine/shop.ts#openRepairJob` (`289-404`) | M/A/E | machine exists; open-job cap 12; bay hours; on-hand part >= 1; cash >= quote |
| `manage_shop action=complete` | `registry/shop.ts:91-101` -> `#completeRepairJob` (`407-447`) | M/A/E | job exists; not complete; ready day reached |
| `repair_machine vendor=dealer` | `registry/machinery-repair.ts:51-495` (entry 52-496) | M/A/E | machine exists; not already pending; cash >= labour quote |
| `repair_machine vendor=yard` | same handler | M/A/E | + employed, rested, uninjured worker with skill >= 0.5 (or owner), stocked `spare-parts` lot |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | `manage_shop` schema lacks `machineId`, so `open` cannot be addressed to a machine by a schema-conforming provider | **fail** (MSH-13) | `mutationToolArgKeys`, `registry/shop.ts:71-90` | source-verified |
| Reachable | parts and bay gates return specific codes (`INSUFFICIENT_INVENTORY`, `CAPACITY_EXCEEDED`, `INSUFFICIENT_FUNDS`) | pass | `openRepairJob` (`302-331`) | source-verified |
| Executed | open consumes one part, posts the quote, marks `outOfService` with `readyTick` and a job record | pass | `openRepairJob` (`332-403`) | source-verified |
| Executed | complete applies the real condition gain through `repairMachine` | pass | `completeRepairJob` (`423-438`), `machinery.ts:501-510` | source-verified |
| Effective | quote basis is the stable full-condition value | pass as written, but inconsistent with the direct repair basis (MSH-16) | `repairQuoteCents(fullConditionValueCents(machine), ...)` (`325-328`) | source-verified |
| Effective | downtime is enforced | partial - `readyTick` auto-clears `outOfService` before the gain is applied; the open job then still holds bay hours | `completeReadyRepairs` (`1071-1144`), `completeRepairJob` | source-verified |
| Effective | completion is idempotent | pass (`ALREADY_CONTAINED`) | `completeRepairJob` (`416`) | source-verified |
| Effective | one job per machine / no overlap with other downtime authorities | **fail** (MSH-17) | `openRepairJob` has no such guard | source-verified |
| Recoverable | paused orders resume after the repair | **fail** for the shop path (MSH-18); pass for `repair_machine` | `pausedWorkOrderIdsForMachine` (`1239-1253`) used only in `machinery-repair.ts:301-316` | source-verified |
| Settled | shop quote posts once at open; `repair_machine` posts a once-keyed balanced entry (parts + labour = repairs debit) | pass | `pay` (`134-153`), `postOnceKeyedLedgerEntry` (`413-446`) | source-verified |
| Durable | job records are never pruned; the invariant caps `shop.jobs` at 12 lifetime | **fail** (MSH-14) | `invariants-extra.ts:1192`, `openRepairJob` (`302-304`) | source-verified |

## Trace - shop job

1. **Handler.** Reads `machineId`, validates `partId in SHOP_PARTS`, calls `openRepairJob(state, machineId, partId, clock)` (`registry/shop.ts:71-90`).
2. **Engine.** `openRepairJob` finds the machine, caps open jobs at `MAX_REPAIR_JOBS` (12), requires `bookedHours + 4 <= bayHours`, requires `onHandParts(partId) >= 1`, computes `appliedGain = min(20, max(0, 100 - condition))`, prices with `repairQuoteCents(fullConditionValueCents(machine), appliedGain, false)`, refuses short cash, decrements the parts line, stamps `readyTick = ticks + days*4` (`repairDowntimeDays` with yard vendor and stocked parts is always 1 day for gain <= 20), and writes the job with id `JOB-<year>-<day>-<jobs.length>` (`shop.ts:289-404`; `machinery.ts:1047-1090`).
3. **Machine write.** `outOfService: true`, `readyTick`, `repairTimeDays`, `partsStatus: 'in_stock'`, `workshopJobId`. No `repairResumeWorkOrderIds`.
4. **Night/phase return.** `completeReadyRepairs` runs at every machinery tick and clears `outOfService` once `readyTick <= clock.ticks` (`machinery-system.ts:1071-1144`). This runs for shop jobs too, before `completeRepairJob` ever applies the gain.
5. **Complete.** Refuses early (`NOT_READY`) and duplicate (`ALREADY_CONTAINED`), marks the job complete, and applies `repairMachine(machine, job.conditionGain, 0)`; for a service-kind job it also resets the hour and km clocks (`shop.ts:407-447`).
6. **Ledger/NAV.** Cash is charged once at open (`repairs`/`cash`). Completion posts nothing and increases machinery NAV through `withRecomputedResale` (`machinery.ts:594-607`), which is scored at `scoring.ts:814-817`.

## Trace - direct repair

`repair_machine` resolves the vendor, worker and skill gates (`machinery-repair.ts:136-243`), consumes a `spare-parts` lot for yard repairs (`246-285`), builds one `MachineRepairQuote` (`machineRepairQuote`, `machinery.ts:1180-1229`), checks the once-key (`320-332`), checks cash against `labourCents` (`340-349`), captures paused operator orders (`301-316`), marks the machine `outOfService` with `readyTick` and `repairResumeWorkOrderIds`, and posts `repairs` debit `totalCents` / `cash` credit `labourCents` / `inventory` credit `partsCents` (`367-460`). `assertStateInvariants` runs before the result is returned (`461`).

## Arithmetic (source-derived, not runtime) - MSH-16

`dealerRepairQuoteCents` prices `resaleValueAtCondition(machine, condition) = fullConditionValueCents * condition / 100` (`machinery.ts:541-553,1098-1108`), i.e. **no resale haircut and no hours/age depreciation**. The NAV restored by the same repair is `repairValueGainCents`, the difference of `realisticResaleValueCents` values, which do include the 0.25 haircut, engine-hour wear and age (`machinery.ts:618-633,1119-1132`; `transaction-friction.ts#appraisalResaleCents:127-142`).

- At condition `c`, cost share of `V` is `c/100 * gain/100`; NAV gain share is about `0.75 * (1 - wear - aging) * gain/100` (<= `0.75 * gain/100`).
- For any `c < 75` (and low hours) NAV gain exceeds cost. At `c = 20`, gain 80: cost `0.16 V`, NAV gain up to `0.6 V`.
- At `c = 0`, `resaleValueAtCondition = 0` so `repairQuoteCents` floors at **1 cent** (`machinery.ts:1083-1086`), yet `repairMachine` restores the machine to condition 100 and full NAV. Condition 0 is reachable through wear (`applyMachineWear`, `301-331`), fire (`applyMachineFireDamage`, `2574-2594`) and cold exposure (`machinery-system.ts:2640-2704`).

The handler discloses both bases (`chargedQuoteBasis: 'current_resale'`, `publishedQuoteBasis: 'full_condition'`, `machinery-repair.ts:465-482`), so this is a known dual-basis design, but the charge basis being below the NAV basis makes repair a value mint rather than a cost.

## Findings

- **MSH-16 (Critical)** - repair charge basis is below the NAV-gain basis; at condition 0 a 1-cent repair restores full value.
- **MSH-17 (Medium)** - overlapping jobs: no guard against a second open job or an existing out-of-service state; `readyTick` is overwritten (shortening a breakdown/fire downtime) and completion clears `outOfService` without checking other open jobs or the machine's current `workshopJobId`.
- **MSH-18 (Medium)** - the shop path never captures or resumes paused operator orders, unlike `repair_machine`.
- **MSH-14 (High)** - completed jobs stay in `shop.jobs`; after 12 lifetime jobs the invariant rejects the 13th and the shop cannot be used again.
- **MSH-13 (High)** - `open` cannot be addressed to a machine through the provider schema.
