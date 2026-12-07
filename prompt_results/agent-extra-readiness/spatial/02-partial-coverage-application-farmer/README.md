# Partial-coverage application farmer audit

Lens: half-field applications burn locally, spread pests and respect buffers. Fixed setup: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## Overall verdict

**Partially functional.** Half-field application is real and zone-local: `applyFertilizerToZones`, `applyManureToZones`, `applySprayToZones` and `spreadPestZoneToZone` are called from the live zone-commit path. Two guarantees fail from source evidence: setback buffers are never enforced as a per-cell block (`bufferMaskBlocked` has no caller), and weather/drift does not condition the zone application (no wind is passed). The deposits also land in `zoneSoils`, not the grid rasters that settle `qDay`.

## Technical vs economic result

- Technical: local deposit and local spray damage work; buffer enforcement and weather coupling do not.
- Economic: zone soil feeds some settlement reads, but the grid quality multiplier that prices harvest and NAV is driven by separate rasters, so a half-field pass's economic signal is split across two stores.

## Index

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-coverage-truth.md](stage-2-coverage-truth.md)
- [stage-3-local-nutrient-deposit.md](stage-3-local-nutrient-deposit.md)
- [stage-4-manure-buffers.md](stage-4-manure-buffers.md)
- [stage-5-spray-pests.md](stage-5-spray-pests.md)
- [stage-6-weather-coupling.md](stage-6-weather-coupling.md)
- [stage-7-live-callers.md](stage-7-live-callers.md)
- [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
