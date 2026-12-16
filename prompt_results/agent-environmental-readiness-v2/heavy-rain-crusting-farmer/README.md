# Heavy-rain crusting farmer - environmental readiness audit

Lens: heavy rain after planting crusts the soil, cuts emergence and forces replant
decisions. Fixed seed, 365-day run, public tool surface, no live provider.

## Evidence labels used in this folder

- **source-verified** - read directly in `src/` during this audit.
- **committed-artifact** - read from a checked-in artifact (`docs/`, `lat.md/`).
- **runtime-probed** - produced by executing code in this session.
- **historical** - reported by `lat.md/` or `CHANGELOG.md` prose, not re-run.

No runtime probe was run for this prompt: the full test suite and the full check
chain are out of scope, and the mechanics below are readable statically.

## Documents

| Stage | Document | Focus |
|---|---|---|
| 1 | [01-orientation.md](01-orientation.md) | field status, climate, rain and trafficability before planting |
| 2 | [02-planting-window.md](02-planting-window.md) | soil-temperature gate, seedbed factors, work orders |
| 3 | [03-heavy-rain-crusting.md](03-heavy-rain-crusting.md) | does rain actually cut emergence |
| 4 | [04-population-assessment.md](04-population-assessment.md) | emerged plants vs target, replant trigger |
| 5 | [05-replant-execution.md](05-replant-execution.md) | replant orders, second seed cost, new window |
| 6 | [06-stand-recovery-yield.md](06-stand-recovery-yield.md) | population into yield, penalty reconciled at harvest |
| 7 | [07-profit.md](07-profit.md) | does the fixed-seed year reward the crust response |
| - | [findings-and-fixes.md](findings-and-fixes.md) | severity-ranked findings with exact fixes |

## Verdict

The crusting chain is real end-to-end (texture-driven loss -> quality and stand
telemetry -> replant trigger -> replant advice tool -> planting tool replant path
-> yield). It is thin at the *decision* edges: the advice tool ignores fresh
caller rain, the loss is texture-gated to two textures, and the incident
playbook replant is field-agnostic. No Critical finding; two Medium, four Low.

## Key sources

- `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`,
  `#REPLANT_TRIGGERS`, `#replantTriggered`
- `src/farmbench/engine/crop-zones.ts#cropWeatherStress`
- `src/farmbench/engine/agronomy.ts#createAgronomySystem`
- `src/farmbench/tools/registry/observability.ts#getReplantAdvice`
- `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`,
  `#REPLANT_YIELD_FACTOR`, `#applyPlaybookAssetEffect`
- `lat.md/crops.md#Planting timing and weather losses`, `lat.md/weather.md#Daily weather`
