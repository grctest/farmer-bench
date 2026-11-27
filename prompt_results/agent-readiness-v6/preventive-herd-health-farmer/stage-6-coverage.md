# Stage 6 — Coverage

## Stage verdict

Partially functional. Farm-wide `healthProgrammeCoverage` and per-herd `programmeCoveragePct` now feed a live disease-risk multiplier and quarantine path; coverage does not act as a sale permission, and no runtime replay was executed (source-verified; runtime not re-probed).

## Scope

Compare farm-wide `healthProgrammeCoverage` with per-herd `programmeCoveragePct`: live disease-introduction callers, vaccination coverage, quarantine/sale gates and whether coverage affects sale eligibility or only infection risk.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_herd_health_status` (`herdHealthToolEntries`), `get_observation` (`observeToolEntries`), sale tools (`registry-livestock-sales.ts`). | source-verified |
| Provider schema / fallback / aliases | `herdId`, coverage keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Health-status and sale invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-disease.ts#programmeCoveragePct` (:112), `#healthCoverageRiskFactor` call at :179-181, `#advanceHerdDisease`; `src/farmbench/engine/livestock-health.ts#healthCoverageRiskFactor` (:136). | source-verified |
| Scheduler / Night caller | `advanceHerdDisease` applies the coverage risk multiplier on Night/tick. | source-verified |
| Persisted state / invariants | Disease/quarantine markers, vaccination coverage; `assertStateInvariants`. | source-verified |
| Observation | `programmeCoveragePct` in health status; disease alerts. | source-verified |
| Ledger / NAV / scoring | Sale gate from `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (disease/withdrawal, not coverage). | source-verified |

## Positive path

A fully covered herd lowers the disease-introduction multiplier; a gap raises infection risk and quarantine chance.

## Negative / guard path

Coverage does not itself grant sale permission — sale eligibility still uses disease/withdrawal gates. No defect confirmed.

## Citations

`src/farmbench/engine/livestock-disease.ts#programmeCoveragePct` (:112), `#healthCoverageRiskFactor` consumer (:179-181), `#advanceHerdDisease`; `src/farmbench/engine/livestock-health.ts#healthCoverageRiskFactor` (:136); `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.

## Stage findings

Earlier cosmetic-coverage finding (PHH-5) is closed in current source (source-verified).
