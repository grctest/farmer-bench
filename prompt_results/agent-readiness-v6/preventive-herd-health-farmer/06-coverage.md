# Stage 6 — Coverage

Persona question: compare farm-wide `healthProgrammeCoverage` with per-herd `programmeCoveragePct`; verify live disease-introduction callers, vaccination coverage, quarantine/sale gates and whether coverage affects sale eligibility or only infection risk.

**Stage verdict:** coverage affects **infection risk only** (never sale permission), but the tool's farm-wide number is not the value the disease engine consumes — a materially misleading readout (PHH-12). All claims **source-verified**.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Farm-wide `healthProgrammeCoverage` counts complete/in-date tasks across all herds; returns 100 when nothing scheduled | `herd-health-programme.ts` 486–497 (`total === 0 ? 100 : ...`) | source-verified |
| Per-herd `programmeCoveragePct` returns `null` when a herd has no tasks | `livestock-disease.ts` 167–180 (`if (tasks.length === 0) return null`) | source-verified |
| Live disease caller passes **no** `coveragePct`, so the per-herd fallback is used | `advanceHerdForTick` → `advanceHerdDisease({seed, day, yearIndex, phase, densityRatio, ranging, currentTick, introductionMultiplier, poultryHpaiDrawEnabled})` — no `coveragePct`/`vaccineEfficacy` keys (`livestock-tick.ts` 1139–1170); engine `const coveragePct = input.coveragePct ?? programmeCoveragePct(herd, input)` (`livestock-disease.ts` 283) | source-verified |
| Farm-wide coverage is used **only** by the `get_herd_health_status` readout | grep for `healthProgrammeCoverage` in `src/` → only definition (`herd-health-programme.ts` 486) and `herd-health.ts` 160; no disease/engine consumer | source-verified |
| Coverage reduces infection risk up to 50% | `programmeMultiplier = coveragePct === null ? 1 : healthCoverageRiskFactor(coveragePct)` (`livestock-disease.ts` 284–285); `healthCoverageRiskFactor(pct) = 1 - clamp(pct)/100*0.5` (`livestock-health.ts` 252–256), applied as a factor of `annualRisk` (288–294) | source-verified |
| An empty programme reports 100% but confers no protection | combine: `healthProgrammeCoverage` returns 100 with zero tasks (496); `programmeCoveragePct` returns null → multiplier 1 (283–285). No risk reduction. | source-verified (derived) |
| Vaccination coverage reduces infection risk, separate from programme coverage | `vaccinationCoverageFor` in `annualRisk` `(1 - vaccinationCoverage)` (`livestock-disease.ts` 277–294) and within-herd reduction (226–247) | source-verified |
| Infection creates quarantine and blocks sale | `advanceHerdDisease` stamps `quarantined: true` on new infection (341–349); `livestockSaleGate` returns `QUARANTINE_BLOCK` for `herdQuarantined(herd)` (`livestock-sale-gate.ts` 531–540) | source-verified |
| Coverage is **not** a sale-permission input | grep for `coveragePct` in `livestock-sale-gate.ts`, `livestock-health.ts#checkLivestockSaleAllowed`, and sale handlers → none; sale gate keys on clinical sickness, standstill, quarantine, material-vector, withdrawal, traceability | source-verified |
| All checked sale outlets call the shared gate | `sellLivestockProduct` calls `livestockSaleGate` (`registry-livestock-sales.ts` 419, 1392) and `checkLivestockSaleAllowed` (952); cull/processor paths in `registry-livestock.ts` call it at 2617/2797 | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_herd_health_status` returns `coveragePct` (farm-wide); `get_herd_status` exposes per-herd disease/quarantine; `get_food_safety_status` exposes withdrawal holds. No tool exposes per-herd `programmeCoveragePct`.
- **Registration & availability predicate:** see 01-orientation.md; coverage readers are livestock-gated reads.
- **Handler:** `get_herd_health_status.invoke` (`herd-health.ts` 146–162) calls `healthProgrammeCoverage(state)`.
- **Engine mutation:** none from coverage reads. Disease mutation happens at Night in `advanceHerdDisease` via `createLivestockSystem` → `advanceHerdForTick` (1139–1170).
- **Scheduler/Night caller:** `advanceHerdForTick` only advances disease when `night` (1139); coverage is computed fresh each Night from persisted task records.
- **Persisted state & invariants:** `herd.healthProgramme.tasks` cap/shape (`invariants-extra.ts` 612–631); disease/quarantine state validated in livestock invariants.
- **Observation/alert:** coverage read in tool output; due/overdue tasks as alerts (01-orientation.md).
- **Ledger/NAV settlement:** coverage itself has no ledger effect; infection → quarantine → blocked sale → NAV preserved but not realized; treatment → withdrawal (04-vaccination-routing.md, 07-profit.md).
- **Exact source symbols:** `healthProgrammeCoverage`, `programmeCoveragePct`, `programmeTaskCounts`, `healthCoverageRiskFactor`, `advanceHerdDisease`, `advanceHerdForTick`, `vaccinationCoverageFor`, `livestockSaleGate`, `checkLivestockSaleAllowed`, `createLivestockSystem`.
- **Evidence class:** source-verified, no runtime probe.

## Notes / gaps

- PHH-12 (High): `get_herd_health_status.coveragePct` is farm-wide `healthProgrammeCoverage`, which returns 100 when no tasks exist anywhere. The disease engine instead uses per-herd `programmeCoveragePct` (null when no tasks → no protection). An agent that reads `coveragePct:100` for an uncovered herd will believe it is protected. Fix: return per-herd `programmeCoveragePct(herd, state.clock)` (or report both, with `null` labelled "no programme") in the tool, and label the basis. Also consider passing farm-wide coverage explicitly into `advanceHerdDisease` only if that is the intended authority — currently the doc (`lat.md/livestock-systems.md` "Preventive herd health") says farm-wide coverage is consumed by disease, but the live code uses the per-herd fallback, a doc/impl drift.
- Source-verified: coverage never grants sale eligibility; it only lowers infection hazard. This matches the prompt's guardrail that prevention is about risk, not gate bypass.
- Source-verified: pathogen diversification is the limiting factor for "never-sick" — even 100% programme coverage halves *all* infection risk, but respiratory vaccination covers only one rotating pathogen (see 04-vaccination-routing.md PHH-13).
