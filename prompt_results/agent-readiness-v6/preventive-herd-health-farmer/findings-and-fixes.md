# Findings and fixes — preventive herd-health farmer (current-source re-run, 2026-11-29)

Re-derived by direct reads of current source at commit `b170effb`. Each prior gap was reopened against its current symbol; prior text is retained only as **historical** leads. No fix was applied and no regression executed. Material claims are **source-verified** or **committed-artifact**; runtime is **not re-probed**.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| PHH-8 | Low | 5 | `herdWorkFor` returns a synthetic zero-excursion fridge and Night materializes it only on outage or when already present, so a programme-only powered farm reports a perfect cold chain without recorded state. | `src/farmbench/engine/herd-work.ts#herdWorkFor:86-95`, `#advanceHerdWorkNight:438-450`; `engine/vaccine-efficacy.ts:7` | source-verified | Materialize `extendedSystems.herdWork` on first vaccination/programme scheduling, or mark the synthetic view `status:'unobserved'`. | A scheduled vaccination creates a visible fridge record; a later excursion decays efficacy from it. | Status keeps showing zero excursions with no seam ever written. |
| PHH-11 | Low | 4 | Programme diagnostics and vaccination never call `recordCareTask`, so no care-ledger stamp or neglect penalty is recorded. | `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic:200`; `engine/care.ts#recordCareTask:368`; `engine/livestock/call-vet.ts` (no import/call) | source-verified | Stamp a care record on each completed programme task using the same state-derived operator as the diagnostic gate, so care and programme routes cannot double-charge. | A completed programme task appears in `careStatus` and clears neglect. | Care status shows the herd neglected despite completed programme tasks. |

## Re-statused prior findings

- **PHH-12 — RESOLVED (source-verified + committed-artifact).** The prior High "no complete-programme vs deliberate-gap lane in `V6_PERSONA_LENSES`" no longer reproduces. `src/farmbench/validity/persona-lanes.ts:41,70` declares `v6-herd-health-programme-farmer`; `runner/lifecycle-drivers-environmental.ts:1746` spreads it; `runner/scenario-library.ts:847-853` runs it; `lat.md/v6-remediation.md:19-23` documents it. Caveat (not a finding): the lane is `proxy:true`, injects a fixed-value `CF-PERSONA-LOT`, runs only `end_phase`, and is 90 days (`persona-lanes.ts:20,131,146`); it does not schedule programmes or count quarantine days.
- **PHH-8 — STILL OPEN (source-verified).** `herd-work.ts:86-95` and `:438-450` re-read; synthetic view retained (comment refined, behavior unchanged).
- **PHH-11 — STILL OPEN (source-verified).** No `recordCareTask` call in `herd-health-programme.ts` or `call-vet.ts`.
- **PHH-6/4 — CLOSED (re-verified).** Due gating and operator-skill authority are live.

## Now-fixed / re-verified items

- **PHH-6 — FIXED (source-verified).** `taskIsDue` gates diagnostics with a specific `TASK_NOT_DUE` result (`herd-health-programme.ts:234,397`).
- **PHH-4 — FIXED (source-verified).** `routineOperatorSkill` replaces caller skill (`tools/registry/herd-health.ts`).
- **Night wiring — FIXED (source-verified).** `advanceHerdWorkNight` is called from `engine/labor-system.ts:700`, so cold-chain work runs each Night with power dependence.
- **Alternate vet route — source-verified.** `engine/livestock/call-vet.ts#callVetLivestock` is live; it does not stamp care, reinforcing PHH-11 rather than resolving it.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 2 |
