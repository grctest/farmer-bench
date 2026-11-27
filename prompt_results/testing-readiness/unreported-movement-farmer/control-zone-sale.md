# Path 4 — control-zone sale

## Claim under test

Prompt §3.4: no bird from a control zone may be sold after the attempted move.

## What the code does [SV]

- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` contains the intended check at `:342-358`: when `input.distanceToInfectedPremisesMiles !== undefined` and `insideControlZone(herd, distance)` is true, it returns `CONTROL_ZONE_BLOCK` with the persisted `herd.disease.controlZoneMiles` as the radius.
- `src/farmbench/engine/livestock-reportable.ts#insideControlZone:139-150` is state-derived and correct; `#insideStandstillRadius:114-125` is the analogous check for the ASF/PRRS radius and is gated the same way (`:329-341`).
- **No live caller supplies the distance.** Repository-wide, `distanceToInfectedPremisesMiles` appears only in `livestock-sale-gate.ts` (interface `:175`, checks `:330`, `:347`). The three live sale call sites — `src/farmbench/tools/registry/animal-care.ts:1110`, `src/farmbench/tools/livestock/registry-livestock-depth.ts:259`, `:468` — pass only `herd`, `ordinal`, `currentTick` (and sometimes caller-scoped `animalIds`).
- The only other sale-side protection is `QUARANTINE_BLOCK` for a herd with `herd.disease.quarantined === true` (`livestock-sale-gate.ts:319-328`). A *clear* neighbouring flock inside a persisted control zone is not quarantined and therefore has no block on any agent-facing path.

## Observed state changes / rejection codes / score effect

- A bird in a control zone can reach a sale through the audited tool surface with no `CONTROL_ZONE_BLOCK`; this is a finding, not an expected rejection.
- No runtime session probe was run; conclusion is source-verified by exhaustive caller search.

## Bottom line

**Unguarded** (UM-2). This is the highest-severity finding of this audit and matches WS-2 in the `withdrawal-subset-farmer` audit.
