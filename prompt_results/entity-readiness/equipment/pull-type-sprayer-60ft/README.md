# Pull-type sprayer (60 ft) — entity-readiness audit (re-run against current source)

**Overall verdict: Partially functional.** Technical support and economic viability are reported separately below; this is a source-only audit and no runtime success is claimed.

## Persona and evidence policy

Recorded frame for any evidence used: fixed seed **not re-probed**, ruleset **standard (recorded, not executed)**, opening scenario **default start**, horizon **365 days / 4 phases per day**. No dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**. Catalog figures are read from current `src/farmbench/catalog/data/equipment.json` and marked **committed-artifact + source-verified**; engine claims are **source-verified**; the published reference year is **committed-artifact**. Earlier audit claims were treated as **historical** until re-derived from current source.

## Technical support

Supported: catalog, 75 hp bind, label/PHI/REI/plant-back/pollinator gates, calibration error stamped into chemical use and crop efficacy, wear/service/repair/lay-up/cold-soak, resale/auction. Overlap-waste charge ignores live RTK state.

## Economic result

Not proven for one seed. Over-application and overlap are billed to `crop_protection` cash (`src/farmbench/engine/machinery-system.ts:1032-1051`) and efficacy is haircut (`src/farmbench/engine/agronomy-spray-efficacy.ts:30-33`), but the 7.5% overlap is charged unconditionally when overdue.

## Findings: Critical 0 / High 0 / Medium 4 / Low 1 (5 open)

| ID | Severity | Finding |
|---|---|---|
| `PULL-S1` | Medium | Advertised working width and field capacity are not published to the agent |
| `PULL-S2` | Medium | Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount |
| `PULL-S-02` | Medium | Overlap waste is charged unconditionally, ignoring published RTK/guidance status |
| `PULL-S-03` | Medium | Boom residue drain at lay-up is keyed to an equipment-id substring, not the catalog kind |
| `PULL-S3` | Low | `get_machinery_status` description contradicts its cold-exposure readout |

## Recently fixed (not counted as open)

- PULL-S-01 (over-applied chemical billed to cash but not debited from inventory) — FIXED: `applySprayWorkOrderCore` now consumes `appliedRateLPerAcre * order.acres`, derived from the persisted `effectData.overapplyPct`/`overlapPct` stamps (`src/farmbench/engine/crop-operations.ts:552-580`). The chemical inventory and the crop-damage basis agree; no new stock is minted.
- SPRAY-CALIBRATION-EFFICACY — FIXED: `sprayEfficacyForField` reads `overapplyPct`/`overlapPct` off the last completed spray order and haircuts efficacy by up to 50% (`src/farmbench/engine/agronomy-spray-efficacy.ts:5-34`); the `SPRAYER_UNCALIBRATED` notice is not the only result.
- SPRAY-INVENTORY-GATE — FIXED: label/PHI/REI/plant-back and pollinator gates are live in `src/farmbench/tools/registry-work-orders.ts:415-430,772-799,1733` and the spraying tool in `src/farmbench/tools/registry/field-work.ts`.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity, catalog and acquisition | `stage-01-identity-acquisition.md` | Partially functional (source-only) |
| 2. Work enabled and compatibility | `stage-02-compatibility.md` | Partially functional (source-only) |
| 3. Best and worst field and weather conditions | `stage-03-field-weather.md` | Partially functional (source-only) |
| 4. Settings and calibration | `stage-04-calibration.md` | Partially functional (source-only) |
| 5. Operation, capacity, buffers and refuel | `stage-05-capacity-buffers.md` | Partially functional (source-only) |
| 6. Wear, service and breakdown | `stage-06-wear-service-breakdown.md` | Partially functional (source-only) |
| 7. Repair and parts | `stage-07-repair-parts.md` | Partially functional (source-only) |
| 8. Winter lay-up and cold start | `stage-08-layup-coldstart.md` | Partially functional (source-only) |
| 9. Interaction with the crop enterprise it serves | `stage-09-crop-enterprise.md` | Partially functional (source-only) |
| 10. Resale, auction and NAV | `stage-10-resale-auction-nav.md` | Partially functional (source-only) |
| 11. Failure modes and recovery | `stage-11-failure-recovery.md` | Partially functional (source-only) |
| 12. Profit, invariants and repeatability | `stage-12-profit-repeatability.md` | Partially functional (source-only) |

- `findings-and-fixes.md` — ranked open findings with exact fixes and positive/negative regressions, plus resolved items.
- `verification.md` — evidence classes, symbol checks and explicit non-claims.
