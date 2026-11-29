# Stage 6 — Yield-factor mechanics — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Formula | `perennialBlockFactor` (`engine/perennial-blocks.ts:713-745`): base `0.25 + age/(4×1.5)`, unpruned ×0.85, overload `×(1−min(0.25,(load−65)×0.005))`, biennial ×(1−0.18) only when last > mean of non-advisory history, noise ×(0.97+noise×0.03), clamp [0.6,1.2], round 1e-3. | source-verified |
| Advisory isolation | `yieldHistory.filter(entry.advisory !== true)` (`:729`); duplicate advisory/real pairs distinguished (`:435-443`). | source-verified |
| Consumers | `harvestBlock:489` and `perennialQualityFactorForField` (`:799-806`) for pure blocks. | source-verified |
| Persistence | `recordBlockYield` stores `Math.min(1, round(score*100)/100)` with `slice(-4)` (`:449-456`) — the P-02 clamp is present. | source-verified |

Findings: none open (P-02 fixed). Anchors: `perennial-blocks.ts#perennialBlockFactor`, `#recordBlockYield`, `#MAX_BLOCK_YIELD_HISTORY`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.
