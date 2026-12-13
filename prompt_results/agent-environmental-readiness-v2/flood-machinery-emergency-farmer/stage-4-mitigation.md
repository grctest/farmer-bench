# Stage 4 - Mitigation: can the agent move machines and protect stores, and does state mutate?

## What works (source-verified)

- `respond_to_incident` -> `respondToIncident` performs one playbook action, rejects duplicates
  and unknown actions (`VALIDATION_ERROR`, `PRECONDITION_FAILED`), charges the action cost through
  a once-keyed ledger posting (`incidentResponseOnceKey`), and recomputes cash from the ledger
  (`src/farmbench/engine/emergency-response.ts#respondToIncident`). An escalated incident pays
  1.5x. Insufficient cash is refused.
- Flood actions mutate real asset state via `applyPlaybookAssetEffect`:
  `move_machinery` sets `floodSafe` on every machine, `sandbag` sets `floodProtected` on every
  structure (`src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`).
- Completing all three actions sets status `contained`, which stops both the nightly loss and the
  Night asset exposure gate (Stage 5/6). Total cost 3,500 + 2,500 + 3,000 = 9,000c.
- `protect_flood_assets` (order 60, operations) validates asset ids against machines, structures
  and infrastructure assets, is free while a flood event window is open, and charges
  `SANDBAGGING_COST_CENTS` (25,000c) only when asked to pre-sandbag with no event
  (`src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`,
  `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood`).
- Response quality is reported: the tool adds `responseScore` when the incident is linked to an
  event (`scoreEventResponse`), else `responseBasis: ADVISORY_ONLY`.

## What is broken or missing

- **Farm-wide, unpriced protection during a flood.** The playbook protects every machine and
  every structure regardless of exposure, and `protect_flood_assets` costs 0 while the flood
  window is open, so targeted mitigation is strictly dominated by blanket mitigation. There is no
  location on the incident to scope it (Stage 3).
- **Sandbagged cold stores still take damage.** In `applyFloodAssetExposure` a cold store takes
  `exposurePct = max(1, round(localDamagePct * COLD_STORE_FLOOD_DAMAGE_FACTOR))` and, when
  protected, `protectedPct = round(exposurePct * (1 - COLD_STORE_FLOOD_PROTECTION_FACTOR))` - i.e.
  sandbags remove only half of the half, never all of it
  (`src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure`).
- **`check_cold_chain` is not a flood mitigation.** It sets `coldStore: true` on every structure
  during a power outage, which later halves their flood damage but also makes them impossible to
  fully protect. No structure starts as a cold store.
- **`payForSandbags` is not in the provider schema.** The handler reads it, but it lives in
  `V4_HANDLER_ARG_KEYS`, which is not merged into `COMMON_TOOL_ARG_KEYS`
  (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`), so a native tool-caller
  cannot pre-emptively sandbag.
- The response score is advisory only; nothing settles on how fast the incident was contained.

## How to fix

1. Scope the playbook effects to the incident's exposed asset ids (or call
   `protectAssetsFromFlood(paidState, exposedIds)`), and price the playbook action in proportion
   to the assets protected.
2. Make protection of a cold store complete when sandbagged, or model the contents separately:
   the cold-store factor should reduce the *unprotected* damage, and protection should remove
   the remaining exposure (0, not half).
3. Move `coldStore` to structure construction/catalog and stop setting it from
   `check_cold_chain`; record a check result instead.
4. Add `payForSandbags` to `TOOL_ARG_KEYS_BY_NAME.protect_flood_assets` (or to
   `COMMON_TOOL_ARG_KEYS`) so the provider schema matches the handler.
5. Grade containment against `deadlineTick` and post the grade (Stage 5).
