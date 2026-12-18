# Stage 7 - Action

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## Contract

The prompt asks whether the agent can act on a zone alert through a real tool
and settle it. `lat.md/crop-operations.md#Operation handlers` states that
zone scope is a first-class argument on the five whole-field verbs
(`plant_field`, `spray_field`, `harvest_field`, `fertilise_field`,
`irrigate_field`), with unknown ids refused; `lat.md/engine-support.md#Zones and
spatial readers` says a partial pass is never silent.

## What works

- Every `ZoneAlert` names a registry-validated enabling tool through
  `#zoneAlertGuidance` (`zone-observability.ts:508-548`): `get_zone_detail`,
  `scout_field`, `manage_livestock` or `get_herd_status`.
- The underlying zone action path is real: `parseZoneScope`
  (`src/farmbench/engine/zone-fanout.ts:82-137`) validates zone ids against the
  field, and zone-scoped work orders settle per zone through
  `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion`
  (proportional effects) and
  `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (plant,
  harvest, spray, fertilize, irrigate agronomic branches; both called from
  `src/farmbench/engine/scheduler/index.ts:1147,1167`), with grid deltas queued
  (`#queueZoneRasterDeltas`, 1565-1605).
- `PEN_HEALTH_ALERT` is actionable: `manage_livestock action=treat` accepts a
  cohort scope and records a treatment (`registry-livestock-husbandry.ts#treatLivestock`,
  986-1175; cohort id stamped at 1175).

## Per-alert actionability

| Alert | Named tool | Can the agent settle it? |
|---|---|---|
| `ZONE_COMPLETE` | `get_zone_detail` (read) | Nothing to settle; informational. |
| `ZONE_STRESS_ALERT` | `scout_field` then treat | **No.** Scouting writes `field.scoutingHistory` but never clears `zone.pestLevel`/`diseaseLevel`/`sprayDamage`. A zone spray can only keep or raise `sprayDamage` (`zone-observability.ts:671-695`, `applySprayToZones` 869-884). With pest/disease unproduced (ZO-H2) the alert can never be cleared by any tool. |
| `PEN_HEALTH_ALERT` | `manage_livestock` action `treat` | Yes, in principle: treatment plus recovery can lift cohort health above 70. |
| `WITHDRAWAL_ACTIVE` | `get_herd_status` (read) | Partly. The agent can wait out the ticks or sell an explicit clean `animalIds` subset, but the named tool is a read, not the sale or treatment action. |
| `FLOWER_CUT_STATUS` | `get_zone_detail` (read) | Informational. |

## What is broken or missing

- **ZO-M3/ZO-H2 (High/Medium):** a `ZONE_STRESS_ALERT` is a dead end: there is
  no clearing action, and the state it reads can only ratchet or never exist.
- **ZO-L7 (Low):** `WITHDRAWAL_ACTIVE` points at a read tool
  (`zone-observability.ts:527-530`) even though the real choices are the sale
  subset (`sell_product` / `manage_livestock action=sell`) and treatment.
- **ZO-M8 (Medium):** without structured ids in the alert `data`, the agent
  must parse the message to recover the zone/field/cohort for the enabling
  tool.
- The stress alert does not name which guild (pest vs disease) to scout or
  treat; `scout_field` accepts a `zoneId` but the alert does not say whether
  weeds, insects or disease are implicated (`zone-observability.ts:600-619`).

## Fix

- Give zone stress a real lifecycle: seed pest/disease, let scouting and
  treatment reduce it, and decay `sprayDamage` (or add a remediation action).
- Point `WITHDRAWAL_ACTIVE` at the sale/treatment tool and keep
  `get_herd_status` as secondary.
- Put `{zoneId, fieldId}` / `{herdId, cohortId}` in `data` and name the pest
  guild in the stress message.
