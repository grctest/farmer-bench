# Findings and fixes — milker specialty

Ranked source-verified findings. No runtime probe was run; severity reflects code reachability and consequence, not a measured run. Prior dairy audits were consulted only after these findings were derived from current source, to preserve IDs/probes (DC-02, DC-03, DC-12 are historical cross-references).

Severity key: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

---

## MK-01 — The `milker` specialty has no live consumer (Critical)

**Finding (source-verified).** `WORKER_SPECIALTIES.milker = {label:'Milking and parlor care', minSkill:0.5}` (`src/farmbench/engine/workforce.ts:28-33`) is assignable via `setWorkerSpecialty` (`:505-523`), persisted on `workerSeams.specialty` and invariant-checked (`src/farmbench/engine/state/invariants-extra.ts:1130-1133`). No reader connects it to milking:
- `SPECIALTY_FOR_OPERATION` (`src/farmbench/engine/scheduler/index.ts:209-228`) maps only `spray`→`spray_hand` and field ops→`machine_operator`; `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts:16-39`) has no milking/parlor op.
- `TASK_KIND_SPECS` (`task-assignments.ts:40-127`) and `SPECIALTY_TASK_REQUIREMENTS` (`:404-413`) have no milker-gated task; `CARE_TASKS` (`care.ts:19-31`) has no milking duty.
- `collect` milk (`tools/livestock/registry-livestock.ts:725-743`) gates only on a delivered `milking_parlor` machine or a serviced robotic milker (`assetForRule(state,'set_milking',herd.id)`). It never reads `workerSeams`, `WorkerState`, `skill`, `fatigue`, `workerAvailable` or `noShowProbFor`. An owner-only farm with a parlor can collect milk with no worker at all.

Assigning or not assigning the specialty changes no state other than the seam itself. This is a core-loop blocker for the audited entity (mirrors historical DC-02).

**Fix.** Add a `milking` op to `WORK_ORDER_OPERATIONS` and map it to `milker` in `SPECIALTY_FOR_OPERATION`; add a `milking` chore to `TASK_KIND_SPECS` and a `milker` entry to `SPECIALTY_TASK_REQUIREMENTS`; in `collectLivestock` (`registry-livestock.ts:725`) replace the machine-only gate with `operatorQualifiedForOperation(state, workerId, 'milking')` plus a bound work order, returning `PREREQUISITE`/`SPECIALTY_REQUIRED` with `enablingTool: 'manage_workforce action=specialty'` when absent.

- **Positive regression:** assign `milker` to a skill-0.6 employed, rested hand; `collect milk` binds the hand, posts one wage line, and the seam drives a quality factor; removing the specialty returns `SPECIALTY_REQUIRED` and mints no lot.
- **Negative regression:** a skill-0.4 worker cannot be assigned (`SKILL_TOO_LOW`), and a worker with `stockperson` cannot bind `milking`; neither changes milk yield or ledger.

---

## MK-02 — Milking cadence consumes no crew hours or wages (High)

**Finding (source-verified).** `set_milking_routine` persists `milkingsPerDay = 2|3` (`tools/livestock/registry-livestock-husbandry.ts:911-939`). `dailyMilkKg` applies ×1.15 at 3x (`dairy-operations.ts:53-65`), and Night mastitis risk rises 0.004→0.008 (`livestock-tick.ts:674-704`), but `capacityResourcesForState` (`scheduler/capacity.ts:80-110`) derives `crew = 1 + employed` and machines from the fleet only — no 2–3 hours per 40 cows budget. `collect` (`registry-livestock.ts:665-1002`) is instantaneous and posts no labour; Night hours accrue only from work orders (`labor-system.ts:634-648`) and a default 1 h/day (`:734`). The advertised cadence is a free yield lever (economically exploitable).

**Fix.** Publish a `MILKING_HOURS_PER_40_COWS` constant in `dairy-operations.ts`; derive a per-day milking-hour requirement from `herd.head` and `herd.milkingsPerDay` in `capacityResourcesForState` (or a new `parlorHoursForState`) and reserve it through `crewHoursAfterReserves`; route `collect` through a bound care/work-order path that charges `hours × hourlyWageCents` once per completed milking (historical DC-02 fix shape).

