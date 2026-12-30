# Stage 5 — Multi-year maturation and the bearing gate

## Scope

Verify `harvestBlock` returns `NOT_BEARING` while
`clock.yearIndex − establishedYearIndex + 1 < bearingAgeYears` (3 for peach),
and that the 365-day horizon honesty is preserved: a block that cannot bear
within one run must be reported as a capital/NAV play, not a fake harvest. For
`peach`: a three-year bearing horizon, so no peach sale can occur inside a
single 365-day run.

**Verdict: pass (as designed).** The gate is correct and the horizon is
disclosed rather than faked. The in-year bearing leg is unreachable by design
for a three-year-bearing crop; it is exercised only in a multi-year horizon.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| `NOT_BEARING` while age < 3 | pass | source-verified | `perennial-blocks.ts:979-980` — `const age = clock.yearIndex - block.establishedYearIndex + 1; if (age < profile.bearingAgeYears) return NOT_BEARING`; `bearingAgeYears: 3` (`:153`) |
| Establishment-day guard | pass | source-verified | `:981-986` — `yearIndex === establishedYearIndex && day <= establishedDay` → `NOT_BEARING` |
| First qualifying year is `establishedYearIndex + 2` | pass | source-verified | `perennialBlockView` `:1647-1648` `bearingYearIndex = establishedYearIndex + bearingAgeYears - 1`; `nextHarvestYearIndex` `:1772-1776` |
| Horizon honesty is published | pass | source-verified | `PERENNIAL_RUN_HORIZON_YEARS = ceil(DAYS_PER_CROP_YEAR / 365) = 1` (`:109`); `perennialBlockView` computes `yearsToBearing`, `bearsWithinHorizon`, `horizonYears`, `paybackBeyondHorizon` (`:1604-1609`, `:1660-1667`) |
| `get_perennial_status` tells the truth | pass | source-verified | `registry/perennial-blocks.ts:660-720` — `yearsToBearing`, `paybackBeyondHorizon`, and a warning naming the 365-day year when a new block cannot repay |
| Payback alert exists | pass | source-verified | `observe-alerts.ts:1340-1372` `perennialPaybackAlerts` publishes "horizon ends before bearing" with `basis: advisory-projection` |
| No fake harvest path | pass | source-verified | `harvestBlock` has no bypass; the only success entry is after the age gate, and the tool `harvest_perennial_block` does not accept any maturity override |
| 365-day run cannot sell peach | pass | source-verified | `yearIndex` stays 0 for a 365-day run (`clock.ts:96-97`); age at the end of year 0 is 1 < 3 → every harvest attempt returns `NOT_BEARING` |

## End-to-end trace

| Trace element | Value |
|---|---|
| Public tool / action | `harvest_perennial_block` (order 150.5, `field_work`, phase `M/A/E`) |
| Schema | Closed hand-written `inputSchema` requiring `fieldId|field_id`, plus `dry_run` |
| Availability predicate | phase `M`/`A`/`E`; `perennialCapacityGate(state, 'harvest')` (3 owner hours); frost gate (`water-operations.ts:863`) |
| Handler | `registry/perennial-blocks.ts:363-450` |
| Engine mutation | `harvestBlock` (`perennial-blocks.ts:961-1123`) — returns `{ok:false, code:'NOT_BEARING'}` before any field/lot write |
| Scheduler / Night caller | none (synchronous) |
| Persisted state | on refusal: unchanged; the observation derives age from `establishedYearIndex` and `state.clock` |
| Observation / alert | `perennialBlockView.ageYears / yearsToBearing / bearingYearIndex / bearsWithinHorizon / paybackBeyondHorizon`; `perennial:harvest:<fieldId>` alert fires only from `day > thinEndDay` and only when `isBearingAge` is true (`perennial-blocks.ts:1985-2006`) |
| Ledger / NAV settlement | none in year 0; the establishment structure remains in `computeNav`'s `structures` bucket (stage 9) |
| Key symbols | `harvestBlock`, `perennialBlockView`, `PERENNIAL_RUN_HORIZON_YEARS`, `perennialPaybackAlerts` |

## Notes

- By design, a peach block in a 365-day run is a capital/NAV play: establish,
  prune, thin, carry the undepreciated structure, optionally remove. No peach
  lot can be minted in year 0 or year 1.
- In a multi-year run (e.g. `horizonDays = 1095`), year 2 (`yearIndex = 2`) is
  the first harvesting year and the harvest leg of stages 7–8 becomes reachable.

## Evidence classes

- source-verified: every row above.
- runtime-probed: none.
- committed-artifact: `tests/unit/engine/perennial-blocks.test.ts`; not re-run.
