# Findings and fixes — incapacitated owner with hired cover

Severity-ranked, with exact file/symbol-level **proposed** fixes in prose. No source, rule, golden, fixture, or `lat.md` file was modified. Every "measured" claim below comes from the seed-1 probes in `/tmp/opencode/incapacitated-owner-hired-cover-farmer/` (`probe1.ts`–`probe5.ts`), run through `createRun({seed:'1'})` → `createSession` → `invokeTool` → `end_phase`/`end_day`. No live model provider was used.

## Ranked findings

| # | ID | Severity | Finding | Status in agent-readiness-v2 |
|---|----|----------|---------|------------------------------|
| 1 | IO-1 | **Critical** | Convalescent recovery stalls; owner capability block is permanent | **New** (closest: solo-diy S3/S6) |
| 2 | IO-2 | **High** | Hazardous field/livestock work never records owner exposure | solo-diy **S2**, still-open |
| 3 | IO-3 | **High** | 21-day stale-pause cancel destroys owner orders during injury | solo-diy **S6**, still-open |
| 4 | IO-4 | **High** | A severity-3 injury blocks only one capability, not the full owner-only set | Partial overlap with solo-diy **S1** (capability map) |
| 5 | IO-5 | **Medium** | Convalescent `capacityMultiplier` is display-only; observation uses a binary labor factor | solo-diy **S3** / **S8**, still-open |
| 6 | IO-6 | **Medium** | `expectedRecoveryDay` computed from severity, not remaining, and points to a day that never unlocks | **New** |
| 7 | IO-7 | **Medium** | Argument validation runs before the owner-capability gate, hiding the advertised lock and alternatives | **New** |
| 8 | IO-8 | **Medium** | Owner view only exists when a seam is present; `readiness` has no owner-capacity line; `crewHint` nudges hire | solo-diy **S8**, still-open |
| 9 | IO-9 | **Low** | `night_work` and `heat_work` capabilities have no tool mapping | solo-diy **S1** (noted there) |
| 10 | IO-10 | **Info / needs runtime confirmation** | Already-active orders do not recheck operator qualification when the owner is injured mid-operation | solo-diy **S7**, still-open |

---

### IO-1 — Critical: recovery stalls at `RECOVERY − IMMOBILE`; owner tools never unlock

**Evidence (measured):** after a rolled severity-2 injury, `recoveryDaysRemaining` fell 21→7 and froze at 7 through day 55; `harvest_field` still returned `OWNER_CAPABILITY_BLOCKED` after 55 days. Severity 3 froze at 15 (`probe4.ts`). `expectedRecoveryDay` grew to 78 and never arrived.

**Root cause:** `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick:349-367` nests the decrement and `clearInjuryDetails` under `if (wasUnavailable && ownerInjury !== undefined)`. The moment `unavailable` becomes false at the end of the immobile band, the branch stops executing, so `recoveryDaysRemaining` never reaches 0 and `clearInjuryDetails` (`labor-system.ts:230-242`) is unreachable. `src/farmbench/engine/wellbeing-system.ts#ownerCapacityMultiplier:386` is likewise stuck mid-band.

**Proposed fix (prose):** in `advanceOwnerWellbeingTick`, move the recovery countdown out of the `wasUnavailable` branch and run it for any present `ownerInjury` seam whose `recoveryDaysRemaining > 0`, independently of `ownerLifecycle`. Derive `unavailable` from `remaining > OWNER_RECOVERY_DAYS[severity] − OWNER_IMMOBILE_DAYS[severity]` on every Night, and call `clearInjuryDetails` when `remaining === 0` so `blockedCapabilities` is emptied and `unavailable` is false. Keep the disability-sick-pay block keyed on `unavailable` (unchanged). Add an invariant in `src/farmbench/engine/state/invariants-extra.ts#assertOwnerWorkState` rejecting a convalescent seam with `unavailable: false` and a non-zero timer past its expected clear day. Add a regression test: injure at each severity, advance `OWNER_RECOVERY_DAYS[severity] + 2` nights, assert `ownerInjury` cleared (or `blockedCapabilities: []`) and the owner-only tool callable.