- **Positive regression:** with one hand, a 3x-milking day posts three wage debits and reduces `get_action_capacity.crewHours` by the published hours versus a 2x day.
- **Negative regression:** with no available hand, `collect` returns `QUEUED`/`PREREQUISITE` naming `hire_worker`/`activate_work_order`, leaves no unbacked wage posting, and retry after hiring succeeds.

---

## MK-03 — Injured, no-show or quit workers are not removed from the parlor (High)

**Finding (source-verified).** `workerAvailable` (`labor.ts:191-198`) gates only scheduler operator binding (`scheduler/index.ts:262,1172`). `rollInjury` (`labor-system.ts:110-167`), the resignation lottery (`:817-846`) and `noShowProbFor` (`task-assignments.ts:394-401`) are live — the last only for standing duties (`workforce.ts:321-328`) and one-off chores (`task-assignments.ts:760-767`). None is consulted by `collect`, whose only gate is a machine/robot. Therefore an injured, fatigued (≥90), resigned or no-show "milker" leaves milk collection unaffected; milkings are neither queued nor reassignable.

**Fix.** Make `collectLivestock` resolve a bound worker and call `workerAvailable(worker, parlorHoursForState(state, herd))`; on failure return `OPERATOR_EXHAUSTED`/`WORKER_UNAVAILABLE` with `enablingTool: 'hire_worker'` or `rest_until_fit`, keep the milking queued on the herd seam, and let a reassigned qualified hand pick it up.

- **Positive regression:** injure the assigned hand at Night, next-day `collect` returns a named rejection and no lot; hiring a rested skilled hand or waiting out recovery lets the queued milking complete.
- **Negative regression:** an uninjured rested hand completes the milking; a caller-supplied `workerAvailable:true` argument cannot clear the state-derived gate.

---

## MK-04 — Specialty and parlor readiness are invisible to the agent (High)

**Finding (source-verified).** `CrewReadinessObservation` (`observe-views.ts:1917-1937`) publishes role, skill, fatigue, morale, performance, certifications, spend limit and `qualifiedOperations` — but **not** `specialty`. `qualifiedOperations` only enumerates `WORK_ORDER_OPERATIONS` (no milking). `get_dairy_status` (`animal-care.ts:1337-1350`) returns tank temp, cooler, ambient, required capacity and dump share; it does not return `milkingsPerDay`, `missedMilkings`, `lastMilkDay`, `scc`, mastitis, withdrawal days or an enabling tool. `get_herd_status` carries cadence (`foundation.ts:485-486`) and observation carries tank temp/SCC (`observe.ts:190-208,321-336`), but there is no single view that shows "specialty unassigned → use `manage_workforce action=specialty`" or "withdrawal active → wait/treat", so the recovery path for the audited capability is not discoverable.

**Fix.** Add `specialty` and `parlorQualified` to `CrewReadinessObservation` in `observe-views.ts:1917-1937` (derive from `workerSeams` + `operatorQualifiedForOperation` with a new `milking` op); extend `get_dairy_status` (`animal-care.ts:1341-1349`) with `milkingsPerDay`, `missedMilkings`, `lastMilkDay`, `scc`, `mastitis`, `withdrawalTicksRemaining` and `enablingTool`, validating the tool name through `validateRegisteredToolReference`.

- **Positive regression:** before assignment, observation shows `specialty:null` and `enablingTool:'manage_workforce'`; after assignment it shows `milker` and `parlorQualified:true`; a withdrawal shows the remaining days and the enabling tool.
- **Negative regression:** a worker with a non-milker specialty never reports `parlorQualified:true`; `lat check`/enabling-tool validation rejects a non-existent tool name.

---

## MK-05 — Skill and performance do not price milk quality (Medium)

