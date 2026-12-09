# Spray-hand findings

Ranked Critical / High / Medium / Low. No Critical or High findings were established from source.

## SH-01 — Certification pass probability divides by the machine-operator skill floor
- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/workforce.ts:1051` in `attemptCertification`
- **Why it matters:** `passProbability = CERT_EXAM_BASE_PASS_PROB * Math.min(1, worker.skill /
  WORKER_SPECIALTIES.machine_operator.minSkill)`. The spray hand's exam difficulty is keyed to the
  machine-operator constant. It is numerically identical today (both 0.6), but any future change to
  `machine_operator.minSkill` would silently change spray/WPS exam difficulty.
- Re-verified: `src/farmbench/engine/workforce.ts:1049-1051` (source-verified); both floors are 0.6 at `:32-33`.
- **Fix:** divide by `WORKER_SPECIALTIES.spray_hand.minSkill` when examining a spray credential, or
  by a per-certification specialty map; never by an unrelated specialty constant.
- **Positive regression:** with `machine_operator.minSkill` hypothetically changed, a spray exam
  pass probability is unchanged.
- **Negative regression:** an exam whose specialty floor is 0.6 yields pass probability 0.7 at
  skill 0.6, 0.35 at skill 0.3.

## SH-02 — Stale citation: American-spelling `labor-management.ts`
- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** prompt/reference cites `src/farmbench/engine/labor-management.ts`; the module on
  disk is `src/farmbench/engine/labour-management.ts` (`hireWorker:22`, `hireMarketCandidate:717`).
- **Why it matters:** documentation drift; an agent following the old path finds nothing.
- Re-verified: `glob src/farmbench/engine/labo*r-management.ts` resolves only `labour-management.ts`; `hireWorker` at `:22`, `hireMarketCandidate` at `:717`, `trainWorker` at `:514` (source-verified).
- **Fix:** update references to the British-spelling module; keep it the single hiring authority.
- **Positive regression:** a docs link check resolves `labour-management.ts`.
- **Negative regression:** no second `labor-management.ts` is introduced.

## SH-03 — Spray standing duty is a reservation only and never applies chemistry
- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/workforce.ts:551` `advanceSprayStandingDuties`
- **Why it matters:** the Night pass advances the window, rotates assignees and docks
  reliability/morale on no-show/late, but performs no spray application and touches no crop
  chemistry. A "spray duty" therefore cannot itself satisfy a crop-protection need; the agent must
  still book an explicit spray order. The prompt's scheduling stage implies the duty drives spray
  work.
- Re-verified: `src/farmbench/engine/workforce.ts:551-642` (source-verified) - the function only rotates assignees, advances `roundCount`, and docks reliability/morale/notices; no crop or chemical mutation. It is reached at Night through `advanceStandingDuties` (`:644-651`), called from `src/farmbench/engine/delegation.ts:424`.
- **Fix:** either (a) document the roster as a pure reservation and surface that in observations
  with a next-enabling tool (`spray_field`), or (b) have the roster emit a pending spray work order
  that the normal activation path binds and executes.
- **Positive regression:** a rostered spray hand with a due window either produces a bound spray
  order or an explicit "reservation only; book spray_field" notice.
- **Negative regression:** a no-show spray duty never mints crop protection or chemical savings.

## SH-04 — `setStandingDuty` is care-task-only; spray uses a separate roster
- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/workforce.ts:302` (`setStandingDuty`), `:381`
  (`setSprayStandingDuty`)
- **Why it matters:** docs that say `setStandingDuty` places a spray hand are stale; the spray
  roster is a distinct function and state seam.
- Re-verified: `src/farmbench/engine/workforce.ts:302-372` (`setStandingDuty`, `CareTask`-only) and `:381-460` (`setSprayStandingDuty`) (source-verified).
- **Fix:** update docs/observations to point spray rostering at `setSprayStandingDuty`.
- **Positive regression:** tool docs name `setSprayStandingDuty` for spray rosters.
- **Negative regression:** `setStandingDuty` rejects a spray task rather than silently mis-rostering.

## Not reported as defects
- `PPE_PROFILES`, `LABOUR_FILING_IDS` (`labour-compliance.ts:20,132`) and `heatInjuryFactor`
  (`safety-system.ts:73`) all exist with live callers (`labor-system.ts:62,798`).
- `SPECIALTY_FOR_OPERATION`, `SPRAY_REQUIRED_CERTIFICATION`, `WPS_REQUIRED_CERTIFICATION` and
  `operatorQualifiedForOperation` exist in `scheduler/index.ts:186-392`.

## New findings (enhancement pass)

## NEW-01 (Low) Spray roster validates availability with the feed-task hours, not the spray hours or the daily cap

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/workforce.ts:421` in `setSprayStandingDuty` - `workerAvailable(worker, CARE_TASK_SPECS.feed.hours)`.
- **Why it matters:** `CARE_TASK_SPECS.feed.hours` is `0.5` (`src/farmbench/engine/care.ts:59-65`), while a spray order is `2` base hours (`src/farmbench/engine/task-assignments.ts:114-120`). `workerAvailable` only checks `hours <= shiftHours * 1.5` (`src/farmbench/engine/labor.ts:452-463`); it never checks hours already worked today, and `withinOperatorDailyShiftCap` (`:523-541`) is not consulted. A hand already booked to the daily cap can therefore be made the spray-duty assignee; the roster is supposed to reserve real capacity (`src/farmbench/engine/workforce.ts:374-380`).
- **Exact fix:** validate with `TASK_KIND_SPECS.spray.baseHours` and `workerWithinDailyShiftCap(state, worker, TASK_KIND_SPECS.spray.baseHours)`, returning the existing `OPERATOR_EXHAUSTED`/shift-cap code with `enablingTool: 'rest_worker'`.
- **Positive regression:** a worker with less than 2 h of remaining daily cap is refused a spray roster slot.
- **Negative regression:** a rested worker with full cap is accepted exactly as today, and `advanceSprayStandingDuties` behaviour is unchanged.

## Enhancement pass summary

- SH-01: Confirmed (Low) - `src/farmbench/engine/workforce.ts:1049-1051`.
- SH-02: Confirmed (Low) - `src/farmbench/engine/labour-management.ts:22`, `:514`, `:717`.
- SH-03: Confirmed (Medium) - `src/farmbench/engine/workforce.ts:551-642`, reached via `delegation.ts:424`.
- SH-04: Confirmed (Low) - `src/farmbench/engine/workforce.ts:302-372`, `:381-460`.
- NEW-01: New (Low) - feed-task hours used for the spray roster availability check.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