**agent-readiness-v2 relevance:** not recorded there. `solo-diy-farmer/findings-and-fixes.md` S3 covers the *display-only multiplier* and S6 the *stale cancel*, but neither identifies this permanent lock. This is the most important new finding of this audit.

---

### IO-2 — High: hazardous work never records exposure

**Evidence (measured):** all injuries in these probes required manual `appendOwnerExposure` injection. A fresh seed-1 farm calling `manage_livestock`, `bin_entry`, `hire_worker` produced `ownerExposure: undefined` (`probe5.ts` follow-up). Source trace: `resolveOwnerExposure` (`src/farmbench/engine/owner-exposure.ts#149`) is called only from `src/farmbench/tools/registry/operations.ts:517` and `src/farmbench/tools/registry/labor.ts:837`.

**Proposed fix (prose):** call `resolveOwnerExposure` at completion of `harvest_field`, `spray_field` and livestock-handling actions in `src/farmbench/tools/registry/field-work.ts` and `src/farmbench/tools/livestock/registry-livestock.ts`, with `kind` derived from the operation and `guarded` from PPE/certification/safety status. Import `OWNER_CAPABILITY_TOOLS` (`owner-exposure.ts:137`) so recording and blocking share one table, and thread the recorded `cause` through `labor-system.ts#advanceOwnerWellbeingTick`. Add a unit test that two unguarded `harvest_field` completions append two events and yield `severityBoost 2`.

**agent-readiness-v2 relevance:** `solo-diy-farmer/findings-and-fixes.md#High` **S2** and `stage-4-daily-life.md:15` — still-open in current source. Same fix proposed there.

---

### IO-3 — High: 21-day stale-pause cancel ignores owner injury

**Evidence (measured):** an owner `till` order paused on day 1 was `cancelled` after 22 days while the owner was still in a severity-2 injury (`probe2.ts` scenario B). `src/farmbench/engine/scheduler/index.ts:955-969` cancels every `paused_operator` order at `>= AUTO_CANCEL_PAUSED_DAYS` (21, `scheduler/carry-over.ts#20`) with no exception.

**Proposed fix (prose):** in `scheduler/index.ts:963-969`, skip stale cancellation when `isOwnerUnavailable(state.extendedSystems?.ownerInjury, state.extendedSystems?.ownerLifecycle)` and the order's `operatorId === 'W-owner'` (or its `pausedReason` names the owner); emit a `NOTICE-OWNER-INJURY-HOLD` and keep the machine binding. In `carry-over.ts`, add a `paused_owner_injury` status whose aging clock is suspended until `recoveryDaysRemaining === 0`, make `autoResumeDecision` return `OWNER_RECOVERING` with `expectedResumeDay`, and wire the Night scheduler to call it. Add `paused_owner_injury` to `isPaused` and to `Observation.workOrders`. Add `wake_when:'owner_fit'` to `end_phase`/`parseSleepRequest` clamped to the recovery length.

**agent-readiness-v2 relevance:** `solo-diy-farmer/findings-and-fixes.md#High` **S6** and `stage-5-rest-and-resume.md:17-30` — still-open; the current source and probe agree. Fixes there are directly reusable.

---

### IO-4 — High: a multi-exposure, severity-3 injury blocks only one capability

**Evidence (measured):** chemical + heavy-machinery exposures produced `severity 3`, `cause spray_field`, `blockedCapabilities ['chemical_handling']`; `spray_field` blocked but `harvest_field` reached `NO_CROP` and `bin_entry` reached `ENTRY_DENIED` (`probe2.ts` scenario C). `blockedCapabilitiesFor` (`labor-system.ts:194-211`) switches on a single kind.

**Proposed fix (prose):** in `advanceOwnerWellbeingTick`, build `blockedCapabilities` from **all** unguarded exposure kinds in the consumed events (map each kind through `blockedCapabilitiesFor` and union them), or, while `isOwnerUnavailable` is true, block every tool in `OWNER_CAPABILITY_TOOLS` regardless of the recorded kinds. Publish cause and all capability kinds in `ownerStatusPayload`. Add a test that a chemical + heavy injury blocks both `spray_field` and `harvest_field`.

