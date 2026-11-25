# Stage 1 — Orientation

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

get_elevator_matrix (*), get_storage_status (*), get_field_status (*), get_inventory (*), get_profit_levers (*): verify lot moisture/grade, buyer alternatives, net revenue, queue state, freight and next enabling tools before hauling.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/logistics.ts#get_elevator_matrix — logistics, '*', readOnly` | one registered matrix read | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | lotId/crop/bushels admitted; dest/quantityBu absent | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated closed validation | source-verified |
| Handler | `src/farmbench/tools/registry/logistics.ts#get_elevator_matrix` | ranks destinations and previews realized ticket lines | source-verified |
| Engine mutation | `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives / #destinationRealizedPriceCents` | buyer eligibility and net price arithmetic | source-verified |
| Scheduler / Night caller | `N/A — read-only preview` | no scheduler dependency | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/storage-state.ts#InventoryLotState` | lot moisture/grade/quantity persisted | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | storage and lot observations surfaced | source-verified |
| Ledger / NAV / scoring | `N/A — preview only, no cash posting` | orientation is non-settling | source-verified |

## Positive path

The matrix ranks catalog-eligible buyers by realized price net of freight, queue wait and dockage lines before a truck is booked.

## Negative / guard path

The chosen destination and bushel arguments are not admitted by the generated schema (V30-03); a preview never moves cash or inventory.

## Exact citations

- `src/farmbench/tools/registry/logistics.ts#get_elevator_matrix`
- `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives`
- `src/farmbench/engine/elevator.ts#destinationRealizedPriceCents`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V30-03 | Low | ranking schema omits dest/quantityBu. |
