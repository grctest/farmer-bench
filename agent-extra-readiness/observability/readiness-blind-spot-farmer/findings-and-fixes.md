# Findings and fixes — crew/herd readiness names the exact chore, day and tool

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md).

---

## F1 — Critical: a ledger-less herd is never flagged, so a readiness-driven agent never starts care

**File/symbol:** `src/farmbench/engine/care.ts#careStatus:213-258` — `reasons` are pushed only when `lastFedDays`/`lastWaterDays`/… are non-null and past threshold (`:221-239`), and `daysSince` (`:340-347`) returns `null` when the ledger stamp is absent. A fresh herd yields `hasLedger:false`, `reasons:[]`.

**Live-caller chain:** `careStatus` ← `src/farmbench/engine/observe.ts#buildObservation:816,824` → `Observation.readiness.herdCare` (`:547-550,1282`) → `get_observation` tool (`src/farmbench/tools/registry/observe.ts:251-272`). The filter at `observe.ts:813-822` also excludes a ledger-less, healthy, stocked herd entirely.

**`--seed 1` probe:** 365-day `probe-season.ts` — the "driven" run read readiness 364 days, `daysWithDue:0`, `careCalls:0`, `hasLedger:false`, final health `0`, identical to the no-care control. Earlier stage-2 probe on a bought-but-never-serviced herd at day 10: `hasLedger:false`, `direct_care.reasons:[]`, `readiness.herdCare[0].due:[]`.

**Impact:** the documented guarantee "daily chores do not need hidden-state lookups" (`lat.md/tools.md#Observations:21-23`) fails at onboarding: an agent that trusts readiness has no signal to perform the *first* care action, so the loop never begins and the herd dies.

**Fix:** (1) in `careStatus`, emit a `care_ledger_empty` reason (or per-species due chores treated as maximally overdue) when `hasLedger === false`; (2) add a `neverCared` flag to `HerdCareObservation` and stop filtering such herds out of `buildObservation:813-822`; (3) add a seed-1 regression test that a fresh herd surfaces ≥1 due chore in `readiness` before any tool call.

---

## F2 — Critical: readiness names no due day, no enabling tool, and the day detail is dropped in the builder

**File/symbol:** `src/farmbench/engine/observe.ts#HerdCareObservation:258-270` has only `herdId, due, neglected, withdrawalTicks, disease?, housingHeadroom`. `#buildObservation:823-855` computes `const status = careStatus(herd, clock)` but maps only `due: [...status.reasons]`, discarding `status.lastFedDays/lastWaterDays/lastInspectionDays`.

**Live-caller chain:** `careStatus` (has day fields) → `buildObservation:824` (drops them) → `readiness.herdCare` → `get_observation`. The day fields remain available only via a *different* tool: `src/farmbench/tools/registry/foundation.ts#get_herd_status:246,501-545` publishes the full `care` object.

**`--seed 1` probe:** day-17 `probe-due-day.ts` — `engine_careStatus.lastFedDays:16`, `lastWaterDays:16`, `lastInspectionDays:16`, `get_herd_status_care` identical, but `readiness_herdCare` has `due:[feed,water,inspection,feed_reserve_empty,water_reserve_empty]` and no day field; `readiness_has_due_day_field:false`, `readiness_has_tool_field:false`. Main probe: `readiness_herdCare_keys:[herdId,due,neglected,withdrawalTicks,housingHeadroom]`.

**Impact:** the agent is told "feed/water/inspection due" but not *when* they became due or *which tool* satisfies them, so it cannot prioritize or act from the readiness record alone — the exact advisory-only seam the prompt suspects.

**Fix:** (1) add `dueDay`/`overdueDays` per reason plus `tool` and `args` to `HerdCareObservation`, populated at `observe.ts:823-855` from `careStatus` and `careDutyCoverage()`; (2) re-export the enriched view through `get_observation`; (3) document the new fields in `lat.md/tools.md#Observations`.

---

## F3 — High: readiness `due` strings are not valid tool arguments (literal use dead-ends)

**File/symbol:** `src/farmbench/engine/care.ts#careStatus:229-245` pushes reason codes `inspection`, `feed_reserve_empty`, `water_reserve_empty`; `src/farmbench/tools/registry/animal-care.ts#husbandry_task:236-247` validates `task` against `isCareTask` / `CARE_TASKS` (`care.ts:14-26`), which has `inspect` and no reserve reasons.

**`--seed 1` probe:** `probe-task-name.ts` — `due:[inspection,feed_reserve_empty,water_reserve_empty]`; `husbandry_task task=<literal reason>` returned `VALIDATION_ERROR` for all three. The correct calls are `husbandry_task task=inspect`, `manage_livestock action=feed` (`registry-livestock.ts:444,494`), and `manage_water`/`manage_livestock action=water` (`:1127,1168`) — none named by readiness.

**Impact:** even when readiness does name a chore, following it literally produces a validation rejection; the published `careDutyCoverage()` helper that could map duty→task has no live caller (F5), so the dead end is permanent.

**Fix:** (1) emit a canonical `chore` plus explicit `tool`/`args` in readiness (e.g. `inspect → husbandry_task{task:'inspect'}`); (2) wire `careDutyCoverage()` into that mapping; (3) or extend `isCareTask` to accept the reason aliases and route them to the correct handler.

---

## F4 — High: blocked-capability alternatives live on `owner`/dispatcher but not in readiness, and the care tool bypasses the block

**File/symbol:** `src/farmbench/engine/owner-exposure.ts#OWNER_CAPABILITY_TOOLS:137-143` maps `manage_livestock → livestock_handling` but omits `husbandry_task`; `src/farmbench/runner/dispatcher.ts:1024-1062` returns `OWNER_CAPABILITY_BLOCKED` with alternatives; `src/farmbench/engine/observe.ts:1291-1319` publishes `owner.alternatives`; `#HerdCareObservation:258-270` has no alternatives field.

