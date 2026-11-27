# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that partial-coverage applications are locally settled?

## Probe [runtime-probed]

`bun run farmbench run --seed 1` → 1460 steps, NAV 12,083,605 cents, hash `26d5020f…`. The no-op driver performs no applications, so this season contains no coverage masks or deposits. `state2.ts` proved the realism grid Night-close machinery (52 chunks closed, `gridQuality` written) on a 1 m field; `pure.ts` proved mask fraction, rate capping, spray damage, setback predicate and pest spill arithmetic. No tool-driven half-field pass was completed in this audit, so no end-to-end local-deposit claim is made.

## What is observable today

- Work-order `coverage.doneRuns`, `doneAcres` and `zoneProgress` via `get_work_orders`.
- Zone `acres`, pest/disease and grid shape via `get_zone_detail`.
- Moisture/checksum via `get_grid_status`; no N/P/K, burn, sprayDamage or qDay fields in any tool.
- Spray damage and pest spill are settled in zone/legacy state (`crop-zone-commit.ts:487-513,848-857`) but not surfaced per cell.

## Verdict

The partial-coverage math is live for zone-level settlement, but the audit's persona cannot observe or drive a locally burning half-field end-to-end: the rate cap neutralizes double-rate concentration (F2), the cell raster is not fed by applications (F1), the buffer mask is dead (F3), and the read surface omits the relevant state (F4).

## Fix

Add a scripted seeded driver under `realism_v1 --cellM 5` that completes a half-field fertilize/spray order, then asserts in the run result: worked-cell N delta, headland N unchanged, per-cell burn factor, zone qDay, neighbour pest pressure, and setback breach flag. Expose those fields through `get_grid_status`/`get_zone_detail`.