**agent-readiness-v2 relevance:** `solo-diy-farmer/findings-and-fixes.md#Critical` **S1** notes the old four-tool map and that `night_work`/`heat_work` have no mapping; it does not call out the single-capability narrowing. Partial overlap.

---

### IO-5 — Medium: convalescent capacity is display-only

**Evidence (source + measured):** `ownerCapacityMultiplier` (`wellbeing-system.ts:386-396`) is referenced only by `ownerStatusPayload:460`; `buildObservation` computes a binary `laborFactor` (`observe.ts:916-919`) and the scheduler's productive-hours path uses fatigue slip only. `get_owner_status` showed `capacityMultiplier 0` while unavailable and `1` when fit, with no partial-band value affecting work.

**Proposed fix (prose):** thread `ownerStatusPayload().capacityMultiplier` into `runScheduler` productive hours (`scheduler/index.ts:381-383`) and into `availableCrewHours`/`phaseCapacity` (`scheduler/capacity.ts:164-197`); replace the binary `laborFactor` in `buildObservation` with the multiplier. Add a test that two identical states differing only in `recoveryDaysRemaining` produce different work-order progress per tick.

**agent-readiness-v2 relevance:** `solo-diy-farmer/findings-and-fixes.md#High` **S3** and **S8**, still-open; exact same root cause.

---

### IO-6 — Medium: `expectedRecoveryDay` is misleading

**Evidence (measured):** dispatcher data reported `expectedRecoveryDay: 78` at day ~57 for a severity-2 injury whose `recoveryDaysRemaining` was frozen at 7 (`probe4.ts`); earlier it reported `23` at day 2 for a 21-day recovery. Both values come from `clock.day + OWNER_RECOVERY_DAYS[severity]` (`dispatcher.ts:940-958`), not from the remaining counter.

**Proposed fix (prose):** compute `expectedRecoveryDay` from `clock.day + (injury.recoveryDaysRemaining ?? 0)` for an active injury, and omit the field once the seam is cleared. When IO-1 is fixed, this value becomes truthful; until then, label it as an estimate or drop it.

**agent-readiness-v2 relevance:** not recorded. The v2 S1 fix proposal mentions `expectedRecoveryDay` computed from `OWNER_RECOVERY_DAYS[severity]`; this audit shows why remaining-based arithmetic is required.

---

### IO-7 — Medium: validation precedes the owner-capability gate

**Evidence (measured):** with `chemical_handling` blocked, `spray_field` returned `VALIDATION_ERROR` when called without its required product/rate fields; `bin_entry` returned `VALIDATION_ERROR` without `oxygenPct`; `plant_field` returned `VALIDATION_ERROR` without field/crop/seed (`probe1.ts`). Only a fully valid call reaches the `OWNER_CAPABILITY_BLOCKED` branch.

**Proposed fix (prose):** in `dispatcher.ts#invokeToolCore`, evaluate `requiredOwnerCapability` against blocked capabilities before schema validation, returning `OWNER_CAPABILITY_BLOCKED` with the standard alternatives and expected recovery day; or attach the same `alternatives`/`expectedRecoveryDay` to the `VALIDATION_ERROR` data for mapped tools. Prefer the former so the advertised lock is never masked.

**agent-readiness-v2 relevance:** not recorded; related to the general "recoverable rejections lack enabling hints" family (e.g. certified-organic CE-7, crops-only F-10) but specific to the owner gate.

---

### IO-8 — Medium: observation gaps for owner-only farms

**Evidence (measured):** on a healthy farm there is no `owner` view; `readiness.crew` is empty and `crewHint` says `"crew: 0 hired — work with the owner or call hire_worker before delegating work"` (`probe2.ts` scenario A). After injury, the owner view exists and shows the correct capabilities/alternatives; `readiness.crew` still omits the owner.

**Proposed fix (prose):** always populate an owner capacity line in `buildObservation` from `ownerStatusPayload`, including `capacityMultiplier` and `blockedCapabilities`, even when no injury seam exists (default `fit`, multiplier 1); make `crewHint` strategy-aware or add an `ownerOnly` note so a no-hire agent is not nudged toward `hire_worker`; keep the crew-0 alternatives at `get_owner_status`/`end_day` as already implemented.

