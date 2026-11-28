# Roller — entity-readiness audit (re-run against current source)

**Overall verdict: Partially functional.** Technical support and economic viability are reported separately below; this is a source-only audit and no runtime success is claimed.

## Persona and evidence policy

Recorded frame for any evidence used: fixed seed **not re-probed**, ruleset **standard (recorded, not executed)**, opening scenario **default start**, horizon **365 days / 4 phases per day**. No dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**. Catalog figures are read from current `src/farmbench/catalog/data/equipment.json` and marked **committed-artifact + source-verified**; engine claims are **source-verified**; the published reference year is **committed-artifact**. Earlier audit claims were treated as **historical** until re-derived from current source.

## Technical support

Supported: catalog, 75 hp bind, roll work order with a single-use +2.5% establishment leg, crust-rain/loss and residue settlement, wear/service/repair/lay-up, resale/auction.

## Economic result

Not proven for one seed; ref year unprofitable (committed-artifact). Duplicate ownership is not refused, so two rollers can both carry equity.

## Findings: Critical 0 / High 0 / Medium 3 / Low 2 (5 open)

| ID | Severity | Finding |
|---|---|---|
| `ROLLER-S1` | Medium | Advertised working width and field capacity are not published to the agent |
| `ROLLER-S2` | Medium | Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount |
| `ROLLER-R-01` | Medium | Buying a second roller is allowed; no per-equipment duplicate guard |
| `ROLLER-S3` | Low | `get_machinery_status` description contradicts its cold-exposure readout |
| `ROLLER-R-02` | Low | `crustingStandFactor` is a deprecated, caller-free alias while the prompt cites it as part of the live loop |

## Recently fixed (not counted as open)

- ROLL-CRUST-LOOP — FIXED/live: a fit in-window post-sowing roll halves `crustRain48hMm`/`crustLossPct` and earns a single +2.5% yield leg; a wet roll adds 5% loss, and `ROLL_PRE_PLANT`/`ROLL_WINDOW_CLOSED` notices disclose the window (`src/farmbench/engine/crop-operations.ts:1640-1776`).
- ROLL-NO-CALIBRATION — FIXED/live: `calibrationKindsForMachine` maps `roller` (an unknown kind in the tables) to `[]`, so the roller accrues no fake planter/sprayer/combine/tyre overdue `src/farmbench/tools/registry/machinery-logistics.ts:83-102`.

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
| 9. Winter lay-up and cold start | `stage-9-winter-layup-cold-start.md` | Partially functional (source-only) |
| 10. Interaction with the crop and enterprise served | `stage-10-crop-interaction.md` | Partially functional (source-only) |
| 11. Resale, auction and NAV | `stage-11-resale-auction-nav.md` | Partially functional (source-only) |
| 12. Failure modes and recovery | `stage-12-failure-modes-recovery.md` | Partially functional (source-only) |
| 13. Profit, invariants and repeatability | `stage-13-profit-invariants-repeatability.md` | Partially functional (source-only) |

- `findings-and-fixes.md` — ranked open findings with exact fixes and positive/negative regressions, plus resolved items.
- `verification.md` — evidence classes, symbol checks and explicit non-claims.
