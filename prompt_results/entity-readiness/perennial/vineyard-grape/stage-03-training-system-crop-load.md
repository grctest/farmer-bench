# Stage 3 — Training system and crop load (`grape`)

**Verdict: Partially functional.** Factors reach cost and yield and the overload penalty is live; schema alias and absent-load default remain.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Four systems with factors 1/1, 1.08/1.05, 1.15/1.18, 0.96/0.92 | S | `perennial-blocks.ts#TRAINING_SYSTEMS:129`, `#TRAINING_SYSTEM_FACTORS:137–147` | pass |
| Cost factor changes establishment/salvage value | S | `perennial-blocks.ts:180–186` | pass |
| Yield factor changes harvested quantity | S | `perennial-blocks.ts:454–466`; disclosed `registry/perennial-blocks.ts:288–294` | pass |
| `thinFruit` finite 0–100 load; window 110–170; once/year | S | `perennial-blocks.ts:331–339`, `#inWindow:201–203` | pass |
| Overload `×(1 − min(0.25,(load−70)×0.005))` | S | `perennial-blocks.ts:649–652` | pass |
| Caller cannot bypass overload | S | `harvestBlock:454` recomputes from persisted load | pass |
| Omitted `cropLoadPct` silently becomes 0; `training_system` not in schema | S | `registry/perennial-blocks.ts:140`; `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` | fail P-10 |

## Trace

`thin_perennial_fruit` (order 149) → single entry, M/A/E, handler at `registry/perennial-blocks.ts:137–155` with `careWindowData` on success/rejection → `thinFruit` → `applyBlockWork:364–397` patches `lastThinYearIndex`, `lastThinDay`, `cropLoadPct`, posts `labor`/`cash` once → no scheduler/Night capacity (P-07) → load visible in `get_perennial_status`, not in `FieldObservation` (P-08) → ledger only; NAV unchanged → `invariants-extra.ts:389–390` bounds load 0–100. Guard paths are non-destructive and retryable in the next window.
