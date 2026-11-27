# Findings and fixes — preventive herd-health farmer

Severity-ranked. Re-derived from current source; no fix applied; regression scenarios are **proposed**, not executed.

| ID | Severity | Stage | Grounded finding (evidence class) | Exact source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | Plan mapping |
|---|---|---|---|---|---|---|---|---|
| PHH-12 | High (design) | 7 | No fixed-seed complete-programme vs deliberate-gap lane; `V6_PERSONA_LENSES` has no health-programme entry and the committed reference leaves seed 1 unprofitable (source-verified + committed-artifact). | `src/farmbench/runner/lifecycle-drivers-environmental.ts:1589`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | Add a lane that schedules full programmes against a gap arm on published-profitable seed 3, measuring herd value/NAV after a disease-introduction window with `proxy:false`. | Full-programme arm has higher NAV and fewer quarantine days than the gap arm. | Both arms settle identically because diagnostics are advisory-only. | Product/external-data decision |
| PHH-8 | Low | 5 | `herdWorkFor` returns a synthetic zero-excursion fridge and Night materializes it only on outage or when already present, so a programme-only farm reports a perfect cold chain without recorded state (source-verified). | `src/farmbench/engine/herd-work.ts#herdWorkFor:86`, `#advanceHerdWorkNight:438`; `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy:6` | Materialize `extendedSystems.herdWork` on first vaccination/programme scheduling, or mark the synthetic view as `status:'unobserved'` so the agent knows no fridge exists. | A scheduled vaccination creates a visible fridge record; a later excursion decays efficacy from it. | Status keeps showing zero excursions with no seam ever written. | A-series (concurrent, pending) |
| PHH-11 | Low | 4 | Programme diagnostics/vaccination never call `recordCareTask`, so no care-ledger stamp or neglect penalty is recorded (source-verified). | `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic:200`; `src/farmbench/engine/care.ts#recordCareTask:368` | Stamp a care record on each completed programme task, using the same state-derived operator as the diagnostic gate, so care and programme routes cannot double-charge. | A completed programme task appears in `careStatus` and clears neglect. | Care status shows the herd neglected despite completed programme tasks. | A-series (concurrent, pending) |

## Closed in current source

- PHH-6: due gating via `taskIsDue` returns `TASK_NOT_DUE` (`herd-health-programme.ts:234-247`).
- PHH-4: `routineOperatorSkill` replaces caller skill (`tools/registry/herd-health.ts:87-93`).
- Night wiring: `advanceHerdWorkNight` is called from `src/farmbench/engine/labor-system.ts:700` inside the **private** `runNightDomainPasses` (:678), itself called at :1256. The prompt's `#runNightDomainPasses` citation is therefore a private symbol.
