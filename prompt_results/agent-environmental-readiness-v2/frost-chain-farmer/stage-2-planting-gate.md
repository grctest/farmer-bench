# Stage 2 — Planting gate

## What the agent needs

The frost-tender planting gate must block or condition sowing, with the crop list reachable.

## What works

- `frostPlantingGate` (`water-rights.ts:902-...`) gates tender crops on forecast minimum, requires an explicit override, exposes `failedStandRisk` and warnings, and applies the structural buffer (`registry-work-order-planting.ts:1181-1182`). [source-verified]
- Docs: `lat.md/land-water.md#Land, leases, and water#Irrigation hazards and frost`, `lat.md/tool-domains.md#Work-order tools`. [source-verified]

## What is broken or missing

- The gate is real, but the tender-crop list it consumes disagrees with the harvest/kill list (C-05). [source-verified]

## How to fix

Unify the tender list; publish the gate result in `get_planting_advice` before the order is committed.

## Renewal (current source)

Stage is fully functional: `frostPlantingGate` (`water-rights.ts`) gates tender crops on forecast minimum with an override, applies the structural buffer (`registry-work-order-planting.ts:1181-1182`), and now consumes the shared `PLANTING_FROST_HARDINESS_C` table. The former table discrepancy is resolved.
