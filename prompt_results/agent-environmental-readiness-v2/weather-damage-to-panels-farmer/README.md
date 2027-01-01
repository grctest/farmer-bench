# Prompt: The weather-damage-to-panels farmer

Audit report for `prompts/environmental-prompts/43-weather-damage-to-panels-farmer.md`.
Re-derived from the current `src/` and `lat.md/` trees on 2026-12-28 with fixed-seed
engine/dispatcher probes (`--seed 1` and seeds 1-12 for event roll).

## Verdict

**Ready — all findings implemented and verified (2026-12-30).**

Structural weather damage reaches real state, real asset value and NAV: a storm
writes `structure.condition`, re-stamps `resaleValueCents`, appears in
`STRUCTURE_STORM_DAMAGE` notices, lowers NAV through `structureConditionCents`,
and derates metered energy revenue through `energyCapacityFactor`. Extremes
(hail, derecho, blizzard, flood, storm, wind, fire) are default enabled and do
occur in fixed-seed years.

The agent-facing loop is now closed: the hail swath localizes damage to the
field energy installation (and field infrastructure assets) while field-less
yard structures take the published background share, `fire` no longer
double-damages, armed catalog events apply structural damage on their active
tick, `get_extreme_outlook` accepts catalog aliases without throwing,
`enabledExtremePack` gates every calibrated storm extreme, storm-damaged
structures are directly repairable (with an optional hardening purchase), and
the energy conversion, structural capacity factor and swath readouts are
published in the field/structure/observation surfaces. See the Implementation
status table in [findings-and-fixes.md](findings-and-fixes.md).

## Evidence summary

| Stage | Result | Strongest evidence |
|---|---|---|
| 01 Orientation | Ready | `get_structure_status`, `get_enterprise_status` and observation expose condition and `capacityFactor`; `get_field_status` now publishes the energy conversion block |
| 02 Extreme signal | Ready | Extremes fire naturally (runtime-probed seeds 1-12); `get_extreme_outlook` accepts `eventId`/`includeDeclaredTrigger` and catalog aliases; pack gates every calibrated extreme |
| 03 Hail swath | Ready | `hailSwathIntensity`/`hailDamageForField` reach the energy installation and field assets, not field-less yard structures; active swath is exposed in `hailOutlook` |
| 04 Event registration | Ready | `fire` only applies the targeted burn; armed events apply storm/structure/outage damage once on their active tick |
| 05 Structure entry | Ready | `convertFieldToEnergy` creates a structure + `EnergySite`; settlement reads `energyCapacityFactor(condition)`; `stormProtected` hardening is purchasable |
| 06 NAV haircut | Ready | `applyStructureConditionWrite` → `structureWriteDownCents` → `structureConditionCents`; probe NAV fell 12.4M cents on one high-severity hail day |
| 07 Profit | Ready | Seed-2 events take all six structures to 0 and NAV 22.1M → 10.3M; `repair_structure` is reachable on day one for storm damage and accepts hardening |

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