**agent-readiness-v2 relevance:** `solo-diy-farmer/findings-and-fixes.md#Medium` **S8** — still-open; current crew-0 alternative branch is an improvement worth preserving.

---

### IO-9 — Low: inert owner capabilities

**Evidence (source):** `OWNER_CAPABILITIES` (`wellbeing-system.ts:339`) lists `night_work` and `heat_work`, but `OWNER_CAPABILITY_TOOLS` (`owner-exposure.ts:137`) has no entries for them; `blockedCapabilitiesFor('night_work')`/`('heat_work')` can be set at the seam but no dispatcher tool consults them.

**Proposed fix (prose):** map the relevant night/heat work tools into `OWNER_CAPABILITY_TOOLS` (e.g. `manage_water_ops`/night chores → `night_work`, heat-exposure field work → `heat_work`), or remove the unreachable capability values from the published set. Add a table-driven test asserting every `OwnerCapability` has at least one mapped tool.

**agent-readiness-v2 relevance:** `solo-diy-farmer/findings-and-fixes.md#Critical` S1 already notes these inert capabilities; still-open.

---

### IO-10 — Info / needs runtime confirmation: active orders ignore mid-operation injury

**Evidence (source):** `runScheduler`'s active-order loop (`scheduler/index.ts:330-446`) checks trafficability and machine condition but does not re-run `operatorQualifiedForOperation`; that function (`:179-192`) is consulted when booking/promoting queued orders and repair auto-resume. Our probes injured the owner before activating orders, not mid-harvest.

**Proposed fix (prose):** at the top of the active-order loop, re-check `operatorQualifiedForOperation` for each active order's `operatorId`; on failure call `pauseWorkOrder(order, 'operator', 'owner unavailable', ...)` and emit an `OWNER_INJURY_HOLD` notice naming the expected resume day. Add an integration test that injures an owner mid-active-order and asserts the order pauses rather than progressing.

**agent-readiness-v2 relevance:** `solo-diy-farmer/findings-and-fixes.md#High` **S7** — still-open; marked "needs runtime confirmation" here because no mid-operation probe was run.

---

## What held (do not break these)

- **Injury roll and publication.** Severity, `kind`, `cause`, `recoveryDaysRemaining`, `blockedCapabilities` are all published and `ownerExposure` is consumed at Night (`labor-system.ts:276-347`, `437`). `get_owner_status` returns the full `ownerStatusPayload`.
- **Owner capability gate.** `dispatcher.ts#invokeToolCore:929-964` fires `OWNER_CAPABILITY_BLOCKED` with `capability`, `alternatives`, `expectedRecoveryDay`; the crew-0/crew>0 alternative split is implemented and measured. `tool-codes.ts:363` includes the code.
- **Operator qualification.** Injured `W-owner` activation/resume is rejected with `OPERATOR_EXHAUSTED` (`scheduler/index.ts#operatorQualifiedForOperation:179-192`; measured).
- **Urgency premium.** `URGENCY_HIRE_PREMIUM_CENTS = 5000` applied only while unavailable, charged to ledger and cash, visible in `hire_worker` data; healthy hire is 5000 with 0 premium (measured).
- **Foreman cover while owner down.** `promote_worker`, `assign_report`, `assign_task`, `delegate_work_order`, `verify_task`, `get_hire_market`, `get_org_chart`, `get_task_queue` all returned `OK`; `readiness.crew` lists the hired hands (measured).
- **Task lifecycle.** Instruction scoring and `workQuality`, terminal-task guard (`TASK_NOT_REINSTRUCTABLE`), non-terminal `reinstruct_task`, and Night fail-closed for critical unreviewed work under a 0.9 review floor all worked (measured).
- **Owner lifecycle stays non-terminal.** `owner-lifecycle.ts#ownerLaborFactor:154`, `#requiredHiredCoverageShare:164`, `#advanceOwnerIllnessNight:178` treat illness/retirement as operational labor states; death ends the run (`#isRunOverByOwnerDeath:171`). Household draw, family narrative, post-death succession and retirement storylines were not assessed (out of scope).

## Verification note

All probes were provider-free and seeded (`seed: '1'`). Probe scripts are the only files created outside this folder. No source code, rules, golden files, fixtures, or `lat.md` files were modified by this audit.
