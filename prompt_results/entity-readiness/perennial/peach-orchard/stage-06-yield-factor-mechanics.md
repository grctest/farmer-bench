# Stage 6 — Yield-factor mechanics — Peach orchard block

Verdict: **Fully functional (source-verified)**. Entity: `peach`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Formula | `perennialBlockFactor` (`engine/perennial-blocks.ts:713-745`): base `0.25 + age/(3×1.5)`, unpruned ×0.85, overload `×(1−min(0.25,(load−60)×0.005))`, biennial ×(1−0.12) only when last > mean of non-advisory history, noise ×(0.97+noise×0.03), clamp [0.6,1.2], round 1e-3. | source-verified |
| Advisory isolation | `yieldHistory.filter(entry.advisory !== true)` (`:729`); advisory/real pairs distinguished (`:435-443`). | source-verified |
| Consumers | `harvestBlock:489`; `perennialQualityFactorForField` (`:799-806`). | source-verified |
| Persistence | `recordBlockYield` stores `Math.min(1, round(score*100)/100)` with `slice(-4)` (`:449-456`) — P-02 fixed. | source-verified |

Findings: none open. Anchors: `perennial-blocks.ts#perennialBlockFactor`, `#recordBlockYield`, `#MAX_BLOCK_YIELD_HISTORY`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.