**Finding (source-verified).** `workerSkillFactor` (`workforce.ts:650-661`) is called only by crop harvest settlement (`crop-completion.ts:1147`) and `assign_task` (`tools/registry/labor.ts:851`). `performanceScore` feeds `gradeTaskWork`/`taskReviewScore` for chores (`task-assignments.ts:831-842`, `worker-performance.ts:85-99`). Milk pricing (`milkComponentPricing`, `registry-livestock.ts:889-892`; `registry-livestock-sales.ts:732-743`) derives components solely from herd state (`daysInMilk`, `scc`, `mastitis`) and ignores the worker entirely — so skill/coaching cannot improve or degrade milk quality.

**Fix.** Add a `skillFactor = workerSkillFactor(state, workerId)` input to `deriveMilkComponents` (or a new `parlorQualityFactor`) in `dairy-operations.ts`, consumed at `registry-livestock.ts:884-892` and `registry-livestock-sales.ts:727-743` from the bound worker seam; ignore caller-supplied factors.

- **Positive regression:** a coached high-performance hand yields a measurably higher component multiplier at collect and sale than a neutral hand, with the same herd state.
- **Negative regression:** a caller passing `skillFactor:2` to `collect`/`sell_product` cannot change settlement; unbound collect uses the neutral factor only.

---

## MK-06 — Specialty can be assigned to a non-employed worker (Medium)

**Finding (source-verified).** `setWorkerSpecialty` (`workforce.ts:505-523`) checks only `workerById` and the skill floor; it does not check `worker.employed`. A resigned worker (`resignedDay` set at `labor-system.ts:832-845`) keeps a valid `WorkerState` entry, so a specialty can be written to a worker who cannot work; the seam survives and is invariant-valid.

**Fix.** Add `if (!worker.employed) return { ok:false, state, code:'WORKER_NOT_EMPLOYED' }` in `setWorkerSpecialty` (`workforce.ts:510`) and mirror it in `manage_workforce` (`tools/registry/workforce.ts:127-148`).

- **Positive regression:** assigning after a successful hire returns `OK`; after a resignation returns `WORKER_NOT_EMPLOYED` with no seam write.
- **Negative regression:** a caller cannot assign a specialty to a fabricated worker id (`UNKNOWN_WORKER` unchanged).

---

## MK-07 — Milk grade/components are not persisted on the collected lot (Medium)

**Finding (source-verified).** `collect` computes `milkPricing` and `milkGrade(...).grade` and returns them in tool data (`registry-livestock.ts:884-893,979-993`) but the persisted lot (`:949-965`) stores only `id/productId/quantity/unit/valueCents/origin`. `sellLivestockProduct` recomputes grade/components from **current** herd state (`registry-livestock-sales.ts:727-743`), so a SCC rise between collect and sale re-prices an already-collected lot (mirrors historical DC-12).

**Fix.** Extend the lot record in `collectLivestock` (`registry-livestock.ts:953-964`) with `milkFatPct`, `milkProteinPct`, `scc`, `grade`, `netPriceMultiplier`; make `sellLivestockProduct` consume those fields through one authority and ignore caller overrides.

- **Positive regression:** a premium lot collected on day *t* still settles as premium after herd SCC rises by day *t+5*.
- **Negative regression:** caller-supplied `grade:'premium'` or `milkFatPct:9` cannot upgrade a utility lot.

---

## MK-08 — Positive antibiotic screen is an unwired rejection (Medium)

**Finding (source-verified).** `milkSettlementMultiplier` accepts `antibioticScreenPositive` and rejects on it (`dairy-operations.ts:545-588`; `calibrated-livestock.ts:191-206`). Both live callers — `milkComponentPricing` at collect (`registry-livestock.ts:889-892`) and sale (`registry-livestock-sales.ts:732-743`) — pass only fat/protein/SCC, so the advertised positive-screen rejection never fires. Treatment withdrawal **is** enforced (`checkLivestockSaleAllowed`, `livestock-health.ts:90`; `saleGateForHerd`, collect `:811-820`), so this is a missing second gate, not a total residue gap (mirrors historical DC-03).

