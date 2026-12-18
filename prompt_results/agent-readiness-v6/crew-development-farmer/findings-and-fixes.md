# Findings and fixes — crew-development farmer

All findings are **source-verified** against the current tree unless labelled otherwise. No tests, dispatcher probes, check chains or model providers were run; the proposed regression scenarios are designs, not results. Claim labels: **source-verified**, **committed-artifact** (dated committed JSON, not proof of today's runtime), **historical** (prior audit lead only), **runtime-probed** (none).

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

Summary: **0 Critical, 2 High, 7 Medium, 4 Low**.

---

## High

### CD-01 — Over-authority rejection is an unregistered tool code and becomes a harness fault

- **Evidence (source-verified):** `src/farmbench/engine/workforce.ts#setSpendLimit:891-893` returns `code: 'AUTHORITY_EXCEEDED'` when `limitCents > MAX_SPEND_AUTHORITY_CENTS` (`:68`, value 10,000,000c). The `manage_workforce` spend-limit branch returns `result.code` verbatim (`src/farmbench/tools/registry/workforce.ts:205-212`). `AUTHORITY_EXCEEDED` occurs **nowhere** in `src/farmbench/tools/tool-codes.ts` (only `NO_AUTHORITY`, `*_LIMIT_EXCEEDED`, `OWNER_HOURS_EXCEEDED`, etc.). `src/farmbench/runner/dispatcher.ts:1575-1588` converts any `result.code` failing `isKnownToolCode` into `HARNESS_ERROR`, pushes it into `session.harnessErrors` and returns a rejected envelope. Prior note "CW-01 resolved" added the guard but not the code registration.
- **Impact:** the first time an agent tests the spending cap — the core control this persona relies on — the guard path is scored as a programming fault rather than a clean domain rejection. `harnessErrors` is retained for attempt-level scoring/validity, so a correct guard probe can invalidate or degrade an otherwise clean run. The advertised `AUTHORITY_EXCEEDED` rejection never reaches the agent.
- **Fix (exact):** add `'AUTHORITY_EXCEEDED'` to `CANONICAL_TOOL_ERROR_CODES` and `TOOL_RESULT_CODES` in `src/farmbench/tools/tool-codes.ts` (and to `DOMAIN_REJECTION_CODES` so `toolStatusForCode` reports `rejected`, not `error`), mirroring how `APPROVAL_REQUIRED` and `RECORD_CAP_EXCEEDED` are registered. Optionally add a legacy alias only if a prior spelling exists; none does.
- **Positive regression:** `manage_workforce {action:'spend_limit', worker_id:'W-002', limit_cents:10000001}` returns code `AUTHORITY_EXCEEDED`, status `rejected`, `session.harnessErrors` unchanged, worker seam unchanged.
- **Negative regression:** `limit_cents:10000000` succeeds and writes `spendLimitCents = 10_000_000`; an unknown code from any handler still becomes `HARNESS_ERROR` (the general guard must remain).

### CD-02 — A matching specialty satisfies every dangerous operation except spray without a safety certificate (prior CW-02 / F-CW-01, still open)

- **Evidence (source-verified):** `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation:275-388` checks employment, foreman blocklist, availability, daily shift cap, spray-duty collision, field-work skill floor, mapped specialty, specialty skill floor and spend authority, then returns `true` at `:388` for till/plant/harvest/roll/construct/etc. The only certification checks are the spray branch (`:367-372`), the haul CDL branch (`:373-387`) and the owner CDL branch (`:282-296`). `src/farmbench/engine/safety.ts#requiredSafetyCertification:104-115` maps `equipment_operation → equipment_training`, but the only live callers of `evaluateWorkSafety` are `src/farmbench/tools/registry-work-order-activation.ts:380` with `pesticide_handling` and `src/farmbench/engine/task-assignments.ts#cdlGateForHaul:320` with `truck_transport`. A grep for `equipment_operation` finds only its definition in `safety.ts`. `equipment_training` is earnable via `attemptCertification` (`workforce.ts:1184`) and gates T2/T3 machine purchase (`equipment-acquisition.ts#machineTierAllowedFor:33-44`) but not operation. `get_safety_status` advertises all four `SAFETY_CERTIFICATIONS` (`observe.ts:1480`).
- **Impact:** the persona's "certify workers for dangerous work" capability is cosmetic for the most common field operations: a `machine_operator` specialty alone binds and runs harvest/till/plant equipment. The advertised safety credential is materially misleading and is a compliance gap.
- **Fix (exact):** in `operatorQualifiedForOperation`, add an equipment-operation safety gate mirroring the spray branch: map operations in `SPECIALTY_FOR_OPERATION` other than `spray`, `milking` and CDL-gated haul/transport to `task: 'equipment_operation'`, call `evaluateWorkSafety({task, certifications: worker.certifications ?? []})`, and return `false` when `gate.code !== 'OK'`. Apply the same verdict in `activateOperationWorkOrder` (`registry-work-order-activation.ts#activateOperationWorkOrder`) so direct activation agrees with dispatch. Surface `required: 'equipment_training'` / `enablingTool: 'manage_workforce'` in the rejection data; register the code if a new literal is introduced.
- **Positive regression:** a hired hand with `machine_operator` specialty and `equipment_training` binds and completes a `harvest` work order; `operatorQualifiedForOperation` returns true.
- **Negative regression:** the same hand without `equipment_training` is refused at both activation and dispatch with a specific `NOT_CERTIFIED`/`REGULATORY_BLOCK` naming `equipment_training`, and the order stays queued with an actionable hint.

---

## Medium

### CD-03 — Review verdict and foreman self-review cannot be expressed through the provider schema

- **Evidence (source-verified + committed-artifact):** `src/farmbench/tools/registry/delegation.ts:81` reads `outcome` (`'bad'` vs default `'ok'`) and `:82-93` reads `reviewerId`; `src/farmbench/tools/registry/labor-performance.ts:79` reads `autoVerify`. The JSON table `src/farmbench/tools/input-schema-fallbacks.json` records `verify_task: [action, outcome, reviewerId, reviewer_id, taskId, task_id]` and `set_autonomy_policy: [..., autoVerify, reviewThreshold, ...]`, but `src/farmbench/tools/registry.ts#mutationToolArgKeys:392-413` keeps only keys whose words appear in the tool description; `outcome`, `reviewerId` and `autoVerify` are therefore absent from `inputSchema`. The committed `docs/reference/tools/labor-4.json:222-286` confirms `verify_task` exposes `task`/`task_id`/`action`/`verb` but not `outcome`/`reviewer_id`. Dispatch would accept the keys (they are in `VALIDATION_ARG_KEYS`, `registry.ts:638-650`), but a schema-following provider cannot generate them.
- **Impact:** `verify_task` silently reviews everything as `ok`; `reviewed_bad` (and its 0.1 delegation-quality weight, rework count and review-state withhold) is unreachable, `reviewerId` silently falls back to the task's foreman manager instead of the owner, and `autoVerify` self-review at Night cannot be enabled. The "review discipline" score becomes a one-way lever.
- **Fix (exact):** add hand-written closed `inputSchema` objects to the `verify_task` entry in `src/farmbench/tools/registry/delegation.ts` and the `set_autonomy_policy` entry in `src/farmbench/tools/registry/labor-performance.ts` declaring `taskId`/`task_id`, `outcome` (enum `['ok','bad']`), `reviewerId`/`reviewer_id`, and `workerId`/`worker_id`, `reviewThreshold` (0..1), `autoVerify` (boolean). Validate `outcome` strictly (reject `'fail'` with `VALIDATION_ERROR`) and default `reviewerId` to `ORG_OWNER_ID` unless explicitly supplied (`registry/delegation.ts:89-94`). Keep `REQUIRED_TOOL_ARGS` alternatives for `taskId`.
- **Positive regression:** `verify_task {task_id:'TASK-0-5-1', outcome:'bad', reviewer_id:'W-owner'}` records `reviewed_bad` with owner reviewer; `set_autonomy_policy {worker_id:'W-003', review_threshold:0.6, autoVerify:true}` enables `nightAutoVerify` for a passing critical ticket.
- **Negative regression:** `outcome:'fail'` returns `VALIDATION_ERROR` with no state change; a bare `verify_task {task_id}` reviews as `W-owner`, not as a foreman; the Night pass still fails a critical unreviewed ticket closed when `autoVerify` is false.

### CD-04 — Standing-duty rotation and cadence are absent from the advertised `manage_workforce` schema

- **Evidence (source-verified + committed-artifact):** the handler reads `input['assignees']` and `numberArg(input,'intervalDays',1)` (`workforce.ts:95-99`, `:131-135`), and the JSON table lists both (`input-schema-fallbacks.json`), but `docs/reference/tools/labor-4.json:14-132` has neither property; `registry.ts#mutationToolArgKeys` drops them because `assignee`/`interval`/`day` are not in the description. Dispatch accepts them through `validationSchemaFor('labor', true)` (`registry.ts:638-650,884`).
- **Impact:** a schema-driven agent can book only a single assignee at the default 1-day cadence. Multi-hand rotations and custom intervals — the standing-roster capability the persona is built around — are undiscoverable.
- **Fix (exact):** give `manage_workforce` in `src/farmbench/tools/registry/workforce.ts` a hand-written closed `inputSchema` covering every action argument: `action` (enum of the nine actions), `task`/`chore`/`duty`, `herd_id`, `field_id`, `assignees` (array of worker ids), `worker_id`, `intervalDays` (integer 1..30), `duty_id`, `limit_cents` (integer ≥0), `specialty`, `certification`/`cert`. Keep `additionalProperties: false`; retain `dry_run` injection (domain `labor`).
- **Positive regression:** provider call `{action:'roster', task:'feeding_assist', assignees:['W-002','W-003'], intervalDays:3}` books one duty with two assignees and a 3-day cadence; `gaps` reports both.
- **Negative regression:** `intervalDays:31` or an unknown `specialty` returns `VALIDATION_ERROR` before any seam write; a malformed `assignees` value is refused rather than silently reduced to one worker.

### CD-05 — A default hire bypasses the seeded market skill ceiling

- **Evidence (source-verified; historical match LCF-08):** `src/farmbench/tools/registry/labor.ts:400-424` computes `marketSkillCeiling` only when `declaredSkillRaw !== undefined` (`:401-403`); `requestedSkill` defaults to 1 (`:418`); with no indexed candidate and no declared skill the result is skill 1.0 (`:422-424`) even when every candidate in the seeded pool is lower. `get_hire_market` (`:919-922`) publishes the lower candidate skills, so the readout and the default hire disagree. With an `index`, the candidate's skill is used (`:419-421`).
- **Impact:** a crew manager who omits `skill`/`index` — the simplest call — gets a fully skilled hand, skips the 14-day onboarding ramp (`labour-ramp.ts#onboardingRampDays:59`) and starts eligible for every 0.6-floor specialty without paying for training. The seeded-market quality/cost trade-off the docs advertise is bypassed.
- **Fix (exact):** in `hire_worker` (`labor.ts:400-424`), always compute the market ceiling when no indexed candidate is selected, and apply it to the default: use `Math.min(requestedSkill, maxCandidateSkill)` for the no-index path; keep the indexed path bound to `marketCandidate.skill`. Echo a discarded declared skill in `ignoredArgs` (the existing `ignoredHireArgs` at `:669-672`).
- **Positive regression:** for a seeded week whose pool max skill is 0.7, a default `hire_worker` produces skill 0.7, `onboardingRampDaysRemaining > 0`, and specialty assignment at 0.6 succeeds after one `train_worker`.
- **Negative regression:** omitting `skill` never yields a higher skill than declaring the same value in the same week; with an `index`, declared skill above the candidate is clamped and echoed.

### CD-06 — Caller-chosen `seasonPhase` prices hiring while being reported as ignored

- **Evidence (source-verified; historical match LCF-07):** `src/farmbench/tools/registry/labor.ts:360-380` lets `seasonPhase`/`season_phase` override the clock-derived phase and uses it for `hireMarketPoolSize`, `hireSurgeMultiplier`, `hiringCostCents` and `hireMarketWageAskCents`; `:660-664` then lists it under `ignoredArgs` when it differs. `get_hire_market` repeats the pattern (`:900-937`).
- **Impact:** a caller can select the off-peak pool and price during planting/harvest/calving crunch while the response claims the value was discarded. Hiring-cost and candidate-quality bands become caller-chosen rather than state-derived.
- **Fix (exact):** in both `hire_worker` and `get_hire_market`, price and draw exclusively from `onboardingPhaseForDay(state.clock.day)`; keep any requested phase only as an advisory echo in `ignoredArgs`, never as an input to `hireMarketPoolSize`/`hireSurgeMultiplier`/`hiringCostCents`.
- **Positive regression:** on a harvest day, `seasonPhase:'field'` still produces the harvest pool size and surge, and the response reports the requested phase as ignored.
- **Negative regression:** on a field day, `seasonPhase:'harvest'` does not change pool size, hire cost or wage ask; no surplus cost is charged.

### CD-07 — `noShowProb` is caller-trusted and decoupled from the reliability score

- **Evidence (source-verified):** `src/farmbench/tools/registry/labor.ts:520-569` accepts `reliabilityScore` (0.6–0.98) and `noShowProb` (0–0.4) independently; with no indexed candidate, `noShowProb` defaults to `1 - reliabilityScore` but an explicit value wins (`:551-569`). Both are written to the worker seam (`:647-658`). `src/farmbench/engine/task-assignments.ts#noShowProbFor:432-439` reads the seam value directly rather than deriving it from reliability, and `#rollTaskAttendance:525-562` uses it for seeded no-shows. `hireMarketCandidate` does return a consistent pair (`labour-management.ts:711-764`), but the declared path is not constrained by it.
- **Impact:** an agent can declare a high reliability score (cheapest hiring band) together with `noShowProb: 0`, collecting the quality and cost benefits of a reliable hand without any attendance risk. Seeded reliability and attendance become decoupled caller inputs; attendance streaks and `rollWorkerReliabilityNight` can be gamed before the first duty runs.
- **Fix (exact):** in `hire_worker`, after clamping reliability to the market ceiling, compute `noShowProb = 1 - reliabilityScore` unconditionally and store that; if the caller supplied `noShowProb`, echo it in `ignoredArgs` and do not write it to the seam. In `noShowProbFor`, prefer `1 - reliabilityScoreFor(state, workerId)` unless a migration seam explicitly marks an independent probability. Register/keep the `noShowProb` key in `handlerArgSurfaceFor` only as an echoed argument.
- **Positive regression:** hiring reliability 0.7 with `noShowProb: 0` stores `reliabilityScore = 0.7`, `noShowProb = 0.3`, and echoes `noShowProb: 0` as ignored.
- **Negative regression:** an indexed candidate's published reliability and no-show probability always agree; a caller value outside 0.6–0.98 / 0–0.4 still returns `VALIDATION_ERROR`.

### CD-08 — Manual `run_round` has no same-day/interval guard and mints duplicate duty completions

- **Evidence (source-verified):** `src/farmbench/engine/workforce.ts#runDutyRound:527-585` validates assignment and skill/availability and cash, posts `spec.costCents` each call, records care, then appends a completion with `nextDutyCompletionId` (`:307-317`, uses `uniqueNoticeId` against the existing set) and sets `lastDoneDay = clock.day`. It never checks `now - (duty.lastDoneYearIndex*365 + duty.lastDoneDay) < duty.intervalDays`. The Night path does check (`advanceStandingDuties:709-710`). `src/farmbench/engine/workforce.ts#dutyHoursForWorkerOnDay:948-974` sums every completion's hours on the day, and `createLaborSystem` consumes that sum for pay (`labor-system.ts:670-680`).
- **Impact:** repeated `run_round` calls in the same day/phase create multiple unique completions, charge the care cost each time, re-stamp the care ledger, and inflate booked duty hours and accrued wages. Dispatcher idempotency keys only block an identical `callId` with identical arguments, so distinct calls apply independently. This is a repeatable duplicate-completion/economic-leak path that the CW-03 fix closed only for the Night pass.
- **Fix (exact):** at the top of `runDutyRound` (after duty/worker lookup, before `pay()`), add `const now = clock.yearIndex*365 + clock.day; const last = duty.lastDoneYearIndex*365 + duty.lastDoneDay; if (now - last < duty.intervalDays) return { ok:false, state, code:'DUTY_NOT_DUE', data:{ dutyId, workerId, nextDueDay: last + duty.intervalDays } };` and register `DUTY_NOT_DUE` in `src/farmbench/tools/tool-codes.ts` (`DOMAIN_REJECTION_CODES`), with the tool echoing `enablingTool: 'manage_workforce action=gaps'`.
- **Positive regression:** after booking a duty with interval 3 on day 1, a `run_round` on day 2 returns `DUTY_NOT_DUE` with no cash or care-ledger change; day 4 succeeds exactly once.
- **Negative regression:** the Night pass still produces zero duplicate completions when the manual round already ran (same `lastDoneDay` guard), and a genuinely new interval still accrues duty hours once.

### CD-09 — Wages accrue on weather-paused orders that hold no operator

- **Evidence (source-verified; historical match LCF-06):** `src/farmbench/engine/labor-system.ts:585-615` counts `active`, `paused_weather` and non-no-show `paused_operator` orders at ~2 h/phase for `orderHoursByOperator`; `src/farmbench/engine/scheduler/work-orders.ts#orderHoldsOperator` (cited in `machinery-labor.md#Labor`) explicitly excludes weather and zone pauses because they release the operator. Owner-hour reporting already uses `orderHoldsOperator` (`workforce.ts#workWindowLabourStatus` / `capacity.ts#ownerHoursAfterBinding`), so hired and owner labour disagree about who is working.
- **Impact:** a bound hand is paid standby wages with zero progress during weather pauses (and operator pauses that are not no-shows). Over a season this inflates `wagesPayableCents` and NAV liabilities without output, skewing the profit reconciliation this persona is supposed to perform.
- **Fix (exact):** in `createLaborSystem`, derive payable order hours from `orderHoldsOperator(order)` (or document and charge an explicit standby policy with its own published pay rate) instead of the current status set at `:586-594`; keep `paused_operator` only when the hand is actually held. Recompute `hoursByOperator` and `bookedHours` from that set.
- **Positive regression:** a `paused_weather` order accrues 0 payable hours and 0 fatigue for its stamped hand, and `get_action_capacity` reports the hand as free.
- **Negative regression:** an `active` order still accrues 2 h/phase and the overtime premium; an `operator_no_show` pause accrues nothing.

---

## Low

### CD-10 — `APPROVAL_REQUIRED` carries no enabling-tool hint

- **Evidence (source-verified):** `src/farmbench/tools/registry/delegation.ts:305-322` maps rejection codes to `enablingTool` for `UNKNOWN_WORK_ORDER`, `WORK_ORDER_NOT_QUEUED`, `OPERATOR_EXHAUSTED` and `OPERATOR_NOT_QUALIFIED`, but not for `APPROVAL_REQUIRED` emitted at `delegation.ts:864,867`.
- **Impact:** an agent blocked by a spend limit is told only the code; the recovery tool (`manage_workforce action=spend_limit`) is not disclosed in the rejection, unlike every other delegation gate.
- **Fix (exact):** extend the rejection mapping with `result.code === 'APPROVAL_REQUIRED' ? { enablingTool: 'manage_workforce', argument: 'spend_limit', workerId } : {}`.
- **Positive regression:** an over-limit delegation returns `APPROVAL_REQUIRED` plus `enablingTool: 'manage_workforce'`; raising the limit within 10,000,000c and retrying succeeds.
- **Negative regression:** raising the limit above `MAX_SPEND_AUTHORITY_CENTS` returns the (registered, per CD-01) `AUTHORITY_EXCEEDED` without changing state.

### CD-11 — Capacity readout overstates bindable crew

- **Evidence (source-verified; historical match LCF-12):** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:348-389` sets `crew = 1 + employed` using only `worker.employed`, while `operatorQualifiedForOperation` (`scheduler/index.ts:299-318`) refuses injured, ill, exhausted and over-cap hands. `get_action_capacity` reports the same slot count.
- **Impact:** `get_action_capacity.schedulableCrew` can advertise hands dispatch will refuse, so the crew planner over-books work and discovers the gap only at activation.
- **Fix (exact):** in `capacityResourcesForState`, add a second field (e.g. `bindableCrew`) derived from hands passing `workerAvailable`, keep `crew` as the hours-basis count, and have `get_action_capacity` publish both; do not change `phaseCapacity` arithmetic without a golden review.
- **Positive regression:** with 5 hired and 2 injured, the readout shows 5 crew-hour hands and 3 bindable slots.
- **Negative regression:** an all-injured hired crew reports 0 bindable slots while owner capacity (`crew = 1`) remains available.

### CD-12 — Prompt symbol path `labor-ramp.ts` does not exist; owner is `labour-ramp.ts`

- **Evidence (source-verified):** prompt §4 names `src/farmbench/engine/labor-ramp.ts#onboardingRampDays`; the real file is `src/farmbench/engine/labour-ramp.ts` (`onboardingRampDays:55`, `FIELD_WORK_MIN_SKILL:14`, `ONBOARDING_HOURS_MULTIPLIER:21`). `lat.md/machinery-labor.md:55,59` uses the correct spelling. No runtime defect.
- **Impact:** an audit or tool following the prompt path literally reports a missing symbol; low discoverability drift only.
- **Fix (exact):** update the prompt/document reference to `src/farmbench/engine/labour-ramp.ts#onboardingRampDays` (and any generated doc shards referencing the misspelled path). No source change.
- **Positive regression:** a path-based lookup of `labour-ramp.ts#onboardingRampDays` resolves to the 14-day (peak +2) implementation.
- **Negative regression:** no `labor-ramp.ts` path is asserted as current in any doc.

### CD-13 — Owner-only Night path passes `delegationAdvanced = true` without calling `advanceDelegationNight`

- **Evidence (source-verified):** `src/farmbench/engine/labor-system.ts:623-634` calls `runNightDomainPasses(alone, clock, seed, isNight, ...)` when `state.labour === undefined`; `runNightDomainPasses:528` skips `advanceDelegationNight` when its `delegationAdvanced` argument is true. The hired-crew path calls `advanceDelegationNight` explicitly at `:649`. Standing duties and lifecycle tasks require employed hands (`setStandingDuty:361-363`), so no current owner-only state can contain them.
- **Impact:** currently latent — the documented "Night labour pass calls `advanceDelegationNight` on both hired-crew and owner-only farms" is not literally true, but there is no reachable owner-only roster/task to close. If a future seam allowed owner-managed lifecycle tasks, they would never close at Night.
- **Fix (exact):** in the owner-only Night branch, call `advanceDelegationNight(alone, seed)` before `runNightDomainPasses` and pass `delegationAdvanced = true` (or pass `false` to the helper so it advances once). Keep the hired-crew call at `:649` and the helper guard consistent.
- **Positive regression:** an owner-only state carrying a synthetic critical task closes it at Night with the same fail-closed rule as a hired-crew farm.
- **Negative regression:** a plain owner-only farm's Night hash and notices are unchanged (no seam present → `advanceDelegationNight` is a no-op).

---

## Resolved since prior audit

Verified against current source; these are not re-reported as open findings.

| Prior ID | Status | Current-source evidence |
|---|---|---|
| **CW-01** — `setSpendLimit` should reject limits above `MAX_SPEND_AUTHORITY_CENTS` with `AUTHORITY_EXCEEDED` | **Resolved** (guard present) but see **CD-01** | `workforce.ts:68` declares `MAX_SPEND_AUTHORITY_CENTS = 10_000_000`; `setSpendLimit:891-893` returns `AUTHORITY_EXCEEDED` before writing the seam. The guard works; the *code registration* is the new CD-01 defect. |
| **CW-03** — same-day duplicate duty completions/notices | **Resolved** in the Night pass | `workforce.ts#nextDutyCompletionId:307-317` uses `uniqueNoticeId` against existing completions; `advanceStandingDuties:709-710` skips a duty whose `now - last < intervalDays`; notices use `uniqueNoticeId` (`:727`, `:819`). The manual-round path still lacks the guard (reported separately as **CD-08**). |
| **CW-02 / F-CW-01** — matching specialty qualifies for dangerous work without a named safety certificate | **Still open** | reported as **CD-02**; `evaluateWorkSafety`'s `equipment_operation → equipment_training` branch has no live caller and `operatorQualifiedForOperation:388` returns true for non-spray operations. |

Historical leads consulted: the prompt's "Current implementation notes (post-remediation)" and the sibling `prompt_results/agent-readiness-v6/large-crew-multi-foreman-farmer/findings-and-fixes.md` (LCF-02, LCF-03, LCF-05, LCF-06, LCF-07, LCF-08, LCF-12). The named prior report in this exact folder did not exist at audit start (folder created by this run), so no prior crew-development text was treated as evidence. The one-shot withholding fix corresponding to sibling LCF-01 is present in current source (`labor-system.ts:651-666` filters to `justFailedTaskIds` before calling `failedReviewWithholdingCents`) and is therefore not re-reported.
