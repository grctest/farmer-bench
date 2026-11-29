# Stage 3 — Training system and crop load — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Systems | `TRAINING_SYSTEMS` open_center/vertical_shoot/pergola/spur_pruned; `TRAINING_SYSTEM_FACTORS` 1/1, 1.08/1.05, 1.15/1.18, 0.96/0.92 (`engine/perennial-blocks.ts:139-157`). | source-verified |
| Both effects | Cost factor in `perennialBlockValueCents` (`:184-197`); yield factor in `harvestBlock` (`:490-492`). | source-verified |
| Thin gate | `thinFruit` (`:337-381`) requires finite 0–100 `cropLoadPct`, window 100–160, `lastThinYearIndex !== yearIndex`; overload penalty applied at harvest (`:725-728`), so no caller bypass. | source-verified |
| Settlement | One `labor` debit via `applyBlockWork` (`:383-417`). | source-verified |
| Recovery | Out-of-range score/window returns `VALIDATION_ERROR`/`PRECONDITION_FAILED` unchanged. | source-verified |

Findings: none open. Anchors: `perennial-blocks.ts#TRAINING_SYSTEM_FACTORS`, `#thinFruit`, `#applyBlockWork`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.
