# Stage 07 - Harvest and grade

Verdict: **Partially functional**. This is the one entity where harvest is reachable in-year, and the grade/lot/history path works - but `harvest_perennial_block`'s provider schema omits `field_id` (H-01), quality is applied to both quantity and grade price (L-07), and the yield/price that drive the lot are provisional (disclosed and haircut, not hidden).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | fail (schema) | Registered once (`registry/perennial-blocks.ts:337`), no `inputSchema` (`:334-374`); fallback drops `field_id` (H-01). |
| Reachable | pass | Age 1 satisfies the gate; establishment-day guard only (`perennial-blocks.ts:986-993`). |
| Executed | pass | Guards `:983-1009`; provisional application `:1060-1069`. |
| Effective | pass | Grade thresholds/factors `:1023-1030`; value `:1031-1033` at 110c/lb (`:198`), then 50% provisional haircut (`:1064-1069`). |
| Observable | pass | Result reports `grade`, `qualityFactor`, `provisional`, `provisionalConstantId`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents` (`:1101-1122`). |
| Settled | pass | One lot `:1070-1086`, `:1099`; bounded record `:1034`; field mark `:1087-1094`. |
| Repeatable | pass | Field-level once-per-year (`:983-985`) and lot id (`:1006-1009`) guards survive removal (`:79-91`). |

## Trace

- Tool: `harvest_perennial_block` (`registry/perennial-blocks.ts:337`), order 150.5 (`:335`).
- Schema: none; fallback (`tools/registry.ts:390-421`); H-01.
- Handler: `:345-369`.
- Engine: `harvestBlock` (`perennial-blocks.ts:968-1124`).
- Factor/training: `:1010-1013`.
- Quantity: `max(1, round(acres * 14,000 * factor * trainingFactor))` (`:197`, `:1014-1022`).
- Grade/value: `:1023-1033`.
- Provisional haircut: source tolerance 50 (`source-register.ts:1423-1442`) read by `fastBearingProvisionalHaircutPct` (`perennial-blocks.ts:218-232`), applied at `:1060-1069`; lot marker `:1078-1085`; disclosure `FAST_BEARING_PERENNIAL_PROVISIONAL` (`:207-214`).
- History/backfill: `:1034`, `:938-965`, `:1038-1059`; bound `:262`.
- Invariants: `invariants-extra.ts:513-529`.

## Findings

- **H-01** (High): provider schema omits `field_id` for harvest (and prune/remove/record).
- **L-07** (Low): quality scales quantity and grade price.

## Not verified

- A real in-year harvest through the dispatcher and its exact lot value: **runtime not re-probed**. The arithmetic is source-derived.
