# Stage 7 - Action

Can the agent act on a zone alert through a real tool and settle it?

## Contract

Every `ZoneAlert` carries `requires` and an `enablingTool`
(`src/farmbench/engine/zone-observability.ts:473-533`). The enabling tool must
be registered, and the action must actually change the state that produced the
alert.

## Per alert type (source-verified)

| alert | enabling tool | registered? | can it settle the alert? |
|---|---|---|---|
| `ZONE_COMPLETE` | `get_zone_detail` | yes (`observability.ts:1223`) | read-only; the order is already complete, nothing to settle |
| `ZONE_STRESS_ALERT` | `scout_field` | yes (`field-work.ts:698`) | **no** - scouting is read-only and records field-level history (`field-work.ts:915-955`); no path lowers `zone.pestLevel`/`diseaseLevel` (ZO-20) |
| `FLOWER_CUT_STATUS` | `get_zone_detail` | yes | read-only status; requires says "none" |
| `PEN_HEALTH_ALERT` | `manage_livestock` (treat) | yes (`registry-livestock-husbandry.ts:1146` writes treatments) | yes for a treated cohort, but the alert reads cohorts only (ZO-09) |
| `WITHDRAWAL_ACTIVE` | `get_herd_status` | yes (`foundation.ts:1041`) | **no** - the alert never clears because expiry is ignored (ZO-02) |

Zone-scoped work verbs accept `zoneId`/`zones[]` (`field-work.ts:222-281`), so
the *action* surface for zone work exists. The gap is that the alert signals are
not wired to it: stress pressure has no producer or reducer, and withdrawal
state has no clock.

## Defects

- **ZO-20 (High)** - stress alert unreachable/unsettleable.
- **ZO-02 (High)** - withdrawal alert never clears.
- **ZO-09 (Medium)** - pen alert blind to per-head health.

## Verdict

**Enabling tools are real and registered, but two of the five alert types
cannot be settled by any action.**
