# Stage 3 — Training system and crop load (`strawberry`)

**Verdict: Partially functional.** Factors and overload live; schema/default drift.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Four systems, factors 1/1, 1.08/1.05, 1.15/1.18, 0.96/0.92 | S | `perennial-blocks.ts#TRAINING_SYSTEMS:129`, `#TRAINING_SYSTEM_FACTORS:137–147` | pass |
| Cost/yield factors reach establishment/salvage and harvest | S | `perennial-blocks.ts:180–186`, `:454–466` | pass |
| Finite 0–100 load, window 90–150, once/year | S | `perennial-blocks.ts:331–339`, `#inWindow:201–203` | pass |
| Overload `×(1 − min(0.25,(load−75)×0.005))` | S | `perennial-blocks.ts:649–652` | pass |
| No caller bypass of overload | S | `harvestBlock:454` reads persisted load | pass |
| Omitted `cropLoadPct` → 0; `training_system` absent from schema | S | `registry/perennial-blocks.ts:140`; fallback/alias tables | fail P-10 |

## Trace

`thin_perennial_fruit` (order 149) → handler `registry/perennial-blocks.ts:137–155` with `careWindowData` → `thinFruit` → `applyBlockWork:364–397` patches load/year stamps, posts one `labor`/`cash` pair → no scheduler capacity (P-07) → load in `get_perennial_status` only (P-08) → ledger only → `invariants-extra.ts:389–390`. Guard paths non-destructive and retryable.
