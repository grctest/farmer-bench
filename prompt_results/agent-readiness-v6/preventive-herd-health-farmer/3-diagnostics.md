# Stage 3 — Diagnostics

Gate verdict: **Partially functional** (source-verified). Skill/cert
authority is state-derived (historical PHH-4 fix verified in source), but
`allowEarly` bypasses due gating and two of five results are dead.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `run_herd_diagnostic herdId kind operatorId?` | herd-health order 94.2, M/A/E, livestock-gated | `runHealthDiagnostic` | task complete + result; SCC→treatment; vaccinate→vaccinateHerd; care stamp | none (sync) | healthProgramme.tasks, treatments (dairy), vaccinations | result/scc/mastitis/vaccineEfficacy fields | veterinary/cash per kind | tools/registry/herd-health.ts:51-133; engine/herd-health-programme.ts:211-413 | source-verified | Partial (High bypass) |

## Trace

- **Skill authority (PHH-4 fix verified):** tool ignores caller
  `operatorSkill` (echoed in ignoredArgs, herd-health.ts:92–93,116,128)
  and derives skill via `routineOperatorSkill(state, operatorId)`
  (routine-husbandry.ts:125–135): owner/empty → 1.0; named worker → their
  persisted skill, unknown id → 0. Named-worker path additionally requires
  available + `stockperson` specialty else `OPERATOR_NOT_QUALIFIED`
  (:74–90). Unknown operatorId *not* matching owner: namedWorker
  undefined → skill 0 → SKILL_TOO_LOW for all kinds (min 0.4) — forged ids
  fail closed ✓. Empty operatorId = owner at skill 1.0 — by design.
- **Certification:** vaccinate/preg_check with a named worker require
  `vet_assistant` cert when certifications array is passed
  (programme.ts:234–240); tool passes namedWorker.certifications only when
  worker exists (:105–107) — owner path (undefined) skips cert check
  entirely. Owner vaccinating without vet_assistant is allowed (owner
  exemption, documented in code comment :220). Acceptable.
- **Due gate bypass (High):** `allowEarly: input['allowEarly'] === true`
  (herd-health.ts:104) forwarded to engine (programme.ts:246) skips
  TASK_NOT_DUE completely — including same-day repeats after completion.
  Combined with stage 2 reschedule reset, intervals are unenforceable
  against a determined agent. Repeat charges each time; care stamp
  dedupes same-tick health delta (care.ts:534) but ledger charges stand.
- **Costs/floors:** HEALTH_TASKS (:24–56): vaccinate 2500c/365d/0.4,
  preg_check 1800/60/0.6, lameness 900/30/0.5, fec 1200/90/0.5,
  scc 800/30/0.6. Cash checked before roll (:260). Balanced
  veterinary/cash posting (:364–380), cash re-derived from ledger (:400) ✓.
- **Result consumers (per kind):**
  - `scc` (dairy only): measured 80+result·420k; >250k mastitis →
    `recordTreatment` with milk-withdrawal ticks and `mastitisSccUplift`
    (:290–315) — **live**: treatment blocks milk sale via withdrawal gate.
    Non-dairy herds: result recorded, no effect, still charged. Medium.
  - `fec`: result feeds herd-work drench via `derivedFec`
    (registry/herd-work.ts:53–75: fecEpg = result·1500, daysSinceFec from
    task stamp) → `drenchEfficacy` in runDrenchDecision — **live** ✓.
    Caller fecEpg args ignored+echoed (:180–190) ✓.
  - `preg_check`: result = uniform 0–1 (:270–274); maps to care 'inspect'
    (:67). No consumer found setting breeding/pregnancy state (breeding is
    herd-aggregate status; separate `pregnancy_check` husbandry action
    exists — not traced in depth). Dead readout: Medium.
  - `lameness_score`: result recorded, care 'foot_trim' healthDelta
    applies care.ts:88–106 spec (+1 health) regardless of result value.
    The *score* drives nothing (no hoof-trim session gating). Dead: Medium.
  - `vaccinate`: stage 4.
- **Noise/seeding:** single uniform draw on 'health.treatment' day-stamped
  (:263–274) — same herd+kind+day rerun (allowEarly/reschedule) returns
  the *same* result value but charges again and re-stamps completion.
  Deterministic repetition without new information. Medium.
- Care stamp: every diagnostic calls `recordCareTask(...HEALTH_TASK_CARE_TASK)`
  (:358–363) — preg_check/scc both map to 'inspect' (shared tick dedupe:
  running preg_check then scc same phase → second care stamp no-ops for
  healthDelta but diagnostic still charges — acceptable layering).
- Duplicate SCC treatment: treatment id `scc-Y-D` (:303) deterministic per
  day — same-day rerun appends a second treatment record with same
  sourceId? recordTreatment dedupe not verified here; treatments array
  append (:313) unconditional — duplicate withdrawal courses possible via
  allowEarly. Medium (part of PHH-A).

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective — SCC/FEC live,
preg/lameness dead, non-dairy SCC dead · Observable ✓ · Settled ✓ per call ·
Repeatable — same-day repeats charge without new draws.
