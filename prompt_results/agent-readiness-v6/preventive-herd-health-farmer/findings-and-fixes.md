# Findings and fixes — preventive herd-health farmer

Verdict: **Partially functional**. Technical support: functional core with defects. Economic viability: **not established** (source-only; no fixed-seed probe). All findings are **source-verified** unless labelled otherwise.

Severity key: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## Severity summary

| ID | Severity | Title |
| --- | --- | --- |
| PHH-12 | High | Empty/farm-wide `coveragePct=100` reported while disease protection is zero |
| PHH-13 | High | Programme vaccination locked to one pathogen and 365-day interval (≤25% coverage) |
| PHH-14 | Medium | 3 of 5 diagnostic results have no downstream decision consumer |
| PHH-15 | Medium | `allowEarly` implemented but unreachable through public schema |
| PHH-16 | Medium | SCC diagnostic induces mastitis + 4-day withdrawal on ~60% of dairy runs |
| PHH-8 | Low | Synthetic zero-excursion fridge → perfect cold chain on programme-only farm |
| PHH-11 | Low | `manage_livestock action=call_vet` does not stamp the care ledger |
| PHH-17 | Low | Ungated 1500c `pregnancy_check` route undercuts gated 1800c diagnostic |
| PHH-18 | Low | Dedicated health-status tool omits fridge/disease/care/enabling-tool fields |

No Critical findings were found by source inspection.

---

## PHH-12 — High — Empty/farm-wide coverage reported as 100 with no protection

**Evidence:** `src/farmbench/engine/herd-health-programme.ts#healthProgrammeCoverage` returns 100 when `total === 0` (line 496) and is farm-wide. The live disease caller `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` passes no `coveragePct` to `advanceHerdDisease` (lines 1139–1170), so `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` falls back to per-herd `programmeCoveragePct` (line 283), which returns `null` for no tasks (line 172) → `programmeMultiplier = 1` (no protection). The tool `get_herd_health_status` reports the farm-wide number for every herd (`src/farmbench/tools/registry/herd-health.ts` line 160). Doc `lat.md/livestock-systems.md` "Preventive herd health" claims farm-wide coverage is consumed by disease — drift from live code.

**Impact:** An agent with no programme (or one uncovered herd among many) reads `coveragePct:100` and believes the herd is protected; a deliberate-gap season is strictly cheaper with no warning. Materially misleading (High).

**Exact fix:** In `src/farmbench/tools/registry/herd-health.ts#invoke` for `get_herd_health_status`, replace `coveragePct: healthProgrammeCoverage(state)` with a per-herd value plus explicit labelling, e.g. `coveragePct: programmeCoveragePct(herd, state.clock)` (which is `null` when no tasks) and add `coverageBasis: 'per-herd'` plus a separate `farmCoveragePct: healthProgrammeCoverage(state)`. Import `programmeCoveragePct` from `livestock-disease.ts`. Update `lat.md/livestock-systems.md#Preventive herd health` to state that the live disease caller uses per-herd coverage.

**Regression scenarios:**
- Positive: schedule and complete all five tasks on herd A; `get_herd_health_status(herd=A).coveragePct` returns 100 and the Night disease draw for herd A uses multiplier 0.5.
- Negative: no tasks scheduled; tool returns `coveragePct: null` (or `0`) with `coverageBasis:'per-herd'`, and the Night disease multiplier is 1 — never a displayed 100 that implies protection.

---

## PHH-13 — High — Programme vaccination locked to one pathogen and a 365-day interval

**Evidence:** `src/farmbench/engine/herd-health-programme.ts#HEALTH_TASKS.vaccinate` sets `pathogen:'respiratory'` and `intervalDays:365` (lines 25–31). `src/farmbench/engine/livestock-disease.ts#pathogensForHerd` yields four pathogens (`respiratory, enteric, mastitis, lameness`) plus HPAI for dairy (15–20, 72–76), and new infections rotate via `pathogens[Math.abs(day + herd.id.length) % length]` (273–276). `VACCINATION_COVERAGE_PER_DOSE = 0.25` (82); `allowEarly` is schema-unreachable (PHH-15), so only one dose/year is possible via the tool. The alternate `animal-care` route accepts a caller `pathogen` (`animal-care.ts` 621) but has no programme/coverage semantics.

