# Stage 3 - Briefing mapping

Do the cause chain and severity survive from `ZoneAlert` into the observation?

## Contract

`lat.md/engine-support.md#Zones and spatial readers`: `zoneBriefingAlerts`
flattens cause chains into briefing lines. `AlertObservation` is the observation
row type (`src/farmbench/engine/observe.ts:1692-1707`).

## What the source shows (verified)

`zoneBriefingAlerts` (`src/farmbench/engine/realism/zone-observation.ts:40-56`)
maps each `ZoneAlert` (`zone-observability.ts:473-491`) to an
`AlertObservation`:

| ZoneAlert member | survives? | where |
|---|---|---|
| `id` | yes | alert id |
| `message` | yes | prefixed `[TYPE]` |
| `causeChain` | **only as text** | joined with `<-` into `message`; no structured field |
| `severity` | yes, remapped | `critical->high`, `warn->medium`, `info->low` |
| `requires` | yes | copied |
| `enablingTool` | yes when present | copied |
| `zoneId`, `fieldId`, `cutCount`, `flowerGrade`, `vaseLifeDaysRemaining` | **no** | dropped |

`AlertObservation` already has a `data?: Record<string, unknown>` slot
(`observe.ts:1707`), and `get_zone_alerts` returns the raw `ZoneAlert` objects
with all fields intact (`observability.ts:1557-1564`). So the information exists
at the source and the destination has a place to carry it - the mapping simply
discards it.

Severity mapping is type-valid: all three outputs are members of
`EventState['severity']` (`src/farmbench/engine/state/record-state.ts:127-137`).

## Defect

- **ZO-10 (Low)** - structured cause chain and zone ids are lost in the
  briefing. An agent must parse `"[ZONE_STRESS_ALERT] Zone Z-01 ... Cause: ... <- ..."`
  text, and the enabling tool receives no `data` context (e.g. which `zoneId`
  to pass to `scout_field`). Fix in
  [findings-and-fixes.md](findings-and-fixes.md#zo-10).

## Verdict

**Mapped, with data loss.** Severity and a flattened cause chain reach the
observation; structured ids and the `data` slot do not.