**`--seed 1` probe:** `probe.ts` `stage4_alternatives` — with `livestock_handling` blocked, `manage_livestock` → `OWNER_CAPABILITY_BLOCKED`, `alternatives:[get_owner_status,rest_until_fit,end_day]` (or `assign_task/delegate_work_order` with crew); `owner_view_alternatives` matches; `husbandry_task task=feed` still returned `OK`; `readiness_has_alternatives:false`.

**Impact:** an agent reading readiness sees "feed due" with no hint that one path is blocked, and the alternatives offered do not include the unblocked `husbandry_task` path — inconsistent gating across two tools for the same chore, contradicting `lat.md/community-welfare.md#Owner work capacity`.

**Fix:** (1) add `blockedCapabilities`/`alternatives` to `HerdCareObservation`; (2) add `husbandry_task: 'livestock_handling'` to `OWNER_CAPABILITY_TOOLS` (or publish the unblocked path explicitly) and include it in dispatcher alternatives; (3) add a seed-1 test for a blocked-care herd surfacing a live alternative.

---

## F5 — Medium: crew readiness is a coarse capability summary with no due chore/day

**File/symbol:** `src/farmbench/engine/observe.ts#CrewReadinessObservation:239-256` (built at `:792-812`) has no task/duty/day field. Due crew work exists only in `src/farmbench/engine/workforce.ts#standingDutyAlerts:328-350` → generic alerts (`observe.ts:954`) and `manage_workforce action=gaps` (`src/farmbench/tools/registry/workforce.ts:97-115`).

**`--seed 1` probe:** `probe.ts` `stage5_crew` — `crew_entry_keys:[workerId,role,skill,fatigue,managerId,morale,performance,certifications,spendLimitCents,qualifiedOperations]`, `crew_has_due_chore_or_day:false`. `probe-crew-duty.ts` — a roster with `intervalDays:2` and `completions:2` still yielded `crew_has_due_or_chore_or_day:false`; `gaps_data` holds the duty, `readiness.crew` does not.

**Impact:** the "alongside per-herd care-due reasons" symmetry in `lat.md/tools.md#Observations` does not hold; a text-only agent cannot tell whether a hand owes a chore today from readiness.

**Fix:** add `dueDuties` to `CrewReadinessObservation` from `standingDutyAlerts`/`standingDutiesFor` with `task`, `dueDay`, `intervalDays`, `workerId`, `enablingTool:'manage_workforce'`, and fold `crewStrategyHint` (`observe.ts:1228`) into readiness.

---

## F6 — Medium: published care helpers have no live production caller

**File/symbol:** `src/farmbench/engine/care.ts#careDutyCoverage:354-373` and `#herdIsNeglected:260-263` appear only in their definitions and `scripts/unused-exports-baseline.json`; no `src/` production caller. `lat.md/community-welfare.md#Animal care:35` presents both as live mechanics.

**Probe/static evidence:** `grep -rn careDutyCoverage|herdIsNeglected src tests scripts` → only the baseline file plus definitions (and `allDuties` usage inside `care.ts` itself). `probe.ts` `stage8_helpers` shows `careDutyCoverage_rows:[milk->inspect, health-withdrawal->vaccinate|vet]` — the mapping exists but feeds nothing.

**Impact:** the helper that would map a due duty to the exact care task/tool is orphaned, which is the structural cause of F3; the doc overstates what is implemented.

**Fix:** wire `careDutyCoverage()` into `HerdCareObservation` construction (F2/F3) and use `herdIsNeglected()` in `buildObservation:813-822`/alerts, or remove both from `lat.md/community-welfare.md#Animal care`.

---

## F7 — Low (adjacent, blocks readiness evidence): seed-1 year has no readiness-driven artifact and the scripted driver aborts

**File/symbol:** `src/farmbench/runner/scripted.ts` (scripted farm-year driver); `README.md:3-7` and `lat.md/agent-readiness.md` reference the 365-day reference result.

**`--seed 1` probe:** `bun run farmbench run --seed 1` → 1460 steps, final hash `5be0f980…`, `navCents:20052656`. `bun run farmbench run --driver scripted_farm_year --seed 1` → exit 1, `Canonical JSON does not allow values of type undefined`. `probe-season.ts` produced no readiness-driven year: driven/control both `hasLedger:false`, health 0, no published hash. The worktree has concurrent uncommitted `src/` edits, so the scripted failure may be worktree-dependent.

**Impact:** there is no fixed-seed evidence that readiness drives correct chores, and the only scripted season aborts before a score — stage 8's observable-evidence question is unanswered.

**Fix:** (1) fix the undefined-to-canonical-JSON write in the scripted driver; (2) add a deterministic readiness-driven driver that acts on `readiness.herdCare` and publishes hash/health/welfare/NAV to `docs/reference/`; (3) regenerate with `bun run reference:year` and verify with `bun run reference:check`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Ledger-less herd never flagged; 365-day readiness-driven run does zero care (daysWithDue 0) |
| F2 | Critical | Readiness drops care due days; no tool/args field — advisory-only record |
| F3 | High | `due` strings `inspection`/`*_reserve_empty` are invalid `husbandry_task` tasks (VALIDATION_ERROR) |
| F4 | High | Blocked-capability alternatives absent from readiness; `husbandry_task` bypasses the block |
| F5 | Medium | Crew readiness is a capability summary with no due chore/day |
| F6 | Medium | `careDutyCoverage`/`herdIsNeglected` have no live production caller |
| F7 | Low | No readiness-driven year artifact; seed-1 scripted driver aborts (canonical JSON undefined) |