**Impact:** The persona's primary "never-sick" lever protects ~1/4–1/5 of pathogens at 25% coverage (~6% of overall infection hazard). Advertised preventive capability is materially ineffective for its stated edge (High).

**Exact fix:** Add a `pathogen` argument to `HEALTH_TASKS.vaccinate` handling: (1) accept `pathogen` in `run_herd_diagnostic` handler and engine options, defaulting to `'respiratory'`, validated against `HERD_PATHOGENS`/`DAIRY_ADDED_PATHOGENS`; (2) change `scheduleHealthProgramme`/`HealthTaskRecord` to key the vaccination task by `(kind, pathogen)` or add a `pathogen` field to the record; (3) set `intervalDays` from `VACCINATION_MIN_INTERVAL_DAYS` (30) so repeat doses can build coverage; (4) add `pathogen` to `TOOL_ARG_KEYS_BY_NAME['run_herd_diagnostic']`/`['schedule_health_programme']` in `src/farmbench/tools/input-schema-fallbacks.ts` so the provider can express it. Keep five-record cap and 30-day min interval in `vaccinateHerd`.

**Regression scenarios:**
- Positive: schedule `vaccinate` with `pathogen='enteric'` and run it four times ≥30 days apart; `vaccinationCoverageFor(herd,'enteric',clock)` reaches 1.0 and the enteric Night risk falls accordingly.
- Negative: an unknown pathogen string returns `UNKNOWN_TASK`/`VALIDATION_ERROR` and no charge/vaccination occurs; default `respiratory` behavior is unchanged for legacy calls.

---

## PHH-14 — Medium — Three diagnostic results have no decision consumer

**Evidence:** `healthProgramme.tasks[].result` is written (`herd-health-programme.ts` 273–285), copied on reschedule (139), validated (`invariants-extra.ts` 624–627) and returned, but no engine consumer uses `result` for `preg_check`, `lameness_score` or `fec` (grep for `healthProgramme`/`task.result` across `src/farmbench/engine`). Only `scc` (mastitis/treatment, 288–313) and `vaccinate` (immunity, 321–354) change herd state; the other three add only coverage credit.

**Impact:** Agent pays 1800/900/1200c for readouts that cannot trigger a drench, trim or breeding action. Partial mechanic / material friction (Medium).

**Exact fix:** Wire the missing consumers: (a) `fec` result above a published EPG threshold sets `drenchResistance`/a `deworm` care task via `runDrenchDecision`-equivalent logic in `herd-work.ts`; (b) `lameness_score` below a threshold stamps a `foot_trim` duty and a health delta via `herdDiscipline`; (c) `preg_check` result feeds `breeding.status`/`pregnancyCheckLivestock`. Alternatively, if readouts are intended to be advisory only, label them `advisory-projection` in `get_herd_health_status` and document that coverage — not the numeric result — is the benefit.

**Regression scenarios:**
- Positive: high FEC result produces a recorded drench/treatment with withdrawal; low lameness result produces a trim duty.
- Negative: a low FEC/healthy lameness result produces no treatment, no withdrawal and no sale block; results stay within `result ∈ [0,1]`.

---

## PHH-15 — Medium — `allowEarly` unreachable through public tool surface

**Evidence:** `runHealthDiagnostic` accepts `options.allowEarly` (`herd-health-programme.ts` 216–220, 244) and the handler reads `input['allowEarly'] === true` (`herd-health.ts` 104), but `allowEarly` appears nowhere in `src/farmbench/tools/input-schema-fallbacks.ts`, `ALL_TOOL_ARG_KEYS`, `VALIDATION_ARG_KEYS` (`registry.ts` 638–653) or the JSON fallback tables. Mutation dispatch uses a closed schema (`validationSchemaFor(domain,true)`, `registry.ts` 260–279), so a call carrying `allowEarly` is rejected before the handler.

**Impact:** Early diagnostics are impossible for a provider agent; only due-gated runs work. Hidden/dead capability (Medium).

**Exact fix:** Add `'allowEarly'` (and `'allow_early'` alias if desired) to `TOOL_ARG_KEYS_BY_NAME['run_herd_diagnostic']` in `src/farmbench/tools/input-schema-fallbacks.ts` and to `TOOL_ARG_ALIASES` in `registry-types.ts` if aliasing; ensure `toolArgSchema('allowEarly')` types it as boolean. Or delete the option from engine + handler if early runs are not intended. Add a parity assertion in `tests/unit/tool-schema-parity.test.ts` (not run in this audit).

