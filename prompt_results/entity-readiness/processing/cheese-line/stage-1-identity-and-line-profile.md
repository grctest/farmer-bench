# Stage 1: Identity and line profile

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `cheese` row in the processing register, exposed through `get_value_added_status` | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`:56-69`) |
| Reachable | Profile read by the build/process handlers | `value-added-processing.ts:897` |
| Executed | Capital 9,000,000c, 120 kg/day, 0.11 yield, 60-day shelf life, artisan grade, milk input, 8,500c/kg | `:57-69` |
| Effective | Line record kind selects the profile | `:895-897` |
| Observable | Status publishes installed profiles | `src/farmbench/tools/registry/value-added-processing.ts` |
| Settled | Not this stage | — |
| Repeatable | `MAX_PROCESSING_LINES = 6` bounds records | `:288` |

## Trace and notes

- `POSTHARVEST_LINES` is a separate register (`src/farmbench/engine/postharvest.ts:46-90`); cheese is a value-added line, not a postharvest line.
- The price register is explicitly provisional: the catalog has no `processed_*` rows (`value-added-processing.ts:50-55`).

Findings: none.
