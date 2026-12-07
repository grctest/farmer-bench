# Findings and fixes - preventive herd-health farmer

Ranked. Every finding is source-verified. No runtime probe was run.

## Summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 3 |

---

## PHH-A

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`
  (lines 275-281, 323-356)
- **Why:** when a `vaccinate` diagnostic is due and cold-chain efficacy makes `coldChainRoll <
  efficacy` false, the task is still marked `status: 'complete'` with `lastDoneYearIndex/Day = now`
  and the full 2500-cent veterinary charge posts, but `vaccinateHerd` is never called. Because
  `taskIsDue` schedules a completed task off `lastDone + intervalDays` (365 for `vaccinate`), the
  herd stays unprotected for a full year and the agent is charged anyway. The response does expose
  `vaccineEffective: false`, so the failure is visible, but the only retry is the undocumented-in-
  schema `allowEarly: true`.
- **Exact fix:** in `runHealthDiagnostic`, when `kind === 'vaccinate'` and `effective === false`, do
  not advance `lastDoneYearIndex/Day` for the task (keep the prior due date) or set status back to
  `'scheduled'`, and skip or post a reduced charge; alternatively surface `nextRetryDay` in the
  result `data`.
- **Positive regression:** seed a farm with one fridge excursion (efficacy 0.9) and a forced
  cold-chain roll above 0.9; assert the vaccination task remains due within 1 day, the herd has no
  new vaccination record, and the charge is either absent or clearly marked as a failed dose.
- **Negative regression:** with efficacy 1.0 and a roll below 1.0, assert the task completes, a
  vaccination record exists, and exactly one 2500-cent veterinary entry posts.

---

## PHH-B

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (call at 1103-1131) ->
  `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`
- **Why:** `advanceHerdDisease` accepts optional `coveragePct` and `vaccineEfficacy` (documented as
  fed from `healthProgrammeCoverage` / cold chain), but the only live caller passes neither. The
  engine therefore falls back to per-herd `programmeCoveragePct` (`livestock-disease.ts:283`) and
  stored record efficacy, while `get_herd_health_status` reports the farm-wide
  `healthProgrammeCoverage`. The agent is shown one coverage number and the risk model uses another;
  cold-chain efficacy is likewise display-only after administration.
- **Exact fix:** pass `coveragePct: healthProgrammeCoverage(state)` and
  `vaccineEfficacy: vaccineEfficacy(state)` (or a deliberate per-herd value) into the
  `advanceHerdDisease` call in `livestock-tick.ts`, or remove the unused optional inputs and have
  the read tool report the same per-herd value the engine uses.
- **Positive regression:** construct two herds with identical seed where farm-wide coverage is 100
  but one herd has no tasks; assert the read tool and the disease risk use the same coverage value.
- **Negative regression:** with a farm-wide coverage of 0 and a herd with a complete programme,
  assert infection probability matches whichever value is documented as authoritative.

---

## PHH-C

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` (592-594),
  `src/farmbench/engine/herd-work.ts#herdWorkFor` (105-116)
- **Why:** on a powered farm with no `herdWork` seam, `advanceHerdWorkNight` returns state unchanged,
  and `herdWorkFor` synthesizes `fridgeTempC: 4, fridgeExcursions: 0`. A programme-only farm that
  never mustered therefore reports a perfect cold chain and efficacy 1.0 without materializing any
  tracked fridge. (Prior PHH-8.)
- **Exact fix:** materialize the seam on first read or first vaccination (as `runHealthDiagnostic`
  already does for vaccination, `herd-health-programme.ts:324-332`) so `fridgeTempC` reflects the
  real Night check.
- **Positive regression:** powered farm, no prior herd work, run one Night; assert
  `extendedSystems.herdWork` exists with a temperature from `checkVaccineFridge`.
- **Negative regression:** powered farm with a healthy fridge; assert efficacy stays 1.0 and no
  excursion alert fires.

---

## PHH-D

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` (22-98)
- **Why:** the vet route clears disease, raises health by 10, and posts an 8000-cent (x reputation)
  fee, but never calls `recordCareTask`, so the care ledger, duty coverage, and `herdIsNeglected`
  do not reflect the visit. (Prior PHH-11.)
- **Exact fix:** call `recordCareTask(next, herdId, 'vet', state.clock)` before returning, and carry
  the resulting state into the result.
- **Positive regression:** call `call_vet`, then assert `careStatus` shows a `vet` claim for the
  current tick and `herdIsNeglected` is false.
- **Negative regression:** call `call_vet` twice in the same tick; assert the second is rejected by
  the care claim guard rather than double-charging.

---

## PHH-E

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/animal-care.ts` (610-620) ->
  `src/farmbench/engine/livestock-disease.ts#vaccinateHerd` (361-388)
- **Why:** the care route computes `effective = coldChainRoll < efficacy` but calls
  `vaccinateHerd(candidate, pathogen, clock)` with no efficacy argument, so the stored record gets
  the default `efficacy = 1`. Ongoing `vaccinationCoverageFor` then trusts a full-efficacy dose even
  when the cold chain was degraded. The programme route passes efficacy correctly
  (`herd-health-programme.ts:349-354`), so the two routes disagree.
- **Exact fix:** pass `efficacy` as the fourth argument at `animal-care.ts:615-619`.
- **Positive regression:** with efficacy 0.5 and a roll of 0.4, assert the stored vaccination record
  has efficacy 0.5 and `vaccinationCoverageFor` returns 0.125 for one dose.
- **Negative regression:** with efficacy 1.0, assert the stored record has efficacy 1 and coverage
  0.25.
