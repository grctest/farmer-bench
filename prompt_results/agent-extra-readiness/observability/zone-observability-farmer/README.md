# The zone-observability farmer - audit report

Prompt: `prompts/extra-prompts/observability/08-zone-observability-farmer.md`
Lens: zone alert cause chains and paged reads are live, observable and correct.
Project: `/workspace/farmer-bench`.
Evidence: **source-only**. No dispatcher probe, no live model, no app run. Runtime
behavior is marked *not re-probed* (see [verification.md](verification.md)).

## Overall verdict

**PARTIAL - live, but not fully correct.**

The paged zone/grid/herd readers are registered and routed, `OBS_PAGE_MAX = 25`
is enforced at the paged tool handlers, and `paginate` is a correct slice-based
cursor over a static list (no dropped or duplicated row). Alert cause chains are
built from real state and are mapped into the briefing with a valid severity
mapping.

Three High defects remain. `get_zone_detail` fabricates cell-to-zone
membership: it returns every cell of the field labelled with whichever zone was
queried, so a walk over zones duplicates cells instead of partitioning them.
`ZONE_STRESS_ALERT` cannot fire in live gameplay: `zone.pestLevel` /
`diseaseLevel` have only a spillover writer that never seeds or reduces
pressure, and `zoneSpray` is never written, so a stress alert (or a treatment
that clears it) is unreachable from a fresh opening. And `WITHDRAWAL_ACTIVE`
alerts ignore the clock: an animal whose withdrawal window has elapsed (or a
herd with only historical treatment records) keeps a permanent *critical* alert
that also forces early wake from multi-day sleeps.
Several Medium defects make read fields cosmetic (`zone.progress` and
`zone.lastScouted*` have no production writer), expose an expired sensor as
tightened fidelity, share one cursor across three NAV lists, and reject the
published default limit for herd detail.

Economic result: not assessed as a profitability question - the lens is
observability correctness, not whether the farm is profitable.

## Findings summary

| id | severity | title |
|----|----------|-------|
| ZO-01 | High | `get_zone_detail` labels every field cell as the queried zone |
| ZO-02 | High | `WITHDRAWAL_ACTIVE` ignores withdrawal expiry and never clears |
| ZO-20 | High | `ZONE_STRESS_ALERT` is unreachable - zone pest pressure is never seeded or cleared |
| ZO-03 | Medium | `ZONE_COMPLETE` alerts never clear on terminal orders |
| ZO-04 | Medium | `zone.progress` is surfaced but has no production writer |
| ZO-05 | Medium | `zone.lastScouted*` is surfaced but has no production writer |
| ZO-06 | Medium | `get_herd_status` default limit (50) violates its own 25 cap |
| ZO-07 | Medium | Expired sensors are still described as tightening reads |
| ZO-08 | Medium | One cursor drives zones, lots and heads in `get_nav_breakdown` |
| ZO-09 | Medium | Pen-health alerts read only the cohort table |
| ZO-10 | Low | Briefing mapping drops structured cause-chain/zone fields |
| ZO-11 | Low | `paginate` sanitizes instead of validating; movement page bypasses the cap |
| ZO-12 | Low | `get_zone_alerts` accepts an arbitrary `type` string |
| ZO-13 | Low | `lotZoneIdFromId` cannot parse the canonical zoned lot id |
| ZO-14 | Low | `get_zone_detail` reports field stand, not zone stand/soil |
| ZO-15 | Low | `get_field_status` zone rows omit the advertised soil/stand summary |
| ZO-16 | Low | `get_grid_status` reads process-global tick stats, not the session world |
| ZO-17 | Low | The 25-row page cap bounds rows, not payload bytes |
| ZO-18 | Low | `zoneGrowingLines` misattributes mixed direct/apportioned zones |
| ZO-19 | Info | The "legacy standard shape" test contradicts the unconditional opening zones |

Counts: 3 High, 7 Medium, 9 Low, 1 Info. Details and exact fixes in
[findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| stage (prompt section 3) | document |
|---|---|
| 1 Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) |
| 2 Alert source | [02-alert-source.md](02-alert-source.md) |
| 3 Briefing mapping | [03-briefing-mapping.md](03-briefing-mapping.md) |
| 4 Page bounds | [04-page-bounds.md](04-page-bounds.md) |
| 5 Cursor walk | [05-cursor-walk.md](05-cursor-walk.md) |
| 6 Fidelity split | [06-fidelity-split.md](06-fidelity-split.md) |
| 7 Action | [07-action.md](07-action.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |

## Key design documents

- `lat.md/engine-support.md#Zones and spatial readers`
- `lat.md/spatial-realism.md#Field zones`
- `lat.md/spatial-realism.md#Grid truth`
- `lat.md/tools.md#Observations` (tool surface)
- `README.md` (project root)
