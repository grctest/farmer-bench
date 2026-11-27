# Findings and fixes — cold-chain vaccine farmer

Severity-ranked from current source plus a deterministic pure-function probe. No full session/simulation probe and no model provider were run. IDs local (`CC-*`). **[SV]** = source-verified; **[RP]** = runtime-probed pure function.

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| CC-1 | **Medium** | SV | A failed cold-chain roll still completes the health task, and programme coverage halves disease risk despite zero effective vaccination record |
| CC-2 | **Low / Design** | SV | `healthProgrammeCoverage` returns 100 for an empty programme, so the programme multiplier is neutral only by convention; failed-dose tasks are indistinguishable from successful ones |
| CC-3 | **Design** | SV | Fridge efficacy is re-exported from two modules (`vaccine-efficacy.ts`, `herd-work.ts`); no divergent formula today, but two import paths to police |

---

### CC-1 — Failed vaccination still earns programme risk reduction (Medium) [SV]

**Where:** `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic:264-277,327-335` (task marked `complete` regardless of `vaccineEffective`); `#healthProgrammeCoverage:462-471` (counts `status === 'complete'`); `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease:199-203` (`programmeMultiplier = healthCoverageRiskFactor(coveragePct)`); `src/farmbench/engine/livestock-health.ts#healthCoverageRiskFactor:139-143` (halves risk at full coverage).

**Observed:** `runHealthDiagnostic` charges the dose and marks the scheduled `vaccinate` task complete even when `coldChainRoll >= efficacy`; `vaccinateHerd` is skipped, so `herd.vaccinations` stays empty and `vaccinationCoverageFor` is zero. The programme coverage nevertheless rises, feeding a `0.5` risk multiplier into the next disease roll. No runtime tick probe was run.

**Proposed fix (prose):**
1. Add an `effective` field on `HealthTaskRecord` for vaccination tasks; set it to `vaccineEffective` and make `healthProgrammeCoverage` count a vaccination task as done only when `effective === true`.
2. In `runHealthDiagnostic`, when the roll fails, leave the task `due` (or `status:'failed'`) with a `nextDueDay` so the agent must re-dose, while still charging the wasted dose and recording `vaccineEffective:false`.
3. Add a regression with 10 fridge excursions that runs a vaccination, asserts no `herd.vaccinations` record, and asserts the next disease hazard uses programme coverage 0 for that task.

### CC-2 — Coverage readout conflates "task done" with "dose effective" (Low / Design) [SV]

**Where:** `herd-health-programme.ts#healthProgrammeCoverage:462-471`, `#dueHealthTasks:423`, `#herdHealthAlerts`.

**Observed:** `total===0 → 100` keeps unmanaged herds neutral, but a completed-but-failed task also counts as covered. The diagnostic envelope is truthful (`vaccineEffective:false`), so this is a derived-readout issue, not a false record.

**Proposed fix (prose):** split the readout into `taskCoveragePct` and `effectiveVaccinationCoveragePct` and feed the latter (from `livestock-disease.ts#vaccinationCoverageFor`) to the risk multiplier; keep the former for scheduling alerts.

### CC-3 — Dual export path for the efficacy function (Design) [SV]

**Where:** `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy:6`; re-export `src/farmbench/engine/herd-work.ts:29`; consumers `herd-health-programme.ts:18`, `tools/registry/herd-work.ts:13`, `tools/registry/animal-care.ts:32`.

**Observed:** both paths forward the same function today; no divergence found. Recorded to prevent a future copy from drifting.

**Proposed fix (prose):** keep the re-export but add a unit assertion that the two imported bindings are reference-identical.

---

## Verified as guarded (fixes must not break these)

- `vaccineEfficacy` decays 0.1 per excursion and floors at zero [RP].
- Failed roll calls no `vaccinateHerd` and writes no vaccination record (`herd-health-programme.ts:327-335`).
- Diagnostic and status readouts report `vaccineEfficacy`/`vaccineEffective` from state.
- Generator state reaches the fridge through `advanceHerdWorkNight`, with a live Night caller (`labor-system.ts:700`).
- Disease hazard uses effective-dose coverage from persisted vaccination records (`livestock-disease.ts:193-197`).
