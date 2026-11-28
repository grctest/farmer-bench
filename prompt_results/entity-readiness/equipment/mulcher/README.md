# Mulcher — entity-readiness audit (re-run against current source)

**Overall verdict: Partially functional.** Technical support and economic viability are reported separately below; this is a source-only audit and no runtime success is claimed.

## Persona and evidence policy

Recorded frame for any evidence used: fixed seed **not re-probed**, ruleset **standard (recorded, not executed)**, opening scenario **default start**, horizon **365 days / 4 phases per day**. No dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**. Catalog figures are read from current `src/farmbench/catalog/data/equipment.json` and marked **committed-artifact + source-verified**; engine claims are **source-verified**; the published reference year is **committed-artifact**. Earlier audit claims were treated as **historical** until re-derived from current source.

## Technical support

Supported: two distinct operations, 75 hp bind, validated 8 ac/h capacity, mulch residue/compaction settlement, `terminateIntercrop` biomass N and residue return, wear/service/repair/lay-up, resale/auction.

## Economic result

Not proven for one seed; ref year unprofitable (committed-artifact). The residue-incorporation calibration debit is advertised but does not reach settlement.

## Findings: Critical 0 / High 0 / Medium 3 / Low 1 (4 open)

| ID | Severity | Finding |
|---|---|---|
| `MULCHER-S1` | Medium | Advertised working width and field capacity are not published to the agent |
| `MULCHER-S2` | Medium | Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount |
| `MULCHER-M-01` | Medium | Mulcher calibration advertises a residue-incorporation debit with no settlement consumer |
| `MULCHER-S3` | Low | `get_machinery_status` description contradicts its cold-exposure readout |

## Recently fixed (not counted as open)

- MULCHER-CALIBRATION-KIND — FIXED: the resource-scope note in the prompt ('no mulcher kind') is stale. `CALIBRATION_KINDS` includes `'mulcher'` and `calibrationKindsForMachine` maps the kind to `['mulcher']` (`src/farmbench/engine/calibration.ts:57`, `src/farmbench/tools/registry/machinery-logistics.ts:100`). The consequence helper is still unwired — see MULCHER-M-01.
- TERMINATE-COVER-LOOP — FIXED/live: `applyFieldOperationCompletion` calls `terminateIntercrop` for `terminate_cover` orders (`src/farmbench/engine/crop-operations.ts:1232-1250`), and `intercropping.ts#terminateIntercrop` moves cover/biomass N state.
- MULCH-BONUS — FIXED/live: mulch before the latest tillage earns +2.5% establishment on stubble crops (`src/farmbench/engine/crop-completion.ts:880-894`).

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity, catalog and discovery | `stage-1-identity-catalog-discovery.md` | Partially functional (source-only) |
| 2. Acquisition: cash, lease and used condition | `stage-2-acquisition.md` | Partially functional (source-only) |
| 3. Work enabled and compatibility | `stage-3-work-enabled-compatibility.md` | Partially functional (source-only) |
| 4. Best and worst field conditions | `stage-4-field-conditions.md` | Partially functional (source-only) |
| 5. Settings and calibration | `stage-5-settings-calibration.md` | Partially functional (source-only) |
| 6. Operation, capacity, buffers and refuel | `stage-6-operation-capacity-refuel.md` | Partially functional (source-only) |
| 7. Wear, service and breakdown | `stage-7-wear-service-breakdown.md` | Partially functional (source-only) |
| 8. Repair and parts | `stage-8-repair-parts.md` | Partially functional (source-only) |
| 9. Winter lay-up and cold start | `stage-9-layup-cold-start.md` | Partially functional (source-only) |
| 10. Interaction with the crop and enterprise served | `stage-10-crop-interaction.md` | Partially functional (source-only) |
| 11. Resale, auction and NAV | `stage-11-resale-auction-nav.md` | Partially functional (source-only) |
| 12. Failure modes and recovery | `stage-12-failure-modes.md` | Partially functional (source-only) |
| 13. Profit, invariants and repeatability | `stage-13-profit-invariants-repeatability.md` | Partially functional (source-only) |

- `findings-and-fixes.md` — ranked open findings with exact fixes and positive/negative regressions, plus resolved items.
- `verification.md` — evidence classes, symbol checks and explicit non-claims.
