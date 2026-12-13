# Stage 4 - Worst time to engage and window consequences

Verdict: **Partially functional** (BEE-03: a zero-delivery contract keeps the deposit).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Too late rejected | `POLLINATION_WINDOW_ELAPSED` after bloom starts | source-verified: `src/farmbench/tools/livestock/registry-apiary-contracts.ts:410-430` |
| Too early (no living colonies) | `maxHives === 0` -> no offers; `NO_LIVING_COLONIES` on accept | source-verified: `registry-apiary-contracts.ts:139-157,438-447` |
| Risk strings distinguish real bloom from guesses | `crop in bloom`, `projected bloom from <stage>`, `projected window elapsed`, `calendar bloom fallback`, `nectar season fallback` | source-verified: `registry-apiary-contracts.ts:120-135,196-205`; `src/farmbench/engine/bees.ts:476-493` |
| Risk prices settlement | factor 1.0 / 0.85 / 0.6 / 0.9 / 0.8, unknown 0.75 | source-verified: `bees.ts:476-493,1740-1765` |
| Late accept cannot be backdated | acceptance day comes from the clock; invariant enforces it | source-verified: `src/farmbench/engine/state/invariants-livestock.ts:574-586` |
| `endDay` closes the opportunity | cancel refuses at/after `endDay`; Night settles at/after `endDay` | source-verified: `registry-apiary-contracts.ts:271-285`; `bees.ts:1660-1690` |
| Zero delivery | `settlementKind = 'booking'`, settlement = 25% deposit, payable 0: the deposit already received stays as income | source-verified: `bees.ts:1780-1795` (BEE-03) |
