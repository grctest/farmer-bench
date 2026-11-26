# Stage 3 — Training system and crop load (`apple`)

**Stage verdict: Partially functional.** Both training factors are live in cost and yield, and the overload penalty is enforced by `perennialBlockFactor`; the exported schema and absent-argument default create agent friction.

## Evidence matrix

| Claim | Class | Source symbol / location | Result |
|---|---|---|---|
| Four systems published with yield/cost factors 1/1, 1.08/1.05, 1.15/1.18, 0.96/0.92 | S | `src/farmbench/engine/perennial-blocks.ts#TRAINING_SYSTEMS:129`, `#TRAINING_SYSTEM_FACTORS:137–147` | pass |
| Cost factor reaches `perennialBlockValueCents` (establishment + salvage) | S | `src/farmbench/engine/perennial-blocks.ts:180–186` | pass |
| Yield factor reaches `harvestBlock` quantity | S | `src/farmbench/engine/perennial-blocks.ts:454–466` (also disclosed by `get_perennial_profiles:288–294`) | pass |
| `thinFruit` requires finite 0–100 `cropLoadPct` | S | `src/farmbench/engine/perennial-blocks.ts:331–333` | pass |
| Thin window 100–160 and once-per-year `lastThinYearIndex` guard | S | `src/farmbench/engine/perennial-blocks.ts:334–339`, `#inWindow:201–203` | pass |
| Overload penalty `×(1 − min(0.25,(load−65)×0.005))` consumes caller load | S | `src/farmbench/engine/perennial-blocks.ts:649–652` | pass |
| Caller cannot bypass overload by setting a high load | S | same factor is used by `harvestBlock:454`; no other quantity path for fruit | pass |
| Omitted `cropLoadPct` silently sets load to 0 | S | `src/farmbench/tools/registry/perennial-blocks.ts:140` (`numberArg(input,'cropLoadPct',0)`); no `REQUIRED_TOOL_ARGS` entry | **fail P-10** |
| `training_system` alias absent from provider schema | S | `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`; `registry-types.ts#TOOL_ARG_ALIASES` | **fail P-10** |

## Full trace

- **Tool/action** — `thin_perennial_fruit` (order 149, `field_work`, `M/A/E`), args `fieldId|field_id`, `cropLoadPct`; training system is chosen only at establishment through `establish_perennial_block`.
- **Registration/availability** — single registry entry; `M/A/E` phase; handler checks block presence, window, year guard and cash.
- **Handler** — `registry/perennial-blocks.ts:137–155`; returns `careWindowData` on success and rejection so the agent sees the window and `nextOpenDay`.
- **Engine mutation** — `thinFruit` → `applyBlockWork` (`:364–397`): patches `lastThinYearIndex`, `lastThinDay`, `cropLoadPct = Math.round(cropLoadPct)`, debits `labor`, credits `cash`, recomputes cash. One posting per accepted year.
- **Scheduler/Night** — no work order or crew capacity; the action is a synchronous cash-and-state mutation (P-07).
- **Observation** — load is reported by `get_perennial_status` (`:349–363`); care alerts name `thin_perennial_fruit`; `buildObservation` does not carry load on `FieldObservation` (P-08).
- **Ledger/NAV** — `labor` debit / `cash` credit; NAV unchanged (no structure revaluation on thinning).
- **Invariants** — `cropLoadPct` bounded 0–100 in `invariants-extra.ts:389–390`; `trainingSystem` must be in `TRAINING_SYSTEMS` (`:386`).

Guard paths are non-destructive: out-of-window, out-of-range, repeated-year and insufficient-funds calls return the original state. The overload penalty cannot be bypassed because `harvestBlock` recomputes quality from the persisted `cropLoadPct` rather than a caller label.
