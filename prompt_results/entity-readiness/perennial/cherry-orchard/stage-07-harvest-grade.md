# Stage 07 - Harvest and grade

Verdict: **Partially functional**. Harvest/grading/lot/history/backfill exist and are bounded, but `harvest_perennial_block`'s provider schema omits `field_id` (H-01) and quality is applied to quantity and grade price (L-07). The five-year bearing gate makes this unreachable for cherry in a 365-day run.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | fail (schema) | Registered once (`registry/perennial-blocks.ts:337`), no `inputSchema` (`:334-374`); fallback drops `field_id` (H-01). |
| Reachable | pass (age-gated) | Bearing age 5 (`perennial-blocks.ts:170`, `:986-987`). |
| Executed | pass | Guards `:983-1009`. |
| Effective | pass | Grade thresholds/factors `:1023-1030`; value `:1031-1033` at 90c/lb (`:177`). |
| Observable | pass | Result fields `:1101-1112`. |
| Settled | pass | One lot `:1070-1086`, `:1099`; bounded record `:1034`; field mark `:1087-1094`. |
| Repeatable | pass | Field/lot guards survive removal (`:79-91`, `:983-985`, `:1006-1009`). |

## Trace

- Tool: `harvest_perennial_block` (`registry/perennial-blocks.ts:337`), order 150.5 (`:335`).
- Schema: none; fallback (`tools/registry.ts:390-421`); H-01.
- Handler: `:345-369`.
- Engine: `harvestBlock` (`perennial-blocks.ts:968-1124`).
- Factor/training: `:1010-1013`.
- Quantity: `max(1, round(acres * 10,000 * factor * trainingFactor))` (`:176`, `:1014-1022`).
- Grade/value/lot: `:1023-1086`.
- History/backfill: `:1034`, `:938-965`, `:1038-1059`; bound `:262`.
- Provisional path: strawberry only (`:207-214`, `:1060-1069`).
- Invariants: `invariants-extra.ts:513-529`.

## Findings

- **H-01** (High), **L-07** (Low).

## Not verified

- An actual cherry harvest: impossible in a 365-day run by the bearing gate; **runtime not re-probed**.