**Regression scenarios:**
- Positive: with `allowEarly:true`, a not-yet-due task runs, charges once and records a result; `nextDueDay` is reported.
- Negative: with `allowEarly:false`/absent on a not-due task, `TASK_NOT_DUE` with no charge; an unknown key like `allowEarlyX` is rejected by the closed schema.

---

## PHH-16 — Medium — SCC diagnostic induces mastitis + withdrawal on ~60% of dairy runs

**Evidence:** `measuredScc = Math.round(80 + result*420)` with `result ∈ [0,1]` uniform (`herd-health-programme.ts` 267–289); mastitis threshold `MILK_SCC_THRESHOLDS.mastitis = 250` (`dairy-operations.ts` 1143). Trigger probability `P(result > (250-80)/420 ≈ 0.405) ≈ 0.595`. On trigger, `recordTreatment('mastitis', ..., (96/24)*4 = 16 ticks)` (294–303) blocks sale through `checkLivestockSaleAllowed`/`livestockSaleGate`.

**Impact:** A test marketed as preventive converts most dairy herds into a treated, sale-blocked state for 4 days; an agent may trigger withdrawal unknowingly. Material economic trap (Medium).

**Exact fix:** Either raise the SCC mapping floor so a normal result rarely crosses 250k (e.g. `measuredScc = 40 + result*300`, max 340k) so mastitis requires a genuinely high draw, or gate mastitis/treatment behind an explicit `treat` argument with its own cost and disclose `withdrawalTicks` in the pre-run `get_herd_health_status`. Publish the threshold/withdrawal probability in `lat.md/livestock-systems.md#Preventive herd health`.

**Regression scenarios:**
- Positive: a high seeded draw (>0.8) produces mastitis, a treatment and a 16-tick withdrawal that blocks milk sale; a low draw (<0.4) produces OD reading with no treatment.
- Negative: a normal herd that is repeatedly SCC-tested on the same day is not charged twice (due gate) and never gets a withdrawal from a below-threshold reading.

---

## PHH-8 — Low — Synthetic zero-excursion fridge reports perfect cold chain

**Evidence:** `src/farmbench/engine/herd-work.ts#herdWorkFor` returns `{fridgeTempC:4, fridgeExcursions:0}` when no seam (107–118); `advanceHerdWorkNight` skips powered farms with no seam (625–627); `get_herd_status` reads via `herdWorkFor` (`foundation.ts` 315, 410–413); `runHealthDiagnostic` materializes the seam only into a local `nextState` (`herd-health-programme.ts` 321–330).

**Impact:** A programme-only powered farm that never books `manage_herd_work` and never has an outage reports a perfect fridge and every vaccination succeeds with efficacy 1. Low (localized synthetic-read drift); noted as still open in prior audit notes.

**Exact fix:** Persist a real fridge seam when a health programme is scheduled or a vaccination is booked: in `scheduleHealthProgramme` and in the vaccinate branch of `runHealthDiagnostic`, write `extendedSystems.herdWork = herdWorkFor(state)` into the returned state (not just a local variable). Alternatively make `advanceHerdWorkNight` always persist a temp/excursion meter (remove the powered-no-seam early return) so the readout is backed by a real Night-advanced value.

**Regression scenarios:**
- Positive: book a vaccination on a powered farm; a fridge seam with `fridgeTempC` and `fridgeExcursions` is persisted and advanced each Night.
- Negative: with power out for ≥2 nights, `fridgeExcursions` increments and `vaccineEfficacy` decays; `get_herd_status.fridge` reflects the persisted count, not a synthetic zero.

---

## PHH-11 — Low — `manage_livestock action=call_vet` does not stamp the care ledger

**Evidence:** `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` (full file, 1–100) has no `recordCareTask` import or call; contrast `animal-care.ts` 603 and `herd-health-programme.ts` 356–361. `careStatus` derives `daysSinceVet`/neglect from the care ledger (`care.ts` 399–449).

**Impact:** A paid vet visit through this route leaves `daysSinceVet` stale, so care/alerts and any health penalty tied to vet recency do not reflect it. Low.

**Exact fix:** In `callVetLivestock`, call `recordCareTask(state, herdId, 'vet', state.clock)` (care task id from `CARE_TASKS`) on the successful branch and thread the returned state into the existing `adjustReputation`/ledger return, mirroring `animal-care.ts` 603.

