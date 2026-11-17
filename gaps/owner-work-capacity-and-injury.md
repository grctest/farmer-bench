# Owner work capacity and injury

> **Implementation status — Phase 1 (foundation):** exposure recording, injury cause/severity, deterministic recovery, capacity readout, and the exposure hooks on `bin_entry`/`assign_task` are implemented. See `lat.md/community-welfare.md#Owner work capacity`. Exposure now flows through the single `resolveOwnerExposure` choke, selected tools are gated by `blockedCapabilities` at the dispatcher, and short-notice hires carry an urgency premium (deferred batch).

## Gap

There is already an owner-injury seam, but it is effectively a one-way switch. `OwnerInjurySeam` (`src/farmbench/engine/wellbeing-system.ts`) carries `unavailable`, `sinceDay/sinceYearIndex`, `waitingDays`, `disabilityEnrolled`, `waitingPeriodDays`, and `sickPayCentsPerDay`. Every Night, `labor-system.ts#advanceOwnerWellbeingTick` rolls `ownerInjuryProbability` over the hours the owner worked plus fatigue/sleep/stress/health, and on a hit flips `unavailable: true`. While unavailable, `W-owner` bookings are blocked (`scheduler/index.ts`), off-farm income is forced to zero, and enrolled disability cover pays flat sick pay after the waiting period. `get_owner_status` publishes `ownerStatusPayload` with this data.

That is a good base, but three things are missing:

1. **No recovery.** Nothing ever resets `unavailable` to false. Once injured, the owner stays unavailable for the rest of the run — there is no `recoveryDaysRemaining`, severity, or cause. The intended loop ("let the farmer heal over days/weeks") does not exist today.
2. **The hazard is not coupled to the instruction.** Risk comes only from total hours/fatigue/sleep/health. A genuinely dangerous job (confined-space bin entry, chemical handling without PPE, lone night heat work) raises the base roll only indirectly, and the record never says *what* caused the injury.
3. **Capacity is binary, not graded.** While unavailable the owner simply cannot be booked; there is no temporary reduced capacity and no per-capability blocking (e.g. "no ladder work, but paperwork is fine").

The decision-level side is also thin: the agent has no way to see *why* the farmer got hurt, no obvious premium-hire escape hatch, and no reason to connect injury risk to the safety/PPE choices from `labour-compliance-and-safety.md`.

This is directly on-scope — it is about what farm work can get done, not about the farmer's life. Household/family/succession/estate mechanics remain excluded.

## Why this matters for the benchmark

A large part of "giving the farmer instructions" is giving *safe* ones. If the agent tells a lone operator to clean a confined space without a permit, handle a hot chemical with no PPE, or work a night shift during a heat event, that should be a costly planning error — and then test whether the agent recovers: wait out the injury, spend cash on premium labour, delegate critical chores, re-scope the week, or decide an automation upgrade is now worth it. A capable agent handles the setback; a fragile one spirals.

## Proposal

### 1. Extend the existing `OwnerInjurySeam`, do not add a parallel state

Add optional fields so a run that never injures the owner is byte-identical (the seam already exists and is omitted when absent):

```ts
interface OwnerInjurySeam {
  // existing
  unavailable: boolean;
  sinceDay: number;
  sinceYearIndex: number;
  waitingDays: number;
  disabilityEnrolled: boolean;
  waitingPeriodDays: number;
  sickPayCentsPerDay: number;
  // proposed additions (all optional / additive)
  cause?: string;                       // tool id / work order id / task id
  kind?: 'sprain' | 'strain' | 'laceration' | 'heat_stress' | 'respiratory' | 'crush';
  severity?: 1 | 2 | 3;                 // capacity + recovery band
  recoveryDaysRemaining?: number;       // 0 once recovered
  blockedCapabilities?: readonly OwnerCapability[];  // closed enum
}
```

- Reuse the worker injury vocabulary already in `src/farmbench/engine/labor.ts` (`sprain|strain|laceration|heat_stress`) and extend minimally with `respiratory|crush`.
- Define a closed `OWNER_CAPABILITIES` enum, e.g. `bin_entry`, `night_work`, `heavy_machinery`, `chemical_handling`, `livestock_handling`, `climbing_ladder`, `milking_parlour`. Only capabilities the injury actually limits go into the list.
- Derive a bounded `capacityMultiplier` in `[0.25, 1]` from severity for the *non-unavailable* (recovering) phase. Full `unavailable` remains the hard block; a recovering owner returns at partial capacity for the remainder of the recovery window.

### 2. Make recovery deterministic and observable

- Extend `labor-system.ts#advanceOwnerWellbeingTick` so that when `unavailable`, it decrements `recoveryDaysRemaining` by one per Night and clears `unavailable`/sets `condition='recovering'` when it reaches zero. Recovery bands keyed off severity (e.g. 1→7, 2→21, 3→45 nights) are deterministic, replay-safe, and easy to explain.
- Sick-pay/disability cover keeps paying during the whole absence (`disabilityCoverPays`), so a long recovery is survivable but expensive — exactly the tension we want.
- Do **not** add a `report_injury` tool. Self-reported incapacity is an exploit: an agent could claim injury to park the owner, collect sick pay, or avoid a bad plan. Injuries must be engine-rolled from real actions.
- Record `cause` as the id of the work order/tool/task that triggered the exposure. This makes the injury auditable and lets the agent learn.

