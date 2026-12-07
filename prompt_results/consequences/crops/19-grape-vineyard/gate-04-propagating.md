# Gate 4 — Propagating (grape vineyard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| NAV structure | `PERENNIAL-<fieldId>` structure (`perennial-blocks.ts:246-248,401-408`) summed into `structures` NAV (`scoring.ts:584-590`) | source-verified | Pass |
| Owner-hour / labour cap | `PERENNIAL_OWNER_HOURS` 4/2/2/3/2 (`registry/perennial-blocks.ts:31-33`); `perennialCapacityGate` compares `workedHoursToday + hours > maxHoursPerDay` (`42-64`) and returns `OWNER_HOURS_EXCEEDED` with `enablingTool:'end_day'` | source-verified | Pass |
| Other blocks | Gate and `workedHoursToday` are shared across blocks; the cap is farm-wide (`42-64`) | source-verified | Pass |
| Fruit lots | `harvestBlock` appends `FRUIT-<fieldId>-<year>` to inventory (`perennial-blocks.ts:883,964-989`) | source-verified | Pass |
| Liens | `lienSaleGuard(state.programsState?.applications, lot.id)` blocks sale (`perennial-blocks.ts:1058-1061`) | source-verified | Pass |
| Successor field use | `removeBlock` appends a bounded `fieldHistory` row with `diseasePressurePct` (`perennial-blocks.ts:1218-1234`); `establishBlock` reads it via `orchardReplantSuccessorPressure` (`363-386,736-765`) | source-verified | Pass |
| Disease writer | `recordBlockDiseasePressure` is exported (`702-724`) but has **no caller** in `src/farmbench` | source-verified | Gap |

## Gate verdict
**Partial.** Propagation into NAV, owner hours, lots, liens and replant pressure is real. The
in-season disease source that would feed the successor path is uncalled, so a block can only
carry disease it inherited at establishment (or that a seeded/opening state already had). The
prompt premise that `grape` is absent from the host map is stale: `crop-quality.ts:1638` maps
it to `orchard_replant`.
