# Stage 3: Training system and crop load — `cherry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| four training systems published | `perennial-blocks.ts#TRAINING_SYSTEMS:139-144` | source-verified | PASS |
| yield/cost factors consumed | `perennial-blocks.ts#TRAINING_SYSTEM_FACTORS:147-157`, `#harvestBlock:490-492` | source-verified | PASS |
| finite 0–100 crop load, window 105–165, once/year | `perennial-blocks.ts#thinFruit:351-359` | source-verified | PASS |
| overload cannot bypass penalty | `perennial-blocks.ts#perennialBlockFactor:725-728` | source-verified | PASS |

**Trace:** cost factor enters `perennialBlockValueCents:184-197`, yield factor enters harvest quantity; `thinFruit` rejects non-finite/out-of-range loads and enforces `lastThinYearIndex`; `applyBlockWork:383-417` posts one labor/cash entry. All paid care is synchronous with owner-hour charging; no work order queued. No runtime probe; no stage-specific finding.
