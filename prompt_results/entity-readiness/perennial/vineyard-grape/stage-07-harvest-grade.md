# Stage 07 - Harvest and grade

Verdict: **Partially functional**. Harvest, grading, lot minting, history and skipped-year backfill exist and are bounded, but `harvest_perennial_block`'s provider schema omits `field_id` (H-01) and quality is applied to both quantity and grade price (L-07). The bearing gate makes this stage unreachable for grape in a 365-day run.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | fail (schema) | Registered once (`registry/perennial-blocks.ts:337`) with no `inputSchema` (`:334-374`); generated fallback drops `field_id` (H-01). |
| Reachable | pass (age-gated) | Bearing age 3 (`perennial-blocks.ts:138`, `:986-987`). |
| Executed | pass | `harvestBlock` (`:968-1124`): field guard (`:983-985`), age (`:986-993`), history (`:996-1005`), lot id (`:1006-1009`). |
| Effective | pass | Grade thresholds 0.85/0.7 with factors 1/0.85/0.65 (`:1023-1030`); value `quantity * 80c * gradeFactor` (`:1031-1033`, `:145`). |
| Observable | pass | Result fields (`:1101-1112`). |
| Settled | pass | One fruit lot (`:1006`, `:1070-1086`, `:1099`); bounded yield record (`:1034`); field harvest year (`:1087-1094`). |
| Repeatable | pass | Field-level and lot-id guards survive block removal (`:79-91`, `:983-985`, `:1006-1009`). |

## Trace

- Tool: `harvest_perennial_block` (`registry/perennial-blocks.ts:337`), order 150.5 (`:335`).
- Schema: none; fallback (`tools/registry.ts:390-421`); H-01.
- Handler: `fieldId` read (`:345`), capacity gate (`:346-347`), `harvestBlock` with seed (`:348-353`), hours charged (`:355-358`), `DUPLICATE_LOT` mapped (`:361-369`).
- Engine: `harvestBlock` (`perennial-blocks.ts:968-1124`).
- Factor/training: `:1010-1013`.
- Quantity: `max(1, round(acres * 8,000 * qualityFactor * trainingYieldFactor))` (`:144`, `:1014-1022`).
- Grade/value/lot: `:1023-1086`.
- History: `recordBlockYield` (`:1034`); backfill (`:938-965`, `:1038-1059`); bound 4 (`:262`).
- Provisional path: strawberry only (`:207-214`, `:1060-1069`); grape is not provisional.
- Invariants: `invariants-extra.ts:513-529`.

## Findings

- **H-01** (High): provider schema omits `field_id` for harvest (and prune/remove/record).
- **L-07** (Low): quality scales quantity and grade price.

## Not verified

- An actual grape harvest: impossible in a 365-day run by the bearing gate; **runtime not re-probed**.
