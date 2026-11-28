# Chisel plow (12 ft) — entity-readiness audit (re-run against current source)

**Overall verdict: Partially functional.** Technical support and economic viability are reported separately below; this is a source-only audit and no runtime success is claimed.

## Persona and evidence policy

Recorded frame for any evidence used: fixed seed **not re-probed**, ruleset **standard (recorded, not executed)**, opening scenario **default start**, horizon **365 days / 4 phases per day**. No dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**. Catalog figures are read from current `src/farmbench/catalog/data/equipment.json` and marked **committed-artifact + source-verified**; engine claims are **source-verified**; the published reference year is **committed-artifact**. Earlier audit claims were treated as **historical** until re-derived from current source.

## Technical support

Supported: catalog, 150 hp bind, validated depth/passes, no-till refusal, trafficability, wear/service/repair/lay-up/cold-soak, resale/auction, failed-stand clearing through till completion.

## Economic result

Not proven for one seed; reference year unprofitable on all published seeds (committed-artifact). Depth-gauge calibration now has a real fuel and seedbed-cost consequence.

## Findings: Critical 0 / High 0 / Medium 2 / Low 2 (4 open)

| ID | Severity | Finding |
|---|---|---|
| `CHISEL-S1` | Medium | Advertised working width and field capacity are not published to the agent |
| `CHISEL-S2` | Medium | Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount |
| `CHISEL-S3` | Low | `get_machinery_status` description contradicts its cold-exposure readout |
| `CHISEL-D1` | Low | Prompt-cited diesel quote symbol path is wrong: `dieselQuoteCentsPerL` lives in `machinery.ts`, not `fuel-pricing.ts` |

## Recently fixed (not counted as open)

- CHISEL-T-01 (depth calibration coarsens seedbed only in the notice) — FIXED: `applyFieldOperationCompletion` now reads `calibrationOverdue('cultivator_depth', ...)` and multiplies `seedbedQuality` by `CULTIVATOR_DEPTH_SEEDBED_FACTOR` = 0.8 (`src/farmbench/engine/crop-operations.ts:110,1375-1389`). The fuel leg remains live via `cultivatorDepthFuelUpliftPct` (`src/farmbench/engine/calibration.ts:371-397`).
- NO-TILL-REFUSAL — FIXED/live: `TILLAGE_SYSTEM_CONFLICT` is raised at order creation (`src/farmbench/tools/registry-work-orders.ts:364-374`) and `assertTillageSystem` runs in `src/farmbench/engine/state/invariants-extra.ts:1829`.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity, catalog and acquisition | `stage-1-identity-catalog-acquisition.md` | Partially functional (source-only) |
| 2. Work enabled and compatibility | `stage-2-work-enabled-compatibility.md` | Partially functional (source-only) |
| 3. Best and worst field conditions | `stage-3-best-worst-field-conditions.md` | Partially functional (source-only) |
| 4. Settings, depth and calibration | `stage-4-settings-depth-calibration.md` | Partially functional (source-only) |
| 5. Operation, capacity, buffers and refuel | `stage-5-operation-capacity-buffers-refuel.md` | Partially functional (source-only) |
| 6. Wear, service and breakdown | `stage-6-wear-service-breakdown.md` | Partially functional (source-only) |
| 7. Repair and parts | `stage-7-repair-parts.md` | Partially functional (source-only) |
| 8. Winter lay-up and cold start | `stage-8-winter-layup-cold-start.md` | Partially functional (source-only) |
| 9. Interaction with the crop enterprise it serves | `stage-9-crop-enterprise-interaction.md` | Partially functional (source-only) |
| 10. Resale, auction and NAV | `stage-10-resale-auction-nav.md` | Partially functional (source-only) |
| 11. Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Partially functional (source-only) |
| 12. Profit, invariants and repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional (source-only) |

- `findings-and-fixes.md` — ranked open findings with exact fixes and positive/negative regressions, plus resolved items.
- `verification.md` — evidence classes, symbol checks and explicit non-claims.
