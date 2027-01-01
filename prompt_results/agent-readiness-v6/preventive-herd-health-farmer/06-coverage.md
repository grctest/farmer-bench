# 06 — Coverage

> Post-remediation (2026-12-31): implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status). The stage text below is the pre-remediation audit snapshot.


**Stage status: Partially functional.** Coverage is live in the disease
introduction hazard, but the number the agent reads is not the number the engine
uses, and the denominator lets an agent buy the maximum risk reduction with one
cheap task.

Evidence snapshot: 2026-12-29, source-only. No runtime probe.

## Two coverage authorities

| Authority | File / symbol | Definition | Live consumer |
|---|---|---|---|
| Farm-wide | `src/farmbench/engine/herd-health-programme.ts#healthProgrammeCoverage` (line 516) | `done/total` over **all herds**, each task counted done only when `status === 'complete' && !taskIsDue`; returns **100** when `total === 0` | `get_herd_health_status` (`registry/herd-health.ts:166`) only |
| Per-herd | `src/farmbench/engine/livestock-disease.ts#programmeCoveragePct` (line 199) | `done/total` for one herd; returns **null** when the herd schedules no tasks | `advanceHerdDisease` (`livestock-disease.ts:315`) via fallback `input.coveragePct ?? programmeCoveragePct(herd, input)` |

`advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:1142`) calls
`advanceHerdDisease` **without** `coveragePct`, so the live tick always uses the
per-herd function. The status tool always shows the farm-wide number, and shows
100 when nothing is scheduled. On a multi-herd farm the two disagree; on an
unscheduled farm the read says "100% covered" while the hazard multiplier is 1.

### Risk formula

`annualRisk = 0.02 * housingRisk * (0.5 + density) * (1 - vaccinationCoverage) *
programmeMultiplier * max(1, introductionMultiplier)`

`programmeMultiplier = coveragePct === null ? 1 : healthCoverageRiskFactor(coveragePct)`
with `healthCoverageRiskFactor(c) = 1 - (c/100) * 0.5` (`livestock-health.ts:261`).
So unscheduled or 0% complete ⇒ factor 1; any 100% in-date schedule ⇒ factor
0.5.

### The scheduled-only denominator

`done` and `total` are counted only over `herd.healthProgramme.tasks` — i.e.
only tasks the agent chose to schedule. Nothing requires the programme to cover
the published `HEALTH_TASKS` set. An agent that schedules the cheapest task
only (`lameness_score`, 900c / 30 days) and completes it sees
`programmeCoveragePct = 100` and gets the full 50% reduction for the next 30
days — the same effect as completing all five tasks (≈38,500c/yr).

## Sale gates

`livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:494`) blocks on
clinical sickness, working-animal status, arrival standstill, herd quarantine
(`herdQuarantined`), bought-in `quarantineUntilDay`, material-vector exposure,
reportable control zones, treatment withdrawal, deadstock, movement certificate
and broiler maturity. **Coverage is not read anywhere in the sale gate** — it
acts only through the infection-probability formula above, which is correct
(coverage is not sale permission).

Quarantine after a new infection (`advanceHerdDisease` sets
`quarantined: true, daysRemaining: 14`) therefore blocks live sales and
animal-product outlets that call the shared gate; `milkOutletBlock`
(`dairy-operations.ts:834`) gates on hold/SCC/temperature/withdrawal but not
general quarantine (a dairy HPAI infection adds an explicit milk hold).

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Live disease-introduction caller uses per-herd coverage | Yes — `advanceHerdForTick` → `advanceHerdDisease` fallback | `source-verified` |
| Farm-wide readout equals live per-herd value | No for multi-herd; wrong on unscheduled (100 vs 1) (PHH-3) | `source-verified` |
| Coverage requires the published programme tasks | No — scheduled-only, unweighted denominator (PHH-2) | `source-verified` |
| Vaccination coverage tracked separately | Yes — `vaccinationCoverageFor` per pathogen, 0.25 × efficacy per dose | `source-verified` |
| Coverage affects sale eligibility | No — sale gate ignores coverage; correct | `source-verified` |
| Quarantine created on new infection | Yes — `quarantined: true`, 14 days, plus `HERD_INFECTION` notice | `source-verified` |
| Disease risk consumer live on Night only | Yes — `night ? advanceHerdDisease(...)` in `advanceHerdForTick` | `source-verified` |
| Coverage observation visible | Yes — `get_herd_health_status.coveragePct` (farm-wide) | `source-verified` |

## Findings

PHH-2 (High), PHH-3 (Medium).

