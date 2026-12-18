# Agent-readiness audit — The flower-zone specialist farmer

**Prompt executed:** `prompts/scenario-prompts/96-flower-zone-specialist-farmer.md`
**Audit mode:** source-verified, current `src/farmbench` only. Prior reports in any `agent-readiness*/` folder were treated as historical leads; no prior report was found in this target folder at re-run time, and the prompt's own "current implementation notes" were treated as leads and checked against source.

## Verdict

| Dimension | Result |
| --- | --- |
| **Overall** | **Partially functional** |
| **Technical support** | **Partially functional** — zone creation, per-zone planting, per-zone cut lots with distinct `-cutN` ids, `bunch` units, per-zone grade snapshots, cut labour and scheduler/Night wiring all have live callers. Three gaps remain: a dropped cooler prerequisite on the zoned path, no live caller for the planter-parity helper, and incomplete per-zone flower observation/invariants. |
| **Economic viability** | **Not verifiable** — no fixed-seed public-dispatcher probe was authorized, so no runtime profit claim is made. Source shows the priced seams exist; it does not prove this persona is profitable on seed 1 (or any seed). Committed artifacts record seed 1 as unprofitable overall and establish only relative lens deltas. |

A source-only audit may establish a defect or an impossibility; it may **not** claim runtime success. No tests, harnesses, CI checks or live model/provider calls were run, and no subagents were spawned.

## Audit header (recorded for every evidence matrix)

| Field | Recorded value |
| --- | --- |
| Seed | `1` (prompt's recorded example). Fixed-seed dispatcher probe **skipped** per operator constraint; runtime behaviour **not re-probed**. |
| Ruleset id | `realism_v1` — `src/farmbench/engine/run-config.ts:233`; spatial defaults `cellM: 1`, zones and grid enabled (`lat.md/spatial-realism.md`, `SPATIAL_DEFAULTS`). |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`), which materializes two opening zones per field via `scenario.ts#buildOpeningStripZonesForField`. |
| Active domains | `management_zones`, `observe`, `field_work`, `scheduler`, `markets`, `storage`, `finance`, `labor`, `operations`. |
| Horizon | 365 days, 4 phases/day, 1,460 ticks; single crop year. |
| Evidence labels | **source-verified**, **committed-artifact**, **runtime-probed** (none here), **historical**. |

## Stage index

1. [Orientation — zones, alerts, field status](./01-orientation.md)
2. [Zone setup — bounds and atomic writer](./02-zone-setup.md)
3. [Per-zone planting](./03-per-zone-planting.md)
4. [Per-zone cut counts and lot ids](./04-per-zone-cut-counts.md)
5. [Units and quality per zone](./05-units-and-quality.md)
6. [Lot IDs and no bushel fallback](./06-lot-ids-and-no-bushel-fallback.md)
7. [Repeat-cut parity](./07-repeat-cut-parity.md)
8. [Observation, durability and profit](./08-observation-durability-profit.md)

Supporting documents: [findings-and-fixes.md](./findings-and-fixes.md), [verification.md](./verification.md).

## Findings summary

| ID | Severity | One-line finding |
| --- | --- | --- |
| FZ-01 | **High** | Zoned flower harvest bypasses the `flowerCoolingGate` prerequisite and stamps no cooler holding record; the lot then decays on no-cooler constants even when a cooler exists. |
| FZ-02 | **Medium** | `crop-zones.ts#zoneStandPlanterParity` has no live caller (ZO-04 remains open at its current owner). |
| FZ-03 | **Medium** | No invariant validates per-zone `flowerCutting` ledgers or `cutNumber` provenance; only whole-field stands are checked. |
| FZ-04 | **Medium** | `get_zone_detail` reports the whole-field stand stage and omits per-zone flower stage/cut count/grade. |
| FZ-05 | **Low** | `flowerHarvestGrade`'s published heat term is unwired at the only harvest-grade caller (`harvestQualityOverlay` never passes `floweringHotDays`). |
| FZ-06 | **Low** | `get_zone_alerts` description omits the `FLOWER_CUT_STATUS` type that `buildZoneAlerts` emits. |

0 Critical, 1 High, 3 Medium, 2 Low.

## Resolved since prior audit (not re-reported as open)

Verified against current source, not taken from the prompt note:

- **ZO-05 resolved** — `zone-observability.ts#buildZoneAlerts` emits a `FLOWER_CUT_STATUS` line carrying `cutCount`, `flowerGrade` and `vaseLifeDaysRemaining` (`src/farmbench/engine/zone-observability.ts:637-657`). The remaining `get_zone_alerts` description drift is reported separately as **FZ-06**, not as ZO-05 reopened.
- **ZO-06 (`flower_cull`) and AUD-03 resolved** — the cull channel and persisted-flower-grade authority are present (`flower-quality.ts#persistedFlowerSaleGrade:235`, `market-channels.ts` cull branch and `disposeFlowerLot`); no open finding is raised for them.
- **ZO-04 "flower heat branch is missing" — branch is now present**: `FLOWERING_HEAT_RULES` includes both flower ids (`timing-curves.ts:657-674`), `crop-zones.ts#floweringHeatGroup:1776` routes them, `advanceZoneTick:725-755` feeds `evaluateCropKillGates`, and `flower-quality.ts#flowerHarvestGrade:56-80` reads the band. This sub-item is therefore **not** re-reported as "missing"; the distinct remaining wiring gap at the harvest-grade caller is **FZ-05**.
- **ZO-04 `zoneStandPlanterParity` dead helper and missing cooler holding record** — confirmed still open at the current owners; reported as **FZ-02** and **FZ-01** with exact file/symbol fixes.
