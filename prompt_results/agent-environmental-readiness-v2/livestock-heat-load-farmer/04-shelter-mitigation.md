# Stage 4 - Shelter mitigation

## What works (source-verified)

- `#mitigateThermalLoad` (`livestock-ration.ts:1076-1105`) scales the heat and
  cold legs of the tick's thermal penalty by shelter kind and returns reduced
  thermal mortality and health penalty; the Night tick applies it
  (`livestock-tick.ts:245-252`).
- `#shelterThermalRelief` (1184-1225) publishes per-kind factors (barn 0.5 heat,
  shelter 0.6, windbreak 0.8) and the same cold factor cuts wind chill
  (`livestock-tick.ts:233-243`).
- `manage_livestock action=shelter` is a paid state mutation
  (8,000/22,000/60,000 cents) and `action=microclimate` persists brooder
  temperature, creep warmth, predator proofing and airflow hours
  (`registry-livestock-followups.ts:996-1066`,
  `registry-livestock-husbandry.ts:1182-1300`). Airflow hours now raise the heat
  intake factor (`livestock-ration.ts:981-984`).
- Dairy bulk-tank cooling is a real paid action set: `bind_tank`, `cool_tank`,
  `service_cooler` (capacity sized to ambient heat), with `get_dairy_status`
  publishing tank temperature, required versus installed capacity and graded
  dump share (`tools/registry/animal-care.ts:1920-2088`).

## Gaps for an agent

- Animal heat relief is still a fixed per-shelter constant: `mitigateThermalLoad`
  never reads ventilation, airflow or wetting (M4). Shade/sprinkler/fan actions
  for the animals do not exist.
- The `ventilation_controller` automation is a frost heater: on a warm Night it
  returns idle and changes nothing (`automation-effects.ts:526-566`).
- `airflowHours` is advertised in the `manage_livestock` description
  (`livestock.ts:97`) but is absent from the provider-facing argument schema
  (`input-schema-fallbacks.ts:1401-1420`), so a native tool-caller cannot send
  it (M4).
- Shelter has two authorities: the paid shelter action and `move_herd`, which
  overwrites `shelterKind` from the housing kind (L4).

## Verdict

**Partially functional**: shelter and dairy cooling mutate real state, but the
animal-cooling decision is static rather than a daily, measured lever.
