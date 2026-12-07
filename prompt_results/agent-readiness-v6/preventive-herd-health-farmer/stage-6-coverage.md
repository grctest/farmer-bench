# Stage 6 - Coverage

Two coverage notions exist: a farm-wide `healthProgrammeCoverage` percentage and a per-herd
`programmeCoveragePct`. Only the per-herd value feeds live disease risk.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | Farm-wide value returned by `get_herd_health_status.coveragePct` (`src/farmbench/tools/registry/herd-health.ts:160`). |
| Reachable | Pass | Herd read tool. |
| Executed | Pass | Both functions are called: farm-wide in the read tool; per-herd inside `advanceHerdDisease` (`src/farmbench/engine/livestock-disease.ts:283`). |
| Effective | Partial | Farm-wide coverage has no disease-tick consumer; the tick omits `coveragePct` (`src/farmbench/engine/livestock-tick.ts:1103-1131`), so the per-herd fallback wins. |
| Observable | Pass | Coverage is visible to the agent. |
| Settled | Pass | Pure computation. |
| Repeatable | Pass | Deterministic. |

## Trace

- Farm-wide: `healthProgrammeCoverage` (`src/farmbench/engine/herd-health-programme.ts:488-499`) -
  counts complete and in-date tasks across all herds; default 100 when no tasks.
- Per-herd: `programmeCoveragePct` (`src/farmbench/engine/livestock-disease.ts:167-180`) - same
  rule scoped to one herd; `null` when that herd has no tasks.
- Disease-risk consumer: `healthCoverageRiskFactor(coveragePct) = 1 - share*0.5`
  (`src/farmbench/engine/livestock-health.ts:247-251`), applied at
  `livestock-disease.ts:284-285`.
- Vaccination coverage: `vaccinationCoverageFor` (`livestock-disease.ts:97`), separate from
  programme coverage.
- Quarantine/sale gate: `livestockSaleGate` blocks on quarantine/withdrawal/clinical sickness
  (`src/farmbench/engine/livestock-sale-gate.ts:436-505`), **not** on programme coverage.
- Source symbols: `healthProgrammeCoverage`
  `src/farmbench/engine/herd-health-programme.ts:488`,
  `programmeCoveragePct` `src/farmbench/engine/livestock-disease.ts:167`,
  `advanceHerdDisease` `src/farmbench/engine/livestock-disease.ts:188`.
- Evidence class: source-verified.

## Findings

- **PHH-B (Medium)** - the farm-wide coverage readout and `vaccineEfficacy` are not passed into the
  live disease tick, so the agent sees one number while the engine uses another.
- Coverage affects infection risk only; it does not gate sale eligibility. This is a design
  observation, not a defect: sale gating is quarantine/withdrawal based.
