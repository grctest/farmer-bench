# Flower field zones (`flower_field_zones`) — entity readiness audit

Prompt: `prompts/plan-prompt/land-09-flower-field-zones.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — flower crop ids, per-zone cut counters, bunch-unit zone lots with cut ordinals, zoned history and fan-out exist; flower zones fall back to generic GDD/base temperature, the zoned cut skips the flower cooler gate, and zones share one weather reading. |
| Economic viability | **Not verifiable** — no authorized fixed-seed `realism_v1` flower run. |

Persona record: seed `1`, `realism_v1`, `--cellM 10`, `standard` opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-and-zone-creation.md](stage-1-identity-and-zone-creation.md) · [stage-2-per-zone-planting.md](stage-2-per-zone-planting.md) · [stage-3-gdd-maturity-cut-parity.md](stage-3-gdd-maturity-cut-parity.md) · [stage-4-zone-weather-soil.md](stage-4-zone-weather-soil.md) · [stage-5-zone-cut-work-orders.md](stage-5-zone-cut-work-orders.md) · [stage-6-bunch-units-no-bushel.md](stage-6-bunch-units-no-bushel.md) · [stage-7-quality-unique-lot-ids.md](stage-7-quality-unique-lot-ids.md) · [stage-8-heterogeneous-rollup.md](stage-8-heterogeneous-rollup.md) · [stage-9-rotation-memory.md](stage-9-rotation-memory.md) · [stage-10-failure-modes.md](stage-10-failure-modes.md) · [stage-11-profit-invariants.md](stage-11-profit-invariants.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/crop-zones.ts#ZONE_GDD_TARGETS` · `#ZONE_GDD_BASE_C` · `#harvestZone` · `#advanceZoneTick` · `#advanceAllZones` · `#microclimateForField` · `src/farmbench/engine/flower-contract.ts` · `src/farmbench/engine/flowers-quality.ts` · `src/farmbench/engine/zone-fanout.ts` · `src/farmbench/engine/crop-zone-commit.ts` · `src/farmbench/engine/crop-completion.ts#flowerCoolingGate` · `src/farmbench/engine/field-zones.ts#describeFieldZones`.
