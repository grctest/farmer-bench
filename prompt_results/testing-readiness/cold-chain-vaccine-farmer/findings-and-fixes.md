# Findings and fixes — cold-chain-vaccine-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

Ranking: **Critical** (money mint / state corruption), **High** (material compliance gap or economically exploitable), **Medium** (partial mechanic / hidden state), **Low** (localized drift), **Design** (specification or documentation divergence).

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| CC-1 | Medium | SV | A failed cold-chain roll completes the health task, and programme coverage halves disease risk despite zero effective vaccination record |
| CC-2 | Low | SV | `healthProgrammeCoverage` returns 100 for an empty programme and counts completed-but-failed tasks as covered |
| CC-3 | Design | SV | `vaccineEfficacy` is re-exported from two modules with no divergence today |

---

### CC-1 — Failed vaccination still earns programme risk reduction (Medium) [SV]

**Where:** engine/herd-health-programme.ts#runHealthDiagnostic :264-277, :311-335; #healthProgrammeCoverage :462-472; engine/livestock-disease.ts#advanceHerdDisease :199-203; engine/livestock-health.ts#healthCoverageRiskFactor :139-143

**Observed:** `runHealthDiagnostic` charges the dose and marks the task `complete` even when `coldChainRoll >= efficacy`; `vaccinateHerd` is skipped, so `herd.vaccinations` stays empty. Programme coverage nevertheless rises and feeds a 0.5 risk multiplier into the next disease roll. No runtime tick probe was run.

**Impact:** An agent can claim coverage from an ineffective dose and receive a real hazard reduction without a vaccination record.

**Proposed fix (prose only):**

1. Add an `effective` field on `HealthTaskRecord` for vaccination tasks; set it to `vaccineEffective` and count a vaccination task as done in `healthProgrammeCoverage` only when `effective === true`.
2. On a failed roll, leave the task `due` (or `status:'failed'`) with a `nextDueDay` so the agent must re-dose, while still charging the wasted dose and recording `vaccineEffective:false`.
3. Add a regression with 10 excursions that runs a vaccination, asserts no `herd.vaccinations` record, and asserts the next disease hazard uses programme coverage 0 for that task.

**Cross-reference:** `lat.md/livestock-systems.md#Preventive herd health`; `lat.md/livestock-systems.md#Disease and health`.

---

### CC-2 — Coverage readout conflates 'task done' with 'dose effective' (Low) [SV]

**Where:** engine/herd-health-programme.ts#healthProgrammeCoverage :462-472, #dueHealthTasks :423

**Observed:** `total===0 → 100` keeps unmanaged herds neutral, but an ineffective completed task also counts. The diagnostic envelope is truthful (`vaccineEffective:false`), so this is a derived-readout issue.

**Impact:** Misleading agent observation and the input to CC-1.

**Proposed fix (prose only):**

1. Split the readout into `taskCoveragePct` and `effectiveVaccinationCoveragePct`; feed the latter (from `livestock-disease.ts#vaccinationCoverageFor`) to the risk multiplier and keep the former for scheduling alerts.

**Cross-reference:** `lat.md/livestock-systems.md#Preventive herd health`.

---

### CC-3 — Dual export path for the efficacy function (Design) [SV]

**Where:** engine/vaccine-efficacy.ts#vaccineEfficacy :6; re-export engine/herd-work.ts:29; consumers herd-health-programme.ts:18, tools/registry/herd-work.ts:13, tools/registry/animal-care.ts:32

**Observed:** Both paths forward the same function; no formula drift found. Recorded to prevent a future copy from diverging.

**Impact:** No current exploit; maintenance risk.

**Proposed fix (prose only):**

1. Keep the re-export but add a unit assertion that the two imported bindings are reference-identical.

**Cross-reference:** `lat.md/livestock-systems.md#Herd-work days#Vaccine efficacy after fridge excursions`.

---

## Now fixed / resolved since the 2026-11-27 report

No prior finding was resolved: efficacy decay, the effective-dose record rule, the coverage readout and the dual export are unchanged in current source (source-verified on re-run).

## Verified as guarded (fixes must not break these)

- `vaccineEfficacy` decays 0.1 per excursion and floors at zero [RP] (`vaccine-efficacy.ts:6-9`).
- Failed roll calls no `vaccinateHerd` and writes no vaccination record (`herd-health-programme.ts:311-335`).
- Diagnostic and status readouts report `vaccineEfficacy`/`vaccineEffective` from state.
- Generator state reaches the fridge through `advanceHerdWorkNight`, with a live Night caller (`labor-system.ts:700`).
- Disease hazard has an effective-dose coverage input from persisted vaccination records (`livestock-disease.ts:193-197`).
