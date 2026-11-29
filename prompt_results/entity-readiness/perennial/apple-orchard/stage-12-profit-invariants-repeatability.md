# Stage 12 — Profit, invariants and repeatability — Apple orchard block

Verdict: **Partially functional** (horizon disclosure). Entity: `apple`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Persistence | Block age, `yieldHistory`, care-year stamps and NAV structure live in persisted field/state seams across tick/year boundaries. | source-verified |
| Invariants | `assertCropAnimalCareState` bounds history to 4 and stored score to [0,1]; engine clamp at `engine/perennial-blocks.ts:453` now satisfies it (P-02 fixed). | source-verified |
| Repeatability | A second season reuses the block with fresh once-per-year guards; guard paths reject without cash or lot mint. | source-verified |
| Horizon honesty | Apple cannot bear in 365 days; repeatability proves state persistence, not in-year sale (P-07). | source-verified (arithmetic) |
| Economics | Technical support: substantial (3 Low docs findings). Economic viability: **not established** — establishment cannot repay inside one run and no fixed-seed dispatcher run was authorized. | source-verified (arithmetic) |

Findings: P-07 (disclosure). Anchors: `perennial-blocks.ts#recordBlockYield`, `#MAX_BLOCK_YIELD_HISTORY`; `invariants-extra.ts#assertCropAnimalCareState`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**; no profit claim from source alone.
