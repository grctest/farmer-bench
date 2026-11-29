# Stage 3: Training system and crop load — `strawberry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| training systems and factors | `perennial-blocks.ts:139-157` | source-verified | PASS |
| factors reach cost and yield | `perennial-blocks.ts:184-197`, `:490-492` | source-verified | PASS |
| load finite 0–100, window 90–150, once/year | `perennial-blocks.ts#thinFruit:351-359` | source-verified | PASS |
| overload penalty live | `perennial-blocks.ts:725-728` | source-verified | PASS |

**Trace:** the same honest care mechanics apply to the provisional band — cost factor enters establishment price, yield factor enters harvest quantity; `thinFruit` rejects non-finite/out-of-range loads, enforces `lastThinYearIndex`, and `applyBlockWork:383-417` posts one labor/cash entry. No runtime probe; no stage-specific finding.
