# Stage 5 — Spray damage and pests

Question: does `sprayDamageForDeposit` burn only the over-sprayed zone, and does pest pressure move to neighbours?

## Source-verified spray chain

`src/farmbench/engine/spatial-nutrients-spray-health.ts#sprayDamageForDeposit:672-696` applies the 1.5× trigger, 0.4 slope and 0.5 cap. Its production caller is `src/farmbench/engine/crop-operations.ts:811` (legacy scalar spray settlement); `sprayDamageForDeposit` is also used internally at `:741`. `applySprayToZones`-style per-zone writes at `:808-823` feed `sprayDamage` into `ZonePlot.sprayDamage`, consumed by `crop-zone-commit.ts:487-513` and `writeZonePlots`.

`src/farmbench/engine/spatial-nutrients-spray-health.ts#spreadPestZoneToZone:1228-1247` caps per-tick spillover at `INTER_ZONE_SPILLOVER_CAP = 0.05` in hazard form. Live callers: `crop-zone-commit.ts:848,857` (pest and disease spillover producers).

## Runtime probe [runtime-probed]

`pure.ts`:

- `sprayDamageForDeposit` at 2× label = **0.2**, at 1.2× = **0**; `sprayDepositCell` at 2× = `{deposit: 2, damage: 0.2}` (the latter has no production caller).
- `spreadPestZoneToZone({from:0.8, to:0.2, draw:0.001, wind:1, shared:true})` → **0.2005**; with draw 0.9 → **0.2**. Pest pressure moves, but by at most the small capped hazard, consistent with the anti-chaos design.

## What works / what is broken

Over-rate spray damage is live and local to the zone whose deposit is over label. Pest pressure is moved between zones rather than deleted. The gaps are: `sprayDepositCell` (the grid kernel) is unwired, and grid physical quality is hail-only (`grid-tick.ts:638`), so a local over-spray cannot debit the *grid* layer even though the zone/legacy path does.

## Fix

Wire `sprayDepositCell` into `updateDirtyChunks` so the deposit/damage also reaches cell physical quality, and expose per-zone `sprayDamage` and pest pressure through `get_zone_detail`. Keep the spillover cap; add a seeded test asserting neighbour pressure rises after a local spray.
