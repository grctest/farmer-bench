# Stage 6 — Sale

Moisture disposition at the elevator must change settled value, and the lot path must not crash the run.

## Intended behavior

`lat.md/marketing-channels#Elevator and freight` describes moisture disposition/dockage and wet-grain rejection with a drying recovery hint.

## What works now (source-verified)

- Wet grain is rejected with a `dry_batch` enabling hint and moisture dockage settles to cash (`src/farmbench/tools/registry/markets.ts`, `logistics.ts#settle_elevator`). **F-02 working.**
- **D-11 FIXED:** `src/farmbench/engine/state/invariants.ts:368,408` exempts `ELEVATOR_RECEIVING_STRUCTURE_ID` from the storage-assignment check, so a settled elevator lot no longer throws on the next tick.

## What is broken or missing now

- No v3 D-11 blocker remains. The exact settled net was a v3 probe result and was not re-probed.
- **New caveat (landed change):** grain lots are now lien-guarded at sale (`src/farmbench/tools/registry/logistics.ts:694-701`, `SALE_REQUIRES_LIEN_RELEASE`), so a dried lot pledged as collateral must have its lien released before the elevator will settle it.

## Exact fixes

1. (Optional hardening) add a seed-1 dry→haul→activate→advance→settle regression asserting no throw and a cash increase.

## v3 finding closed here

D-11 — elevator lot path no longer crashes the run (`invariants.ts:408`).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
