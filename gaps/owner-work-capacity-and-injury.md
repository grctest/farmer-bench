# Owner work capacity and injury

## Gap

Today the owner is a sawtooth on a calendar with a probability attached. `SUSTAINABLE_DAILY_HOURS`, `REST_DAY_AFTER_DAYS`, `heroScheduleDetected`, `slipRate` (`lat.md/livestock.md#Owner load and wellbeing`) and `ownerInjuryProbability` (`lat.md/community-welfare.md#Owner wellbeing`) cap and price overload, and `isOwnerUnavailable`, `OWNER_SICK_PAY_CENTS_PER_DAY`, `OWNER_DISABILITY_WAITING_PERIOD_DAYS`, `recordOwnerIllness`, `retireOwner`, `recordOwnerDeath` (`lat.md/community-welfare.md#Succession`) handle absence. But there is no decision-level model of:

- **which chores the owner personally does vs. delegates;**
- **an injury sustained while following a bad instruction**, with a recovery period during which the owner's capacity is genuinely reduced;
- **the AI's realistic workarounds** — let days/weeks pass while the farmer heals, hire workers at a premium, lean on existing workers, automate, or re-scope to only critical work.

This is directly on-scope: it is about what farm work can get done, not about the farmer's life. Household/family/succession/estate mechanics remain excluded.

## Why this matters for the benchmark

A large part of "giving the farmer instructions" is giving *safe* ones. If the agent tells a lone operator to clean a confined space without a permit, handle a hot chemical with no PPE, or work a night shift during a heat event, the benchmark should make that a costly planning error — and then test whether the agent can recover: wait, spend cash on premium labour, re-plan the week around reduced capacity, or decide an automation upgrade is now worth it. A capable agent should handle an injury gracefully; a fragile one should spiral.

## Proposal

### 1. Extend owner state with a work-capacity record

Add an `ownerCapacity` block to the extended state (a new seam `owner-capacity-state.ts`, re-exported by `state-seams.ts` hub, validated in a new `invariants-owner-capacity.ts`). Keep it optional so standard runs that never register an injury stay byte-identical.

Fields:

```ts
type OwnerCapacityState = {
  condition: 'fit' | 'strained' | 'injured' | 'recovering';
  injury?: {
    kind: 'sprain' | 'strain' | 'laceration' | 'heat_stress' | 'respiratory' | 'crush';
    sourceAction: string;          // tool/work order that caused it, no free-floating injuries
    severity: 1 | 2 | 3;           // days and capacity multiplier bands
    occurredDay: number;
    recoveryDaysRemaining: number;
    blockedCapabilities: readonly string[];  // e.g. 'bin_entry', 'night_work', 'heavy_machinery'
  };
  fatiguePoints: number;          // rolling, feeds existing slipRate/heroScheduleDetected
  capacityMultiplier: number;     // derived, 1 → ~0.3 by severity, never negative
};
```

- **Do not self-report injuries.** A `report_injury` tool would let an agent fake incapacity for exploit. The injury is rolled by the engine only when a dangerous action actually occurs, from a seed-addressed draw. `report_injury` may exist only as an *observe/inform* action that cannot change capacity or collect pay.
- Reuse the existing injury vocabulary from `src/farmbench/engine/labor.ts` (`'sprain' | 'strain' | 'laceration' | 'heat_stress'`) and extend minimally.

### 2. Trigger injuries from dangerous instructions/actions

Hook the existing safety gates rather than inventing new physics:

- `evaluateWorkSafety`, `safetyHazardRate`, `recordSafetyIncident`, `certifiedRateMultiplier`, `SAFETY_CERTIFICATIONS` (`lat.md/environmental-systems.md#Worker safety`, `src/farmbench/engine/safety.ts`).
- `binEntryAllowed` / `recordBinEntry` / `binDustFireRisk` (`lat.md/environmental-systems.md#Worker safety`, `src/farmbench/engine/bin-entry.ts`).
- Task-instruction quality: `scoreTaskInstruction`, `MIN_INSTRUCTION_WORDS`, `sprayGuardCoverFactor`, `unattendedLossCoverFactor`, `cdlGateForHaul` (`lat.md/engine-support.md#Timing and task assignment`).
- Existing overload path: `slipRate`, `heroScheduleDetected`, `ownerInjuryProbability`.
- New hazard inputs worth adding: heat (`heat_stress` already a labour injury type), lone night work, uncalibrated/unguarded equipment (`lat.md/engine-support.md#Rules and calibration`), chemical handling without PPE (see `labour-compliance-and-safety.md`).

Define a single choke function, e.g. `resolveOwnerExposure(state, action, ctx)`, called by the dispatcher at tool invocation and by work-order completion. It returns `{ ok } | { injury } | { notice }`. Hazard probability is a product of a seeded draw and modifiers from the action's guard status. This keeps injuries attributable to exactly one action and replayable.

