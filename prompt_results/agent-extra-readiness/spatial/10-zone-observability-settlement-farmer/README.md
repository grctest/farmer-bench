# 10 — Zone observability & settlement farmer (agentic-readiness audit)

Lens: **zonal crop lifecycle and per-zone settlement settle each planted zone exactly once under realism** for a 365-day, fixed-seed (`--seed 1`) AI farmer on the public tool surface.

Audit mode: **source-only** (per `_rerun/RULES.md`). No `bun` probe, dispatcher run, full test suite or live model provider was executed; runtime behavior is **not re-probed**. Findings cite file/symbol pairs and their live-caller chains.

## Verdict

**Partial.** The zonal lifecycle is real and wired: planting, advancing and harvesting each target exactly one zone, fan-out plans enumerate targets without duplicates, and C-owned zone commits are idempotent through commit bits. The exactly-once *settlement* claim is weaker than documented:

- `applyZoneCompletion` sets the commit bit and emits `ZONE_COMPLETE` **before** `applyZoneDECommit` can refuse to settle (harvest not ready / PHI / already-standing plant), and the refusal leaves no durable notice;
- the mixed-field skip notice lives only in the tool response payload, and when **no** zone passes its gate the order books every requested zone anyway;
- per-zone observation exposes only stage/GDD/status, not crop identity or harvest readiness.

Severity counts: **2 high, 2 medium, 3 low** (see `findings-and-fixes.md`).

## Documents

| Stage | Document |
|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) |
| 2. Plan fanout | [02-plan-fanout.md](02-plan-fanout.md) |
| 3. Mixed-field notice | [03-mixed-field-notice.md](03-mixed-field-notice.md) |
| 4. Plant | [04-plant.md](04-plant.md) |
| 5. Advance | [05-advance.md](05-advance.md) |
| 6. Harvest | [06-harvest.md](06-harvest.md) |
| 7. Settlement | [07-settlement.md](07-settlement.md) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification notes | [verification.md](verification.md) |

## Design context used

- `lat.md/spatial-realism.md#Field zones`
- `lat.md/engine-support.md#Zone commits and spatial health`
- `lat.md/crops.md#Crop development`
- `lat.md/simulation.md#Phase clock`
- `README.md`