**Regression scenarios:**
- Positive: after `call_vet`, `careStatus(herd, clock).lastVetDays === 0` and no vet-related neglect reason appears.
- Negative: a healthy herd returns `VALIDATION_ERROR` with no vet fee charged and no care stamp; a missing vet script returns `VET_SCRIPT_REQUIRED`.

---

## PHH-17 — Low — Ungated 1500c pregnancy-check route undercuts gated 1800c diagnostic

**Evidence:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#pregnancyCheckLivestock` charges `FEE_CENTS = 1500` (689), records a `preg_check` outcome via `recordHealthTaskOutcome` (720–726) with no skill/cert/due gates; `run_herd_diagnostic kind=preg_check` charges 1800c and enforces skill, `vet_assistant` cert and due gate (`herd-health-programme.ts` 229–257). Both are provider-visible.

**Impact:** An agent can skip the programme's skill/cert requirement and pay less for the same recorded readout. Low (localized route inconsistency).

**Exact fix:** Route `pregnancy_check` through `runHealthDiagnostic` (or apply the same `minSkill`/`VET_ASSISTANT_CERTIFICATION`/`taskIsDue` gates and set `FEE_CENTS = HEALTH_TASKS.preg_check.costCents`), and document the alternate route in `lat.md/tool-plumbing.md#Livestock action tables`.

**Regression scenarios:**
- Positive: `manage_livestock action=pregnancy_check` and `run_herd_diagnostic kind=preg_check` charge the same engine price and enforce the same gates.
- Negative: an uncertified hired hand is rejected with `CERT_REQUIRED` on both routes; a not-due `preg_check` returns `TASK_NOT_DUE` on both.

---

## PHH-18 — Low — Dedicated health-status tool omits fridge/disease/care/enabling-tool fields

**Evidence:** `get_herd_health_status.invoke` returns only `{herdId, tasks, due, coveragePct}` (`herd-health.ts` 153–161). Fridge/disease/care/sale eligibility live in `get_herd_status` (`foundation.ts` 410–419, 488) and alerts in `get_observation`; enabling-tool hints come from `herdHealthAlerts`/`herdWorkAlerts` (`observe-views.ts` 5047/5073).

**Impact:** An agent calling only the tool named "herd health status" cannot see cold-chain or disease state; the three-tool orientation requirement is implicit. Low (documentation/schema drift).

**Exact fix:** Extend `get_herd_health_status` response with `fridge: {tempC, excursions}`, `disease/herdQuarantined`, `care: careStatus(...)`, and `enablingTool:'run_herd_diagnostic'` per due task, or rename the tool to `get_health_programme_status` and document that `get_herd_status` is the authoritative health/cold-chain read.

**Regression scenarios:**
- Positive: a cold-chain excursion is visible from `get_herd_health_status` alone, with `enablingTool:'manage_herd_work'`.
- Negative: with no livestock, the tool is unavailable and `TOOL_NOT_AVAILABLE` names `buy_livestock` as enabling tool.

---

## Resolved since prior audit

Source-verified in **current** code (prior notes in prompt section 7 treated as historical leads):

1. **PHH-6 resolved — `taskIsDue` gate returns `TASK_NOT_DUE`.** `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` lines 243–257 call `taskIsDue` (421–444) and return `{ok:false, code:'TASK_NOT_DUE', nextDueDay}` when not due (unless `allowEarly`, which is schema-unreachable — PHH-15).
2. **PHH-4 resolved — `routineOperatorSkill` replaces caller skill.** `src/farmbench/tools/registry/herd-health.ts` line 91 uses `routineOperatorSkill(state, operatorId)` and echoes caller `operatorSkill` in `ignoredArgs` (92–93); `src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill` (132–142) derives skill from owner/worker state only.
3. **Cold-chain Night-live resolved.** `advanceHerdWorkNight` is invoked from `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts` 547), which runs from `createLaborSystem` at night for both owner-only (628–634) and hired-labour (1174) farms.
4. **New symbol verified live:** `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` (145–154) has real callers in `src/farmbench/tools/livestock/registry-livestock.ts` (2617, 2797) — not a dead helper.

Still open from prior notes: PHH-8 (Low), PHH-11 (Low) — both re-verified above as source-verified open.
