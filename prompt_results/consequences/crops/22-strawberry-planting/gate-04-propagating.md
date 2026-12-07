# Gate 4 — Propagating (strawberry planting)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| NAV structure | `PERENNIAL-<fieldId>` (`perennial-blocks.ts:246-248,401-408`) in structures NAV (`scoring.ts:584-590`) | source-verified | Pass |
| Owner-hour cap | `PERENNIAL_OWNER_HOURS` 4/2/2/3/2 (`registry/perennial-blocks.ts:31-33`); gate `42-64` returns `OWNER_HOURS_EXCEEDED` with `enablingTool:'end_day'` | source-verified | Pass |
| Other blocks | Shared farm-wide `workedHoursToday` (`42-64`) | source-verified | Pass |
| Provisional fruit lots | `FRUIT-<fieldId>-<year>` with `provisional`, `provisionalConstantId`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents` (`perennial-blocks.ts:947-963`) | source-verified | Pass |
| Liens | `lienSaleGuard` (`1058-1061`) | source-verified | Pass |
| Successor field use | fieldHistory (`1218-1234`) → `orchardReplantSuccessorPressure` (`363-386,736-765`) | source-verified | Pass |
| Disease writer | `recordBlockDiseasePressure` (`702-724`) has no caller | source-verified | Gap |
| Stand loss | No stand-loss state exists (only `diseasePressurePct`) | source-verified | Gap |

## Gate verdict
**Partial.** NAV, owner hours, provisional lots, liens and replant pressure propagate; the
in-season disease writer is uncalled and stand loss is not modelled. `strawberry` is in the host
map (`crop-quality.ts:1639`), so the prompt premise is stale.
