# 02 — Alert source (`buildZoneAlerts`)

**Stage:** trace `buildZoneAlerts` to see the cause chains and severity it
attaches to each zone alert.

## Source trace

[`src/farmbench/engine/zone-observability.ts#buildZoneAlerts`](/workspace/farmer-bench/src/farmbench/engine/zone-observability.ts:660)
is a pure reader over zone, work-order, lot and herd truth. It emits five alert
types in documented order (`ZONE_ALERT_TYPES`, line 566):

| Type | Trigger | Severity | Cause chain | Enabling tool |
|---|---|---|---|---|
| `ZONE_COMPLETE` | open work order with `zoneProgress[zone] >= 100` | `info` | order + zone progress + coverage/note (3 lines) | `get_zone_detail` |
| `ZONE_STRESS_ALERT` | `max(pestLevel, diseaseLevel, sprayDamage) >= 0.4` | `warn`, or `critical` at `>= 0.7` | stress max + last scout / no-scout + sensor note (3 lines) | `scout_field` |
| `FLOWER_CUT_STATUS` | flower lot attributable to the zone | `info` | lot count + grade + vase life (3 lines) | `get_zone_detail` |
| `PEN_HEALTH_ALERT` | cohort health `< 70` | `warn`, or `critical` at `< 40` | cohort + herd health + treatment count (3 lines) | `manage_livestock` |
| `WITHDRAWAL_ACTIVE` | blocked individuals, or legacy treatment record | `critical` | head ids / legacy treatment note (3 lines) | `manage_livestock` |

The thresholds come from
[`src/farmbench/engine/spatial-nutrients-spray-health.ts#ZONE_STRESS_WARN_LEVEL`](/workspace/farmer-bench/src/farmbench/engine/spatial-nutrients-spray-health.ts:101)
(0.4) and `#ZONE_STRESS_CRITICAL_LEVEL` (0.7). Terminal work orders
(`complete`, `cancelled`, `failed`) are skipped so completed-zone info does not
re-emit all year. Each `enablingTool` is passed through
`validateRegisteredToolReference` (line 631), so a renamed tool cannot become a
dead end.

Two small seams worth noting:

- `ZONE_COMPLETE` uses `order.zoneProgress` without checking that the order
  actually has zones; a crafted order carrying `zoneProgress` still emits the
  alert (the probe relies on this).
- The legacy fallback at line 830 emits `WITHDRAWAL_ACTIVE` from
  `herd.treatments` when `individuals` is empty; that is the fidelity leak
  recorded in [06-fidelity-split.md](06-fidelity-split.md).

## What the probe shows

`probes/probe-02-alert-source-briefing.seed1.ts` (output in
`probes/probe-02-alert-source-briefing.seed1.out`):

- A zone at `pestLevel: 0.45` → `severity: 'warn'`; a zone at
  `diseaseLevel: 0.75` with `lastScoutedDay: 12` → `severity: 'critical'`.
- `ZONE_STRESS_ALERT:F-001:Z-01` carries a 3-line cause chain:
  `zone Z-01 stress max=45%` → `no zone scout on record; field scouting age applies`
  → `sensor noise preserved; only sensor-covered zones tighten reads`.
- Same alert after scouting (probe 05) rewrites line 2 to `last scouted y0d1`
  and re-computes the stress percent — the cause chain is state-derived, not
  static copy.
- A work order with `zoneProgress: { Z-01: 100 }` produces
  `ZONE_COMPLETE:WO-PROBE-1:Z-01` with a 3-line cause chain.
- The live `get_zone_alerts` tool on the patched state returns 2 alerts with
  `causeChain` on every row.

## Verdict

**PASS.** Cause chains are structured, three-deep, state-derived and preserved
on the wire; severity follows the documented 0.4/0.7 thresholds and maps
correctly into `warn`/`critical`/`info`.

