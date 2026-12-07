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
- **Fix:** update docs/observations to point spray rostering at `setSprayStandingDuty`.
- **Positive regression:** tool docs name `setSprayStandingDuty` for spray rosters.
- **Negative regression:** `setStandingDuty` rejects a spray task rather than silently mis-rostering.

## Not reported as defects
- `PPE_PROFILES`, `LABOUR_FILING_IDS` (`labour-compliance.ts:20,132`) and `heatInjuryFactor`
  (`safety-system.ts:73`) all exist with live callers (`labor-system.ts:62,798`).
- `SPECIALTY_FOR_OPERATION`, `SPRAY_REQUIRED_CERTIFICATION`, `WPS_REQUIRED_CERTIFICATION` and
  `operatorQualifiedForOperation` exist in `scheduler/index.ts:186-392`.