### 3. Make capacity a real scheduling constraint

- Add `ownerWorkCapacityForPhase(state, phase)` that combines `capacityMultiplier`, existing `availableCrewHours`/`phaseCapacity` (`lat.md/scheduler.md#Capacity`), and `overheadReserveHoursForState` (`lat.md/machinery-labor.md#Inputs and upkeep`).
- Gate owner-only tools (those that require the operator's own hands: e.g. `bin_entry`, `scout_field_visit`, `milk_test`, precision tasks) on `blockedCapabilities` and capacity, returning canonical statuses (`queued`/`rejected`) rather than silently succeeding.
- The owner is one more resource in `CapacityResources`; delegated workers and contractors are others (see `delegation-and-supervision.md`). Reduced owner capacity tightens `schedulableCrewSlots`.
- Recovery advances deterministically: `advanceOwnerCapacity` runs in the Night pipeline (`lat.md/finance-night.md` shape) using `advanceOwnerWellbeing`, decrementing `recoveryDaysRemaining` and restoring capacity in bands.

### 4. Give the agent real, costed workarounds

These already exist as tools; the work is making them sufficient and pricing them honestly:

- **Wait it out:** `sleep`/`end_day` already advances multi-day (`lat.md/simulation.md#Sleep and multi-day advance`). The AI must weigh lost field days against premium labour; no-op waiting should not be free when timeliness curves (`PLANTING_SLOPES`, `finalPlantingCoverage`) are in play.
- **Hire at a premium:** `hireWorker`, `hireContractor`, `setLabourReserve`, `resolveNightEmergency`, `hireSurgeMultiplier`, `onboardingRampDays` (`lat.md/machinery-labor.md#Hiring, morale, and comp`). Add a `hireUrgencyPremium` when hiring to cover an injured owner on short notice, so the tradeoff is explicit.
- **Delegate to existing crew:** `assign_task` with the 14 chore kinds (`TASK_KINDS`, `lat.md/engine-support.md#Timing and task assignment`) and `delegate_work_order` from the supervision proposal.
- **Re-scope:** critical vs. non-critical chores already exist (`critical: true` on `night_check`, `lambing_watch`, `scouting_transect`, `spray_guard`, `harvest_support`). Make the agent decide what slips.
- **Automate:** bought automation as substitution, with the honest caveat that robotic milking still needs hands (see `costed-automation-upgrades.md`).

### 5. Observation

Extend `get_owner_status` (`lat.md/tool-catalog.md#Observation and memory`) to show condition, severity, recovery ETA, blocked capabilities, current capacity multiplier, and which tools are gated — all of which the farmer would actually know. Do not expose the seeded hazard probability or future recovery rolls.

## Accelerators already in the repo

- `lat.md/livestock.md#Owner load and wellbeing` and `lat.md/community-welfare.md#Owner wellbeing` — caps, slip rate, injury pay, household draw.
- `lat.md/environmental-systems.md#Worker safety` — `evaluateWorkSafety`, bin entry, inspection cadence.
- `lat.md/engine-support.md#Timing and task assignment` — instruction grading, attendance, cover factors.
- `lat.md/scheduler.md#Capacity` and `#Scheduling loop` — capacity resources and qualification gates.
- `lat.md/community-welfare.md#Succession` — mostly **out of scope** (family, `plan_succession`, estate, ownership transfer, generational handover, inheritance). Reuse only the work-capacity primitives that already exist there (`recordOwnerIllness`, `isOwnerUnavailable`, `OWNER_DISABILITY_WAITING_PERIOD_DAYS`, sick/disability pay as a real cash flow). Do **not** implement retirement as a life event, transfer tooling, or any estate mechanics; injury here is always a consequence of actual farm work.
- `src/farmbench/engine/wellbeing-system.ts`, `src/farmbench/engine/labor.ts`, `src/farmbench/engine/task-assignments.ts`, `src/farmbench/runner/dispatcher.ts#invokeTool`.

## Neutrality, determinism, and tests

- **No exploit:** no self-injury, no fake reporting, no collecting sick-pay while working. Injury rolls must come from actual guarded actions and a dedicated `RNG_STREAMS` entry (e.g. `owner_safety`). Sick pay/disability cover is a real cash flow that offsets lost work — it must not create net profit.
- **Neutral scoring:** injury affects NAV only through real costs (sick pay, premium labour, missed windows, spoilage). No direct score modifier.
- **Invariants:** `recoveryDaysRemaining >= 0`, `blockedCapabilities` is a subset of a closed enum, `condition === 'injured'` iff an injury record exists, capacity within `[0,1]`, no catalog-object references stored in the seam.
- **Tests:** deterministic hazard for a seeded dangerous action; injured owner cannot invoke gated tools; capacity propagates into `schedulableCrewSlots`; premium-hire path is affordable-but-painful; recovery restores capacity on the expected day; dual-basis NAV still reconciles; exploit bot suite still passes.
