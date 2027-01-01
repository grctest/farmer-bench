# 07 — Action (can the agent act on a zone alert and settle it?)

**Stage:** can the agent act on a zone alert through a real tool and settle it?

## Source trace

The enabling tools the alerts name are:

| Alert | `requires` | `enablingTool` |
|---|---|---|
| `ZONE_STRESS_ALERT` | scout the stressed zone, then treat pest/disease pressure | `scout_field` |
| `PEN_HEALTH_ALERT` | `manage_livestock action:treat` for the low-health cohort | `manage_livestock` |
| `WITHDRAWAL_ACTIVE` | wait out withdrawal or sell clean head | `manage_livestock` |
| `ZONE_COMPLETE` / `FLOWER_CUT_STATUS` | read-only follow-up | `get_zone_detail` |

[`src/farmbench/tools/registry/field-work.ts#scout_field`](/workspace/farmer-bench/src/farmbench/tools/registry/field-work.ts:708)
is the live producer for the fields `buildZoneAlerts` reads: with a `zoneId`
it stamps `lastScoutedYearIndex`, `lastScoutedDay`, `pestLevel` and
`diseaseLevel` into that zone (`field-work.ts:981-988`). The actual treatment
step is a zone-scoped spray work order:
[`spray_field`](/workspace/farmer-bench/src/farmbench/tools/registry/field-work.ts:348)
accepts `ZONE_SCOPE_PROPERTIES` (`zoneId`/`zones`), and the zone commit path is
`applyZoneDECommit` (`crop-zone-commit.ts:1089`).

**Critical gate:** `scout_field` resolves its crop from `field.cropStand` and
returns `NO_CROP` when that is absent (`field-work.ts:739-744`). The zoned
planting path (`applyZoneDECommit`, `crop-zone-commit.ts:1089`) writes
`zone.cropStand` but never writes `field.cropStand`. A field planted through
the documented zone lifecycle therefore has no `field.cropStand` even though
`zoneGrowingLines` values the zone stands directly.

## What the probe shows

`probes/probe-05-action-zone-scout.seed1.ts` (output in
`probes/probe-05-action-zone-scout.seed1.out`):

**Zone-only crop truth (`field.cropStand` absent, `zone.cropStand = corn`):**

```
scoutCode: NO_CROP
scoutData: { fieldId: "F-001", reason: "nothing to scout on bare ground" }
```

The `ZONE_STRESS_ALERT` enabling tool is a dead end in the exact shape zone
planting produces (finding F1).

**Field with a stand (`field.cropStand` and `zone.cropStand` both set):**

```
alertBefore: ZONE_STRESS_ALERT:F-001:Z-01, severity critical, enablingTool "scout_field"
scoutOk: true, scoutCode: OK
zoneAfter: { pestLevel: 0.78, diseaseLevel: 0.06, lastScoutedDay: 1, lastScoutedYearIndex: 0 }
alertAfter: causeChain line 2 becomes "last scouted y0d1"
stateChanged: true
```

So, when the field does carry a stand, the alert's enabling tool is live,
mutates zone state, and the cause chain immediately reflects the new scout
stamp. The remaining treatment loop (scout → `spray_field` zone scope →
`applyZoneDECommit` → grid/zone tick) is wired in source but was not settled
end to end in this audit because it needs an operator, sprayer, product
inventory and phase advancement; the spray tool's zone-scoped acceptance is
source-verified.

## Verdict

**PARTIAL.** The alert → enabling tool → zone state mutation chain is live for a
field with a stand. It dead-ends with `NO_CROP` for zone-only crop truth, which
is the state the zone planting system itself produces. Fix in
[findings-and-fixes.md](findings-and-fixes.md) (F1).


**Post-fix note (2026-12-31):** resolved — `scout_field` now resolves the
scoped zone's own stand, then the field's representative stand, before
returning `NO_CROP`. Re-run probe-05 shows `zoneOnlyCropTruth.scoutCode: "OK"`.
See [findings-and-fixes.md](findings-and-fixes.md#implementation-status).
