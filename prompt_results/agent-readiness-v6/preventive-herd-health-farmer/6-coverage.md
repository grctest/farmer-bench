# Stage 6 — Coverage

Gate verdict: **Partially functional** (source-verified). Per-herd coverage
does reach the disease roll; the farm-wide readout is a different number
than the one settlement uses.

## Evidence matrix

| Coverage | Definition | Consumer | File:symbol | Evidence | Verdict |
|---|---|---|---|---|---|
| Per-herd `programmeCoveragePct` | complete+in-date tasks / tasks, null if none | disease introduction multiplier fallback + within-herd? | livestock-disease.ts:167-180,283-285 | source-verified | Pass |
| Farm-wide `healthProgrammeCoverage` | same over all herds, 100 if none anywhere | get_herd_health_status only (grep) | herd-health-programme.ts:488-499 | source-verified | Misleading readout |
| `vaccinationCoverageFor` | Σ 0.25·storedEfficacy per live matching dose, cap 1 | disease introduction + prevalence reduction | livestock-disease.ts:97-123 | source-verified | Pass (route-dependent record quality, stage 4) |
| Sale gates | quarantine/withdrawal/clinical-sick/deadstock via livestockSaleGate | all outlets | livestock-sale-gate.ts | source-verified | Coverage does NOT grant sale |

## Trace

- **Live disease caller:** livestock-tick.ts:1091 calls
  `advanceHerdDisease` at Night with **no coveragePct and no
  vaccineEfficacy override** (verified read :1091–1121) → engine falls
  back to `programmeCoveragePct(herd)` (:283) and stored per-dose efficacy
  (:226–231, 277–282). Multiplier: `healthCoverageRiskFactor`
  = 1 − share·0.5 (livestock-health.ts:246–248, grep-verified) — full
  programme halves introduction risk. Annual risk base 0.02·housing·
  (0.5+density)·(1−vaccCov)·programmeMult·max(1,intro) (:288–295),
  converted daily. **Coverage is live for infection risk ✓.**
- **Prevalence:** active-disease branch applies vaccinationCoverage
  reduction `(1−vaccCov)·(quarantined?0.5:1)·(treated?0.5:1)` to seeded
  incidence (:238–247); detail-seam herds use pen SEIR instead
  (livestock-tick.ts:1089 comment). Programme coverage does **not** enter
  prevalence (only introduction) — correct scope.
- **Farm-wide contamination:** `healthProgrammeCoverage(state)` used only
  in get_herd_health_status (herd-health.ts:160) — settlement never reads
  it (grep: disease fallback is per-herd). But an agent reading the status
  tool believes its herd coverage is the farm mean (stage 1). Medium.
- **No-programme semantics diverge:** farm-wide returns 100 (programme.ts:498)
  → status tool shows "perfect" for a farm with no programme, while
  disease uses null→multiplier 1 (neutral). Neither readout says
  "no programme". Medium.
- **Sale eligibility:** coverage never appears in livestockSaleGate —
  quarantined/withdrawal/clinical herds block sale regardless of coverage
  (sale-gate codes, livestock-sale-gate.ts:67–81); a fully-covered herd
  with active disease is still quarantined. Correct separation (coverage
  is prevention, not permission) ✓. Conversely call_vet clears disease
  (stage 4) — the only coverage-independent release.
- **Interval duplication:** DEFAULT_TASK_INTERVAL_DAYS hard-coded in
  livestock-disease.ts:158–164 mirrors HEALTH_TASKS intervals — two
  authorities for the same numbers (drift risk, Low). programmeTaskCounts
  treats unknown-kind/undated complete tasks as done (:144–149) —
  recordHealthTaskOutcome-created tasks (stage 3 alternate recording)
  count toward coverage via same record shape ✓.

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ (Night disease) · Effective ✓
introduction multiplier + vaccination coverage · Observable — farm-wide
mislabel + 100-for-none · Settled ✓ · Repeatable ✓.
