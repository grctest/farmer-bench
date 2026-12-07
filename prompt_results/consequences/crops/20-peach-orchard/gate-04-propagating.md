# Gate 4 — Propagating (peach orchard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| NAV structure | `PERENNIAL-<fieldId>` (`perennial-blocks.ts:246-248,401-408`) summed into structures NAV (`scoring.ts:584-590`) | source-verified | Pass |
| Owner-hour cap | `PERENNIAL_OWNER_HOURS` 4/2/2/3/2 (`registry/perennial-blocks.ts:31-33`); gate `42-64` returns `OWNER_HOURS_EXCEEDED` with `enablingTool:'end_day'` | source-verified | Pass |
| Other blocks | Shared farm-wide `workedHoursToday` cap (`42-64`) | source-verified | Pass |
| Fruit lots | `FRUIT-<fieldId>-<year>` appended (`perennial-blocks.ts:883,964-989`) | source-verified | Pass |
| Liens | `lienSaleGuard` on sale (`1058-1061`) | source-verified | Pass |
| Successor field use | `removeBlock` fieldHistory (`1218-1234`) consumed by `orchardReplantSuccessorPressure` (`363-386,736-765`) | source-verified | Pass |
| Disease writer | `recordBlockDiseasePressure` (`702-724`) has no caller | source-verified | Gap |

## Gate verdict
**Partial.** Propagation is real into NAV, owner hours, lots, liens and replant pressure; the
in-season disease writer is uncalled. `peach` is present in the host map
(`crop-quality.ts:1636`), so the prompt's "no peach host group" premise is stale.
