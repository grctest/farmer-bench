# Findings and fixes — routine-procedures farmer (v3 fresh audit)

Severity: **Critical** crashes a run or blocks acquiring the needed herds; **High** advertised pillar dead or misleading; **Medium** real but hidden/inert mechanic; **Low** doc/schema drift. Status: **NEW** first recorded here, **FIXED** verified working now, **still-open** needs external data/decision.

All findings were re-derived from current source and seed-1 dispatcher probes; no v1/v2 routine-procedures folder existed. Probe evidence is summarized inline; no source files were modified.

---

## F1 — Critical — NEW — Adult cattle purchase crashes the first Night tick

**Evidence.** `buy_livestock {species:'beef_cow_calf', head:10, adult:true}` succeeds, then the first `end_phase` cascade throws `TypeError: genetics record H-002-P0-1-1 is invalid` from `assertStateInvariants`. The same purchase without `adult` completes a 365-day year.

**Root cause.** `src/farmbench/tools/livestock/registry-livestock-sales.ts:879-880` sets `ageDays >= 450` for `adult:true`; `:989-992` computes `bornOrdinal = yearIndex*365 + day - ageDays` and `bornYearIndex = Math.floor(bornOrdinal/365)`, which is negative at opening; `:994+` appends a genetics record with that year. `src/farmbench/engine/state/invariants-advanced-systems.ts:869` (`assertGeneticsRecord`) rejects it via `optionalDate` (`:1094`, `isYear` must be >= 0).

**Fix.** Clamp `bornYearIndex = Math.max(0, ...)` and `bornDay` into 1..365 in `registry-livestock-sales.ts:989-992`, or skip genetics records for adult purchases. Add a regression test that buys adult cattle and ends a day.

---

## F2 — High — NEW — Skill gate is caller-trusted and defaults to a free pass

**Evidence.** `manage_livestock {action:'dehorn'}` with no operator cleared the 0.6 floor and posted $220. `manage_livestock {action:'dental', skill:0.2}` returned `SKILL_TOO_LOW`; `skill:0.9` succeeded. `hire_worker {}` returned W-1 at skill 1; certification raised it to 1.1.

**Root cause.** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1248`: `const skill = numberArg(input, 'skill', worker?.skill ?? 1)`. The caller can assert skill, and the absence of an operator defaults to 1 (above all floors). `src/farmbench/engine/routine-husbandry.ts:119-121` correctly compares the number but cannot know it is untrusted.

**Fix.** Use only `worker.skill` when `operatorId` is given; otherwise use a named owner-skill constant from state. Remove `skill` from the accepted arg keys (see F8). Require `stockperson` specialty or a safety certificate for dehorn/castrate (F6). Add tests for caller override, low-skill operator, and no-operator dental.

---

## F3 — High — NEW — Complications carry no treatment, withdrawal, or extra cost

**Evidence.** A variant-seed `tag_id` complication produced `healthPct 100 -> 95`, `welfare 80 -> 79`, `treatments: undefined`, and a single ledger posting (the base fee only).

**Root cause.** `src/farmbench/engine/routine-husbandry.ts:140-170` sets `complication` and `healthPct` only; no `recordTreatment`, no withdrawal ticks, no complication ledger line. The `ProcedureResult` (`:94-100`) and handler result (`registry-livestock-husbandry.ts:1260-1274`) expose only a boolean/cost.

**Fix.** On complication: call `recordTreatment` (`src/farmbench/engine/livestock-health.ts:32`) with a procedure-specific withdrawal, post a `complicationCostCents`, add `followUpDue` to the record, alert via `buildObservation`, and route follow-up through `manage_livestock action=treat`. Scale complication probability by `herd.head`.

---

## F4 — High — NEW — 20-record cap silently ends the procedure year

**Evidence.** A 365-day probe with procedures every 3 days: 20 successes, then 101 consecutive `RECORD_CAP_EXCEEDED` rejections.

**Root cause.** `MAX_PROCEDURES_PER_HERD = 20` (`src/farmbench/engine/routine-husbandry.ts:86`) and the early return at `:123-125`; `src/farmbench/engine/state/invariants-extra.ts:399-411` enforces the cap.

**Fix.** Make the 20-record array a bounded ring (drop oldest, append newest) or roll records by `yearIndex`; keep the invariant cap. Surface "records full" in observation.

---

## F5 — Medium — NEW — No read tool or observation for procedure catalog, dues, gaps, or records

**Evidence.** `get_herd_status` output has no `procedures` key; `get_observation` shows herd health/treatments/readiness but no procedure alert; only `manage_livestock inspect` raw-dumped the record. `get_herd_guide` is housing-only.

**Root cause.** `src/farmbench/tools/registry/foundation.ts:142-225` (`herdStatus`) omits `procedures`; `src/farmbench/engine/observe.ts:684-830`, `:915-945` has no procedure alerts; no procedure read tool is registered in `src/farmbench/tools/livestock/livestock.ts`.

**Fix.** Add `routineProcedureAlerts` to `routine-husbandry.ts`, call from `buildObservation`, add a `get_routine_procedure_status` tool, and add a short `procedures` projection to `herdStatus`.

---

## F6 — Medium — NEW — Stockperson specialty and certification exams do not gate procedures

**Evidence.** `manage_workforce action=certify` raised worker skill and granted `equipment_training`; `setWorkerSpecialty stockperson` is accepted, but `routineProcedureHusbandry` reads neither seam.

**Root cause.** `src/farmbench/engine/workforce.ts:27` (`WORKER_SPECIALTIES.stockperson`), `:378` (`setWorkerSpecialty`), `:402` (`attemptCertification`) exist; `registry-livestock-husbandry.ts:1243-1256` consults only `worker.skill` and `workerId`.

**Fix.** Gate dehorn/castrate on `workerSeams.specialty === 'stockperson'` or a named safety certificate; derive skill via `workerSkillFactor` (`workforce.ts:511`). Return enabling-tool-coded rejections.

---

## F7 — Medium — NEW — Procedure downstream signal is economically inert

**Evidence.** Seed-1 365-day with-vs-without procedures: NAV 21,148,213 vs 21,178,013 — exactly the -$29,800 fee total. Welfare's health channel is `round(healthPct*0.2)` (`:101`), so +1/+2 deltas rarely change the integer; sale gates read treatments/quarantine, not procedures.

**Root cause.** `src/farmbench/engine/livestock-welfare.ts:81-149` has no procedure channel; `src/farmbench/engine/livestock-husbandry.ts:98+` (`herdDiscipline`) ignores `herd.procedures`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:435-450` reads welfare only via health/density/care.

