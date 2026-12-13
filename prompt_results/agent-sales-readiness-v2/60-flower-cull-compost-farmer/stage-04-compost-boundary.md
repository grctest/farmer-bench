# Stage 4 - Compost boundary: can flower cull feed `buildCompostPile`, and is finished mass bounded?

## Probe

Command (not run in this source-only batch): seed 1, call `manage_manure` build-compost with a flower-cull lot in inventory and a registered manure facility; expect a named refusal or a real feedstock debit. Seed 1. No observed result is claimed.

## Source inspected

- `manure-storage.ts#buildCompostPile` (`:861-930`) resolves a manure facility and requires `feedstockKg <= facility.levelKg` (`INSUFFICIENT_INVENTORY`), then `removeManureFromPool` + `drawManureFromStorage(..., 'windrowFeed', facilityId)`. No flower lot is consulted.
- `COMPOST_FINISHED_SHARE = 0.55`, `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60` (`:102-104`); the finished mass is `floor(feedstockKg * 0.55)` and `lostKg` is the remainder (`:920-921`), so finished compost is bounded rather than created from nothing.
- Tool: `manage_manure` (`tools/registry/manure-storage.ts:85`).
- Nearest owner: the manure-storage feedstock path; there is no flower-cull feedstock record in the catalog (no cull product exists under `catalog/data/products/`).

## Assessment

Broken for this lens (F1, medium): flower cull cannot be composted. The only feedstock is stored herd manure, so the "route cull stems to compost" half of the boundary is missing wiring, not a live route. The mass bound itself is correct. Fix: let `buildCompostPile` draw from a named inventory lot (flower cull included) as an alternative feedstock source, or add a flower-cull product + a compost intake entry; keep `COMPOST_FINISHED_SHARE` as the mass authority.

Runtime: not re-probed.
