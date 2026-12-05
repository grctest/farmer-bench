# Stage 3 — Settings

**Gate verdict: partial.** The provider schema and handler accept the five combine settings with bounds and aliases, and settlement prices them when they reach the order effect or the machine seam. On the shipped zoned path the per-order settings are silently discarded.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| Public tool/schema | `harvest_field` (`src/farmbench/tools/registry/field-work.ts:599`) declares a hand-written closed schema with `cylinderConcaveMm` 0–30, `fanRpm` 400–1500, `groundSpeedKph` 2–12, plus rotor/sieve and aliases (`field-work.ts:607-623`); `tests/harvest-context.test.ts:34-88` asserts the schema and `validateToolArgs` acceptance | source-verified |
| Registration/availability | phase `'*'` (`field-work.ts:602`), `field_work` domain; no extra state predicate | source-verified |
| Handler parse/aliases | `createHarvestWorkOrder` reads all five settings and aliases (`registry-work-order-harvest.ts:377-395`) | source-verified |
| Bounds | `combineSettingsInBounds` (`engine/harvest.ts:416`) and per-field checks (`registry-work-order-harvest.ts:404-464`) | source-verified |
| Persisted effect (whole-field path) | `effectData` carries the settings (`registry-work-order-harvest.ts:465-478`) | source-verified |
| Persisted effect (zoned path) | `createZonedHarvestWorkOrder` builds `effectData` with only `kind`, `cropId`, `use`, `trafficOverride` (`registry-work-order-harvest.ts:752-757`); it never copies the parsed settings, header or frost fields | source-verified |
| Live routing | Any field with zones routes to the zoned builder (`registry-work-order-harvest.ts:136-141`); single mode materialises two zones on every field (`lat.md/crops.md#Crops and soil`, `buildOpeningStripZonesForField`) | source-verified |
| Alternate live seam | `configure_machine` persists settings on the machine (`machinery-configure.ts:417-440`), and settlement reads `harvestMachine?.combineSettings` (`crop-completion-harvest.ts:824`) | source-verified |
| Settlement consumption | `combineLossFromSettings` (`harvest.ts:355`) merges machine settings and `effectData` (`crop-completion-harvest.ts:821-838`); rotor loss and cracked dockage feed quantity/value and the harvest report (`:1256,1354-1368`) | source-verified |
| Parallel Night authority | `combineRotorLossPct` (`machinery.ts:1636`) and `crackedGrainDockPct` (`:1665`) in `machinery-system.ts:1507-1511`, guarded by `hasCombineLossApplied` (`harvest.ts:41`, lot stamp `crop-completion-harvest.ts:1319`) | source-verified |
| Persisted state | Lot `harvestReport.rotorLossPct`/`crackedGrainPct`/`dockageCentsPerBu` (`harvest.ts:154-158`), lot quantity/value, cracked > 0.08 downgrades to `sample` (`crop-completion-harvest.ts:1256`) | source-verified |
| Observation | `COMBINE_SETTINGS_LOSS` notice from the Night pass (`machinery-system.ts:1531-1543`); cracked-grain dock readout (`observe-views-slices.ts:285-328`) | source-verified |
| Ledger/NAV | Harvest lot value is net of dockage (`harvest.ts:908-914`); sale posts cash and NAV prices the lot (`scoring.ts:782`) | source-verified |
| Gate verdict | Partial — V32-01 | source-verified |

## Findings in this stage

- **V32-01 (High)**: `harvest_field` advertises and validates combine settings, but the live zoned path drops them (`registry-work-order-harvest.ts:752-757`). The historical framing "unreachable at validation" is **not reproducible**: the schema is hand-written and admits them (`field-work.ts:607-623`, `tests/harvest-context.test.ts:73-88`). The current defect is "accepted but not consumed on the default path". Machine-level `configure_machine` settings still reach settlement, so the persona is not fully blocked.
- **V32-02 (Low)**: two combine-loss formulas exist (`combineLossFromSettings` at settlement; `combineRotorLossPct`/`crackedGrainDockPct` at Night), prevented from double-counting only by the `combineLossApplied` stamp. They can drift.
