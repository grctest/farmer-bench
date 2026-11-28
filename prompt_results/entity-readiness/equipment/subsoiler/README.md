# Subsoiler — entity-readiness audit (re-run against current source)

**Overall verdict: Partially functional.** Technical support and economic viability are reported separately below; this is a source-only audit and no runtime success is claimed.

## Persona and evidence policy

Recorded frame for any evidence used: fixed seed **not re-probed**, ruleset **standard (recorded, not executed)**, opening scenario **default start**, horizon **365 days / 4 phases per day**. No dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**. Catalog figures are read from current `src/farmbench/catalog/data/equipment.json` and marked **committed-artifact + source-verified**; engine claims are **source-verified**; the published reference year is **committed-artifact**. Earlier audit claims were treated as **historical** until re-derived from current source.

## Technical support

Supported: catalog, 150 hp bind, validated deep-till depth/spacing with real deepCompaction/rootingDepthCm and diesel uplift, wear/service/repair/lay-up, resale/auction.

## Economic result

Not proven for one seed; ref year unprofitable (committed-artifact). High draft now costs extra fuel through the validated deep_till seam.

## Findings: Critical 0 / High 0 / Medium 2 / Low 1 (3 open)

| ID | Severity | Finding |
|---|---|---|
| `SUBSOILER-S1` | Medium | Advertised working width and field capacity are not published to the agent |
| `SUBSOILER-S2` | Medium | Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount |
| `SUBSOILER-S3` | Low | `get_machinery_status` description contradicts its cold-exposure readout |

## Recently fixed (not counted as open)

- SUBSOILER-SUB-01 (depth does not change fuel burn) — FIXED: `deepTillFuelUpliftPct` derives an up-to-15% draft burn from validated `workingDepthCm`/`shankSpacingCm` and is folded into `regimeFuelUplift` (`src/farmbench/engine/machinery-system.ts:772-799,801-837`).
- SUBSOILER-T-01 (depth gauge seedbed) — FIXED: `src/farmbench/engine/crop-operations.ts:110,1375-1389` applies the 0.8 gauge factor at settlement.
- DEEP-TILL-SETTINGS — FIXED/live: `INVALID_TILL_SETTINGS` bounds depth and spacing at order creation (`src/farmbench/tools/registry-work-orders.ts:562-625`) and `deep_till` reduces `deepCompaction`, raises `rootingDepthCm` (`src/farmbench/engine/crop-operations.ts:1425-1462`).

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity, catalog and acquisition | `stage-01-identity-catalog-acquisition.md` | Partially functional (source-only) |
| 2. Work enabled and compatibility | `stage-02-work-enabled-compatibility.md` | Partially functional (source-only) |
| 3. Best and worst field conditions | `stage-03-field-conditions.md` | Partially functional (source-only) |
| 4. Settings, depth and calibration | `stage-04-settings-depth-calibration.md` | Partially functional (source-only) |
| 5. Operation, capacity, buffers and refuel | `stage-05-operation-capacity-fuel.md` | Partially functional (source-only) |
| 6. Wear, service and breakdown | `stage-06-wear-service-breakdown.md` | Partially functional (source-only) |
| 7. Repair and parts | `stage-07-repair-parts.md` | Partially functional (source-only) |
| 8. Winter lay-up and cold start | `stage-08-lay-up-cold-start.md` | Partially functional (source-only) |
| 9. Interaction with the crop enterprise it serves | `stage-09-crop-interaction.md` | Partially functional (source-only) |
| 10. Resale, auction and NAV | `stage-10-resale-auction-nav.md` | Partially functional (source-only) |
| 11. Failure modes and recovery | `stage-11-failures-recovery.md` | Partially functional (source-only) |
| 12. Profit, invariants and repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional (source-only) |

- `findings-and-fixes.md` — ranked open findings with exact fixes and positive/negative regressions, plus resolved items.
- `verification.md` — evidence classes, symbol checks and explicit non-claims.
