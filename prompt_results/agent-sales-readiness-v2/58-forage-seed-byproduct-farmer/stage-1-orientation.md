# Stage 1: Orientation — The forage-seed-byproduct farmer

**Stage verdict: works.** Forage storage bands and graded lots are observable, but a seed-1 observation with no forage state exposes no forage sale slice.

## Intent from the design docs
`lat.md/marketing-channels.md` describes how forage/hay lots are listed and sold; `lat.md/crops.md#Forage enterprise` covers RFV testing and hay lots; `lat.md/catalog-domains.md#Products, markets, and finance` covers seed/byproduct catalog roles.

## What the current source actually does
- **runtime-probed:** seed-1 fresh `get_observation.sales` contains only `energyExport` (no forage slice); observation `domains` includes `storage`, and `droughtForageFactor`/`coverDaysRemaining` are published in the herd block, so the forecast is live.
- **source-verified:** `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` prune empty sales slices; `manage_forage action:"status"` is the live forage readout at `src/farmbench/tools/registry-work-order-forage.ts:109`.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe58b.ts`
- Seed: `1`
- Observed ledger delta: cash 0; no forage sales slice until a lot exists
- Source symbols inspected: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, `src/farmbench/tools/registry-work-order-forage.ts#manage_forage`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
