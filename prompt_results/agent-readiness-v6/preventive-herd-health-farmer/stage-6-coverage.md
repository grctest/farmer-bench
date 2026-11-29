# Stage 6 — Coverage — preventive herd-health farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Disease caller | Evidence class |
|---|---|---|---|---|
| `healthProgrammeCoverage` vs `programmeCoveragePct` | engine | `engine/livestock-disease.ts#programmeCoveragePct/#advanceHerdDisease` | `engine/livestock.ts#createLivestockSystem`, `engine/livestock-tick.ts#advanceHerdForTick` | source-verified |

## Complete trace

Per-herd coverage fallback, live disease introduction, vaccination multiplier, quarantine creation and cross-tick persistence are wired. Coverage affects infection risk; sale permission is gated separately by `livestockSaleGate`/`checkLivestockSaleAllowed`, not by programme coverage. No stage-6 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