**Fix.** Add `husbandryProcedureScore` to `routine-husbandry.ts`, fold into `herdWelfare` as a bounded channel and into the sale multiplier, add a Night discipline credit, and publish a with-vs-without NAV regression.

---

## F8 — Low — NEW — Provider schema omits `skill`; dispatch validation accepts it

**Evidence.** `input-schema-fallbacks.json` per-tool keys for `manage_livestock` include `operator_id` but not `skill`; `ALL_TOOL_ARG_KEYS` includes `skill`. Dispatch validation uses broad `validationSchemaFor` without `additionalProperties:false`, so `skill:0.9` passes.

**Root cause.** `src/farmbench/tools/registry.ts:208-231` (`validationSchemaFor`) vs `:233-248` (`fallbackInputSchema`); `src/farmbench/runner/tool-validation.ts:33-56` picks `validationInputSchema` first.

**Fix.** Once F2 removes caller-trusted skill, drop `skill` from `ALL_TOOL_ARG_KEYS`/`COMMON_TOOL_ARG_KEYS`; otherwise add it to per-tool fallback keys so native callers see it.

---

## F9 — Low — NEW — Prompt citation drift for `assessTreatmentPrecision`

**Evidence.** Prompt section 4 names `src/farmbench/engine/livestock-health.ts#assessTreatmentPrecision`; the symbol is exported from `src/farmbench/engine/livestock-husbandry.ts:688` and imported by `registry-livestock-husbandry.ts:27`. `livestock-health.ts` owns `recordTreatment:32`, `withdrawalTicksRemaining:62`, `checkLivestockSaleAllowed:88`.

**Fix.** Correct the prompt/doc reference; no runtime change.

---

## Verified working (post-v2 fixes still good)

- **V1 — ledger-derived cash for procedures.** `applyRoutineProcedure` posts `veterinary`/`cash` and sets `finance.cashCents` from `accountBalanceCents(ledger,'cash')` (`routine-husbandry.ts:148-156`, `:178-180`). Probe confirmed cash == ledger after dehorn.
- **V2 — vet/pregnancy/birth-assist fee postings derive cash from ledger.** `registry-livestock-husbandry.ts:537-604`, `:607-762`, `:766-824`; probe confirmed the pregnancy-check posting and cash derivation.
- **V3 — still-open (external).** Profitability floors / fixed-cost-yield calibration remain unimplemented by design (`lat.md/agent-readiness.md#Final remediation pass`); this audit's with/without-procedure probe is additional evidence that no procedure ROI exists yet. Do not close with arbitrary constants.

## Cross-persona residual (out of scope, noted for completeness)

The related v2 `cow-farmer` audit's `hoof_trim` finding concerns the **mustered** `manage_herd_work` session (`lat.md/livestock-systems.md#Herd-work days`), which prompt section 5 excludes. It is distinct from the per-animal `manage_livestock action=hoof_trim` audited here (which posts and settles).
