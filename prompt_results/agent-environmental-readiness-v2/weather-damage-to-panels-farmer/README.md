# Prompt: The weather-damage-to-panels farmer

Audit report for `prompts/environmental-prompts/43-weather-damage-to-panels-farmer.md`.
Re-derived from the current `src/` and `lat.md/` trees on 2026-12-28 with fixed-seed
engine/dispatcher probes (`--seed 1` and seeds 1-12 for event roll).

## Verdict

**Partially ready — the structural-damage plumbing is real, but the agent-facing
loop has blocking surface gaps.**

Structural weather damage reaches real state, real asset value and NAV: a storm
writes `structure.condition`, re-stamps `resaleValueCents`, appears in
`STRUCTURE_STORM_DAMAGE` notices, lowers NAV through `structureConditionCents`,
and derates metered energy revenue through `energyCapacityFactor`. Extremes
(hail, derecho, blizzard, flood, storm, wind, fire) are default enabled and do
occur in fixed-seed years.

The loop is not cleanly agentic, however: the hail swath is skipped for
structures/panels, `fire` double-damages structures, armed/staged catalog events
never apply structural damage, `get_extreme_outlook` rejects its documented
arguments (and throws a harness error on catalog event ids), and
`enabledExtremePack` only controls the heat dome.

## Evidence summary

| Stage | Result | Strongest evidence |
|---|---|---|
| 01 Orientation | Partial | `get_structure_status`, `get_enterprise_status` and observation expose condition; `get_field_status` does not expose the energy conversion |
| 02 Extreme signal | Partial | extremes fire naturally (runtime-probed seeds 1-12); `get_extreme_outlook` rejects `eventId`/`includeDeclaredTrigger`; pack only gates heat_dome |
| 03 Hail swath | Broken for panels | `hailSwathIntensity`/`hailDamageForField` reach crops and field assets, not the `structures[]` loop |
| 04 Event registration | Broken | `fire` double-damages structures; `armCatalogEvent` never applies structure damage |
| 05 Structure entry | Works (with gaps) | `convertFieldToEnergy` creates a structure + `EnergySite`; settlement reads `energyCapacityFactor(condition)` |
| 06 NAV haircut | Works | `applyStructureConditionWrite` → `structureWriteDownCents` → `structureConditionCents`; probe NAV fell 12.4M cents on one high-severity hail day |
| 07 Profit | Consequential, repair gated | Seed-2 events take all six structures to 0 and NAV 22.1M → 10.3M; `repair_structure` needs a construct work order and a machine absent from the starting fleet |

## Evidence classes

- `source-verified` — symbol read in the current tree.
- `runtime-probed` — executed with Bun against the current engine/dispatcher at a fixed seed.

Every runtime finding below was reproduced on the current tree; no live model
provider was invoked.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-extreme-signal.md](02-extreme-signal.md)
- [03-hail-swath.md](03-hail-swath.md)
- [04-event-registration.md](04-event-registration.md)
- [05-structure-entry.md](05-structure-entry.md)
- [06-nav-haircut.md](06-nav-haircut.md)
- [07-profit.md](07-profit.md)

## Method

- Read `README.md`, `lat.md/weather.md`, `lat.md/enterprise-economics.md`,
  `lat.md/events-markets.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
- Verified the source symbols named by the prompt and the structural-damage
  consumer chain (`calibrated-weather`, `weather`, `events`,
  `infrastructure-assets`, `diversified-enterprises`, `machinery`, `scoring`,
  `observe`, and the event / diversification / infrastructure tool registries).
- Ran fixed-seed Bun probes over the event system for seeds 1-12, a
  `convertFieldToEnergy` + hail + NAV + energy-settlement probe, a swath-vs-structure
  probe, an armed-event probe, and dispatcher calls to `get_structure_status`,
  `get_enterprise_status`, `get_field_status` and `get_extreme_outlook`.

