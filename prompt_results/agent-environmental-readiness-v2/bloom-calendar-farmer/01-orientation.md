# Stage 1 - Orientation

Question: can the agent see the bloom calendar, crop bloom stage and the
current nectar window before deciding anything?

## What works (source-verified)

- `get_apiary_quality` (`tools/registry/foundation.ts#apiaryQuality`, 778-900)
  reports per-colony grade, honey, forage index, water, siting hazard, drought
  and split readiness with an enabling-tool hint.
- `get_field_status` publishes each field's stand stage and a per-field
  `nectarWindow` (`observe-views.ts#fieldNectarWindow`, 704-741; attached at
  3908), plus cut-blackout state and enabling tool.
- `get_observation`'s apiary block now shows the bloom calendar in **run days**
  (`observe-views.ts` 4448-4462) - this was the previous H1 defect and is fixed.
- `apiaryAlerts` (`bees.ts` 842-851) raises a bloom-window warning and water /
  health alerts into the observation tail.

## Gaps for an agent

- **`get_apiary_quality` cannot see the bloom link.** It has no nectar window,
  no cut blackout, no calendar rows, and no field seam; `inBloom` is one global
  boolean from the wildflower calendar (line 870) and `forageIndex` is computed
  from that calendar while honey settlement uses a different bloom input (R-M2).
- **The apiary block's nectar window is not per colony.** One window is computed
  from the most recently cut field (or field 0) and copied onto every colony
  (R-M4, `observe-views.ts` 4341-4345 and 4386).
- **The calendar rows are anonymous.** They expose `{startDay,endDay,active}`
  but not which forage window it is (R-L5; `observe.ts` 1692-1696).
- `lat.md/livestock.md` line 55 says the projection carries siting/mite/winter
  evidence to `get_apiary_quality`; in code it carries bloom/water/forage/grade
  and only reaches `manage_bees inspect` (R-M2).

## Verdict

**Exposed with a misleading edge.** The agent can see calendar days and field
bloom, but the named orientation tool omits the bloom/blackout state and the
observation that has it attributes it to the wrong field.