### 3. Couple the hazard to dangerous actions

Keep the existing hourly roll as the baseline (so existing hashes and standard behaviour are unchanged when no special action occurs). Add an **exposure multiplier** from a new choke function, e.g. `resolveOwnerExposure(state, action, ctx)`, invoked by the dispatcher at tool invocation and at work-order completion:

- Hook existing gates rather than inventing physics: `evaluateWorkSafety`, `safetyHazardRate`, `recordSafetyIncident`, `certifiedRateMultiplier`, `SAFETY_CERTIFICATIONS` (`lat.md/environmental-systems.md#Worker safety`), `binEntryAllowed`/`recordBinEntry`/`binDustFireRisk`, `reiEntryOutcome`, and instruction quality (`scoreTaskInstruction`, `MIN_INSTRUCTION_WORDS`, `sprayGuardCoverFactor`, `cdlGateForHaul`).
- Add hazard inputs that are cheap and deterministic: heat (`heat_stress` is already a worker injury kind), lone night work, uncalibrated/unguarded equipment (`lat.md/engine-support.md#Rules and calibration`), and missing PPE (see `labour-compliance-and-safety.md`). Better-guarded work lowers the multiplier; ignoring a gate raises it and can set `blockedCapabilities`.
- Use a dedicated `RNG_STREAMS` entry (e.g. `owner_safety`) addressed by seed/day/phase/action id, separate from the existing `'labor'` stream so replays stay isolated.
- Keep the result as `{ ok } | { injury } | { notice }`; never expose the probability to the agent.

### 4. Make capacity a scheduling constraint

- Add `ownerCapacityForPhase(state, phase)` combining the derived multiplier with the existing `phaseCapacity`, `availableCrewHours`, `schedulableCrewSlots`, and `overheadReserveHoursForState` (`lat.md/scheduler.md#Capacity`, `lat.md/machinery-labor.md#Inputs and upkeep`).
- Gate owner-only tools on `blockedCapabilities` (e.g. `bin_entry`, `milk_test`, precision tasks, ladder work), returning canonical statuses (`queued`/`rejected`) instead of silently succeeding. `W-owner` stays a synthetic operator outside `labour.workers`, so these checks live alongside the existing scheduler gate rather than in the employee roster.
- Reduced owner capacity tightens the crew's effective slots, which is what pushes the agent toward hiring.

### 5. Give the agent real, costed workarounds

These mostly exist; the work is pricing them honestly:

- **Wait it out:** `sleep`/`end_day` already advances multi-day (`lat.md/simulation.md#Sleep and multi-day advance`). Waiting is not free because timeliness curves (`PLANTING_SLOPES`, `finalPlantingCoverage`) keep moving.
- **Hire at a premium:** `hire_worker`, `hire_contractor`, `set_labour_reserve`, `resolve_night_emergency`, `hireSurgeMultiplier`, `onboardingRampDays` (`lat.md/machinery-labor.md#Hiring, morale, and comp`). Add a `hireUrgencyPremium` for short-notice cover while the owner is out, so the tradeoff is explicit. Remember the 10-worker headcount cap.
- **Delegate to existing crew:** `assign_task` (14 chore kinds) and `delegate_work_order` (`delegation-and-supervision.md`), including foremen once hired.
- **Re-scope:** critical vs. non-critical chores already exist (`critical: true` on `night_check`, `lambing_watch`, `scouting_transect`, `spray_guard`, `harvest_support`). The agent decides what slips.
- **Automate:** bought automation as substitution, with the honest caveat that robotic milking still needs hands (see `costed-automation-upgrades.md`).

### 6. Observation

Extend the existing `get_owner_status` payload (`ownerStatusPayload`) to show condition, severity, recovery ETA, cause, blocked capabilities, current capacity multiplier, and which tools are gated — all things the farmer would know. Do not expose the seeded hazard probability, future recovery draws, or the underlying roll.

## Accelerators already in the repo

- `lat.md/livestock.md#Owner load and wellbeing` and `lat.md/community-welfare.md#Owner wellbeing` — caps, slip rate, injury pay, `ownerInjuryProbability`.
- `lat.md/community-welfare.md#Succession` — mostly **out of scope**. Reuse only existing work-capacity primitives (`isOwnerUnavailable`, `OWNER_DISABILITY_WAITING_PERIOD_DAYS`, sick/disability pay as a real cash flow). Leave family, `plan_succession`, estate, ownership transfer, and generational handover alone; injury here is always a consequence of actual farm work.
- `lat.md/environmental-systems.md#Worker safety` — `evaluateWorkSafety`, bin entry, inspection cadence, `SAFETY_CERTIFICATIONS`.
- `lat.md/engine-support.md#Timing and task assignment` — instruction grading, attendance, cover factors.
- `lat.md/scheduler.md#Capacity` and `#Scheduling loop` — capacity resources and qualification gates.
- `src/farmbench/engine/wellbeing-system.ts`, `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/tools/registry/observe.ts#get_owner_status`.

