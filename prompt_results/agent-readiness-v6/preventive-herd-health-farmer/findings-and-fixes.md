# Findings and fixes — preventive herd-health farmer

**Re-run metadata:** Re-derived by direct reads of current source at commit `b22a8a34` (2026-11-28). The prior v6 folder was committed at `265dcc16` (2026-11-27); every claimed gap was re-opened against current symbols. Prior text is retained only as **historical** lead material. No fix was applied during the audit; regression scenarios are **proposed, not executed**. Every claim is **source-verified** or **committed-artifact**; runtime behavior is **not re-probed**.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| PHH-12 | High (design) | 7 | No fixed-seed complete-programme vs deliberate-gap lane; `V6_PERSONA_LENSES` has no health-programme entry and the committed reference leaves seed 1 unprofitable (source-verified + committed-artifact). | src/farmbench/runner/lifecycle-drivers-environmental.ts:1589; src/farmbench/engine/scoring.ts#scoreFarmRun | committed-artifact + source-verified | Add a lane scheduling full programmes against a gap arm on a published-profitable seed, measuring herd value/NAV after a disease-introduction window with `proxy:false`. | Full-programme arm has higher NAV and fewer quarantine days than the gap arm. | Both arms settle identically because diagnostics are advisory-only (regression guard). |
| PHH-8 | Low | 5 | `herdWorkFor` returns a synthetic zero-excursion fridge and Night materializes it only on outage or when already present, so a programme-only farm reports a perfect cold chain without recorded state (source-verified). | src/farmbench/engine/herd-work.ts#herdWorkFor:86, #advanceHerdWorkNight:438; src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy | source-verified | Materialize `extendedSystems.herdWork` on first vaccination/programme scheduling, or mark the synthetic view `status:'unobserved'` so the agent knows no fridge exists. | A scheduled vaccination creates a visible fridge record; a later excursion decays efficacy from it. | Status keeps showing zero excursions with no seam ever written. |
| PHH-11 | Low | 4 | Programme diagnostics and vaccination never call `recordCareTask`, so no care-ledger stamp or neglect penalty is recorded (source-verified). | src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic; src/farmbench/engine/care.ts#recordCareTask:368; src/farmbench/engine/livestock/call-vet.ts#callVetLivestock:18 | source-verified | Stamp a care record on each completed programme task using the same state-derived operator as the diagnostic gate, so care and programme routes cannot double-charge. | A completed programme task appears in `careStatus` and clears neglect. | Care status shows the herd neglected despite completed programme tasks. |

## Re-statused prior findings

- PHH-12 — STILL OPEN (source-verified + committed-artifact). No programme lane in `V6_PERSONA_LENSES` after the 2026-11-28 commits.
- PHH-8 — STILL OPEN (source-verified). `herdWorkFor:86` and `advanceHerdWorkNight:438` re-read; synthetic view retained.
- PHH-11 — STILL OPEN (source-verified). No `recordCareTask` call in `herd-health-programme.ts` or the new `call-vet.ts`.
- PHH-6/4 — CLOSED (re-verified). Due gating and operator-skill authority are live.

## Now-fixed / re-verified items

- **PHH-6 — FIXED (re-verified, source-verified).** `taskIsDue` gates diagnostics with a specific `TASK_NOT_DUE` result (`src/farmbench/engine/herd-health-programme.ts:234-247,397`).
- **PHH-4 — FIXED (re-verified, source-verified).** `routineOperatorSkill` replaces caller skill (`src/farmbench/tools/registry/herd-health.ts:12,91`).
- **Night wiring — FIXED (re-verified, source-verified).** `advanceHerdWorkNight` (`herd-work.ts:438`) is called from the private `runNightDomainPasses` in `src/farmbench/engine/labor-system.ts` (itself called from the Night pass), so cold-chain work runs each Night with power dependence.
- **New alternate vet route (source-verified).** `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock:18` was added in `d65e9624`; it does not stamp a care record, which reinforces PHH-11 rather than resolving it.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 2 |