**Fix.** Add a persisted `antibioticScreenPositive` (or lot assay) seam written by a milk-screen action in `animal-care.ts`/`registry-livestock-followups.ts`, and pass it into `milkComponentPricing` at both collect (`registry-livestock.ts:889`) and sale (`registry-livestock-sales.ts:732`).

- **Positive regression:** a positive screen makes `collect milk` and `sell_product milk` both reject and post no saleable lot or receivable.
- **Negative regression:** a negative screen leaves settlement unchanged; caller-supplied `antibioticScreenPositive:false` cannot clear a persisted positive hold.

---

## MK-09 — Missed milkings are day-granular, not session-granular (Medium)

**Finding (source-verified).** Night computes `missed = todayOrd - lastMilked > 1 ? min(3, missed+1) : 0` (`livestock-tick.ts:684-688`) from a single `lastMilkDay` stamp. `collect` stamps `lastMilkDay` and zeroes `missedMilkings` (`registry-livestock.ts:934-940`) on every call, so two or three milkings in one day collapse to one date: a missed evening milking is invisible as long as any morning collect happened. `missedMilkingFactor` (`dairy-operations.ts:68-73`) can only see whole missed days.

**Fix.** Persist `lastMilkingOrdinal`/`milkingsToday` on the herd seam (`state/herd-state.ts:180-191`), increment per `collect`, and have Night compare against `herd.milkingsPerDay`; feed the resulting session count to `missedMilkingFactor` at `livestock-tick.ts:515` and publish it in `get_herd_status`/`get_dairy_status`.

- **Positive regression:** a 3x routine with only two collects increments `missedMilkings` by one at Night and cuts next-day yield by 15%; all three collects leaves it zero.
- **Negative regression:** a 2x routine with two collects is never penalised; a caller-supplied `milkingsToday` cannot overwrite the persisted counter.

---

## MK-10 — Specialty mismatch gate is asymmetric and never applies to milking (Medium)

**Finding (source-verified).** `operatorQualifiedForOperation` (`scheduler/index.ts:267-274`) rejects a worker only when `seam.specialty !== undefined && requiredSpecialty !== undefined && seam.specialty !== requiredSpecialty`. A worker with **no** specialty is never blocked, and operations absent from `SPECIALTY_FOR_OPERATION` (which includes all would-be parlor work) are never specialty-checked. The advertised "missing specialty blocks the parlour operation with a specific rejection" therefore cannot hold.

**Fix.** Once MK-01 adds a `milking` operation, make the gate fail closed for it: `if (requiredSpecialty !== undefined && seam?.specialty !== requiredSpecialty) return false` with a `SPECIALTY_REQUIRED` result code carrying the required specialty, and publish `requiredSpecialty` in qualification observations.

- **Positive regression:** an unassigned or wrong-specialty worker is rejected with `SPECIALTY_REQUIRED` naming `milker`; a correct assignee binds.
- **Negative regression:** the owner (`W-owner`) path and non-specialty operations keep their current behavior; no field order is newly blocked.

---

## MK-11 — `manage_workforce` has no specialty read-back action (Low)

**Finding (source-verified).** `manage_workforce` supports `roster`, `run_round`, `gaps`, `spend_limit`, `specialty`, `certify` (`tools/registry/workforce.ts:49-173`), but `gaps` returns only standing-duty records/completions (`:97-113`). There is no action that echoes a worker's assigned `specialty`, skill floor or exam attempts, so the agent cannot verify an assignment through the tool that made it and must rely on an observation that omits the field (MK-04).

**Fix.** Add `case 'status'` to the `manage_workforce` switch (`workforce.ts:97`) returning `{workerId, specialty, minSkill, skill, certAttempts}` from `workerSeams` and `labour.workers`; add no new registration.

- **Positive regression:** after `action=specialty`, `action=status` returns `specialty:'milker', minSkill:0.5`; invalid worker id returns `UNKNOWN_WORKER`.
- **Negative regression:** the new action is read-only (state identity unchanged) and does not introduce a duplicate `manage_workforce` registration.