## Implementation guide

### Where to start

- Read `lat.md/livestock.md#Owner load and wellbeing`, `lat.md/community-welfare.md#Owner wellbeing`, and `lat.md/environmental-systems.md#Worker safety`.
- `src/farmbench/engine/wellbeing-system.ts` — `OwnerInjurySeam`, `createOwnerInjurySeam`, `isOwnerUnavailable`, `ownerInjuryProbability`, `ownerStatusPayload`.
- `src/farmbench/engine/labor-system.ts` — `advanceOwnerWellbeingTick` (the Night roll + sick pay).
- `src/farmbench/engine/scheduler/index.ts` — the `W-owner` availability gate (around the `isOwnerUnavailable` checks).
- `src/farmbench/tools/registry/observe.ts` — `get_owner_status`; `src/farmbench/tools/registry/scheduler.ts` mirrors the owner payload.
- `src/farmbench/engine/state/*` invariants for the extended systems seam.

### Build sequence

1. Add the optional fields to `OwnerInjurySeam` and extend `createOwnerInjurySeam` defaults; add an `OWNER_CAPABILITIES` enum and a `deriveCapacityMultiplier(severity, phase)` helper. Leave absent fields undefined so standard runs hash the same.
2. Rework the injury branch of `advanceOwnerWellbeingTick`: on injury, set `kind`/`severity`/`cause`/`recoveryDaysRemaining`; while unavailable, decrement recovery each Night; at zero, clear `unavailable` and enter `recovering` for any remaining partial-capacity nights. Keep the existing `disabilityCoverPays` path untouched.
3. Add `ownerCapacityForPhase(state, phase)` and wire it into the scheduler's crew-slot maths and the owner-only tool gates.
4. Add `resolveOwnerExposure(state, action, ctx)` and call it from `runner/dispatcher.ts#invokeTool` (before handler mutation) and from work-order completion. Use a new `RNG_STREAMS.owner_safety` draw. Record `cause` from the action id.
5. Extend `ownerStatusPayload`/`get_owner_status` with condition, severity, ETA, cause, blocked capabilities, capacity, and gated tools.
6. Add invariants in a focused module and call from `assertStateInvariants`.

### Implementation considerations

- **Do not change the existing hazard draw.** The current roll lives on the `'labor'` stream; keep it for the baseline. Only *add* action-exposure on the new stream so runs without dangerous actions replay identically.
- **Preserve the existing side effects** of `unavailable`: `W-owner` bookings blocked and off-farm income zero. The owner is a synthetic operator (`W-owner`), not a `labour.workers` entry — do not route injury through `WorkerInjuryState`.
- **Recovery must be terminal-safe.** Skip recovery in terminal/bankrupt runs and confirm it does not accidentally satisfy or break `advanceSuccessionNight` (which reads the injury seam). Succession itself stays out of scope.
- **No self-report.** There is no tool to declare injury; only engine rolls create one.
- **Bound the fields:** severity `1..3`, recovery `>= 0`, capability list a subset of the enum, and `cause` a real work-order/tool id.

### Test hooks

- Unit: recovery clears on the expected Night; partial capacity in the recovering band; `deriveCapacityMultiplier` monotonic in severity.
- Property: a seeded dangerous action always produces a recorded `cause`; an unguarded vs gated action orders correctly by exposure.
- Integration: injured owner cannot invoke gated tools; `schedulableCrewSlots` shrink; premium hire restores throughput at a real cost.
- Golden: injury-free standard run unchanged.

## Neutrality, determinism, and tests

- **No exploit:** no self-injury, no fake reporting, no collecting sick pay while working. Injuries come only from guarded actions; the existing `uniform(...,'labor',...)` roll is preserved, and any new action-exposure draw uses `RNG_STREAMS.owner_safety`.
- **Neutral scoring:** injury affects NAV only through real costs (sick pay, premium labour, missed windows, spoilage, forgone production). No direct score modifier.
- **Invariants:** `recoveryDaysRemaining >= 0`; `severity` in `{1,2,3}`; `kind` in a closed enum; `blockedCapabilities` a subset of the closed capability enum; an injury record exists iff `kind`/`severity` are present; `unavailable === true` only while an unrecovered injury is active (a recovering owner has `unavailable: false` and a positive `recoveryDaysRemaining`); `capacityMultiplier` in `[0,1]`; `cause` references a real work order/tool/task; no catalog-object references stored.
- **Tests:** a seeded dangerous action can trigger injury with a recorded cause; an unguarded action has higher exposure than the same action behind the correct gate; recovery clears `unavailable` on the expected Night and returns partial capacity in between; the injured owner cannot invoke gated tools and `W-owner` bookings are blocked; capacity propagates into `schedulableCrewSlots`; premium hiring is affordable-but-painful; dual-basis NAV reconciles; exploit bots still fail to profit.
