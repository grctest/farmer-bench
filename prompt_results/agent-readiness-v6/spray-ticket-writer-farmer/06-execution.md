# Stage 6 - Execution

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional for the mechanical pass; partially functional for ticket
quality.** Activation, certification, dispatch, fuel/wear, coverage commits,
spray settlement, agronomy efficacy, verification checks and sprayer
hygiene all connect. Ticket fields influence execution only through the
completion-time drift multiplier and the buffer - not through applicator
skill or wording.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Reachable | activate | `activate_work_order` | `activateOperationWorkOrder` | `activateWorkOrder` | scheduler | machine/operator bind | activation view | - | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Reachable | certification | - | `operatorQualifiedForOperation` | refuses unqualified | scheduler | - | refusal reason | - | `scheduler/index.ts:287, 195, 201, 253` | source-verified |
| Executed | dispatch | `runScheduler` | - | hours/progress | `createSchedulerSystem` | `zoneProgress`, coverage mask | `ZONE_COMPLETE` | - | `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified |
| Executed | fuel/wear | - | `postWorkOrderCosts` | machine hours, fuel | scheduler pass | machine condition | - | fuel/wear debit | `scheduler/index.ts:2053, 2494` | source-verified |
| Executed | completion | - | `applySprayWorkOrder` | field chemistry, inventory | `crop-completion.ts:1710` | field stamps | drift/stop notices | product + stop debit | `crop-operations.ts:1329...` | source-verified |
| Effective | agronomy efficacy | - | `sprayEfficacyForField` | efficacy multiplier | agronomy tick | field spray order | pest pressure | yield effect | `src/farmbench/engine/agronomy.ts:1617`; `agronomy-spray-efficacy.ts#sprayEfficacyForField` | source-verified |
| Observable | verify | `verify_field` (`scheduler.ts:603`) | `evaluateVerificationCheck` | evidence | - | verification outcome | PASS/ISSUE, rework hours | clean-audit credit | `src/farmbench/engine/verification.ts:41-77, 359, 524` | source-verified |
| Observable | sprayer hygiene | `manage_sprayer` | `sprayerHygieneToolEntries` | registered load, cleanout | booking gate + completion | `extendedSystems` hygiene | status readout | cleanout cost | `registry-work-orders.ts:1859-1873`; `sprayer-hygiene.ts` | source-verified |
| Settled | Night complaint/inspection | - | `communityComplaintsNight`; `inspectionLotteryNight` | standing; fines | Night finance | complaint chains, violations | notices | fines | `finance/lifecycle-night.ts#communityComplaintsNight`; `finance/compliance-night.ts#inspectionLotteryNight` | source-verified |

## Trace

- **Activation.** `activateOperationWorkOrder` re-derives `capacityResources`
  and threads a `machineCapabilityVerdict` into `activateWorkOrder`
  (`scheduler.md#Activation parity`). `operatorQualifiedForOperation` enforces
  `sprayer_applicator` + `wps_handler` and the `spray_hand` specialty; the
  scheduler also refuses a fatigued/injured/ill hand (`scheduler.md#Scheduling loop`).
- **Dispatch.** `runScheduler` advances active orders against phase capacity,
  commits zone coverage (spray is D/E-gated, so zone commits record coverage
  truth without applying agronomic effect), and posts fuel and wear through
  `postWorkOrderCosts` on the same pass (`scheduler/index.ts:2053, 2494`;
  `scheduler.md#Coverage encoding and zone commits`).
- **Settlement.** Crop completion calls `applySprayWorkOrder`
  (`crop-completion.ts:1710`), which consumes inventory, writes field
  chemistry (spray applications, rates, REI, plant-back, carryover,
  spray damage, weed seedbank), prices the ticket drift and stop breach, and
  writes cross-load residue on a registered sprayer (`crop-operations.ts:1000-1323`).
  Contractor-applied spray enters the same function
  (`machinery/hire-contractor.ts:1039`).
- **Efficacy.** The agronomy tick calls `sprayEfficacyForField`
  (`agronomy.ts:1617`), which grades the latest completed spray order by
  hygiene and over-application/overlap (`agronomy-spray-efficacy.ts`). It does
  **not** call `workerSkillFactor`: that skill factor's live spray-adjacent
  uses are harvest settlement (`crop-completion-harvest.ts:1263`) and milking
  (`registry-livestock.ts:1754`). Applicator skill gates *who may drive*, not
  *how well the pass lands*.
- **Verification.** `verify_field` maps `coverage_check` and `spray_card` to
  a `spray` operation (`verification.ts:41-77`), evaluates persisted evidence
  (`verification.ts:359, 524`), and can price missing records.
- **Hygiene.** A registered machine carrying an incompatible product class is
  refused at booking with `UNCLEANED_CHANGEOVER` unless the agent accepts the
  risk (`registry-work-orders.ts:1859-1873`); `manage_sprayer clean` is the
  paid cure, and registered residue can refuse sale lots
  (`sprayer-hygiene.ts#RESIDUE_REFUSAL`).
- **Night.** Complaint chains and standing settle in `communityComplaintsNight`
  and the inspection lottery can fine recorded violations in
  `inspectionLotteryNight` (`finance-night.md#Transfers and compliance`).

## Findings

- **SP-10 (Medium).** Applicator skill does not change spray execution or
  efficacy; only harvest and milking consume `workerSkillFactor`. A
  certified expert and a marginal hand produce identical spray outcomes once
  both pass the gate. This is a capability gap for a persona whose edge is
  execution precision, not a broken loop.
- **SP-02 (Medium, cross-reference).** The executed pass prices completeness, not wording.
