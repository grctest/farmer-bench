# Stage 1 — Orientation

**Question:** does `buildObservation` expose wool, fish and carcass lots with
grade and dressing yield before sale?

## What the source shows

- `src/farmbench/engine/observe.ts#buildObservation` / `observe-views.ts`
  project inventory and herd/product readouts with grade and product units.
- `get_inventory` returns wool and carcass lots with grade, quantity and unit.
- Pond status (grade, oxygen, disease) is published through `get_species_status`
  and the aquaculture section of observation (`observe.ts` reads `fishGrade`).
- `get_livestock_guide` (`tools/livestock/livestock.ts#livestockToolEntries`)
  publishes the lifecycle verb table with supported tools.
- The processor queue readout (`manage_livestock processor_queue`) exposes slot
  capacity and acceptance terms; `send_to_processing` reports the pricing.
- `get_quality_schedule` (`tools/registry/quotes.ts`) gives the grade table.

## Verdict

**Works.** The agent can inspect the product, grade and yield terms before selling.

## Evidence

Source-verified: `engine/observe-views.ts`, `engine/observe.ts`,
`tools/livestock/livestock.ts#livestockToolEntries`.
