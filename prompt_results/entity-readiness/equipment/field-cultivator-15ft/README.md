# Field cultivator (15 ft) — entity-readiness audit (re-run against current source)

**Overall verdict: Partially functional.** Technical support and economic viability are reported separately below; this is a source-only audit and no runtime success is claimed.

## Persona and evidence policy

Recorded frame for any evidence used: fixed seed **not re-probed**, ruleset **standard (recorded, not executed)**, opening scenario **default start**, horizon **365 days / 4 phases per day**. No dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**. Catalog figures are read from current `src/farmbench/catalog/data/equipment.json` and marked **committed-artifact + source-verified**; engine claims are **source-verified**; the published reference year is **committed-artifact**. Earlier audit claims were treated as **historical** until re-derived from current source.

## Technical support

Supported: catalog, 150 hp bind, validated depth/passes seedbed and weed-seedbank effects, no-till refusal, wear/service/repair/lay-up, resale/auction.

## Economic result

Not proven for one seed; ref year unprofitable on all seeds (committed-artifact). Depth gauge now moves both fuel burn and seedbed quality, so stale settings have a real cost.

## Findings: Critical 0 / High 0 / Medium 2 / Low 2 (4 open)

| ID | Severity | Finding |
|---|---|---|
| `FIELD-S1` | Medium | Advertised working width and field capacity are not published to the agent |
| `FIELD-S2` | Medium | Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount |
| `FIELD-S3` | Low | `get_machinery_status` description contradicts its cold-exposure readout |
| `FIELD-D1` | Low | Prompt-cited diesel quote symbol path is wrong: `dieselQuoteCentsPerL` lives in `machinery.ts`, not `fuel-pricing.ts` |

## Recently fixed (not counted as open)

- FIELD-T-01 (depth calibration seedbed only in the notice) — FIXED: `src/farmbench/engine/crop-operations.ts:110,1375-1389` multiplies `seedbedQuality` by 0.8 when `cultivator_depth` is overdue; `CULTIVATOR_DEPTH_UNCALIBRATED` is disclosure on top of a real seedbed/weed consequence.
- MULCH-BEFORE-TILL — FIXED/live: a mulch recorded before the last tillage earns +2.5% establishment on stubble crops (`src/farmbench/engine/crop-completion.ts:880-894,910-914`).

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity, catalog and acquisition | `stage-1-identity-catalog-acquisition.md` | Partially functional (source-only) |
| 2. Work enabled and compatibility | `stage-2-work-enabled-compatibility.md` | Partially functional (source-only) |
| 3. Best and worst field conditions | `stage-3-field-conditions.md` | Partially functional (source-only) |
| 4. Settings, depth and calibration | `stage-4-settings-depth-calibration.md` | Partially functional (source-only) |
| 5. Operation, capacity, buffers and refuel | `stage-5-operation-capacity-refuel.md` | Partially functional (source-only) |
| 6. Wear, service and breakdown | `stage-6-wear-service-breakdown.md` | Partially functional (source-only) |
| 7. Repair and parts | `stage-7-repair-parts.md` | Partially functional (source-only) |
| 8. Winter lay-up and cold start | `stage-8-layup-cold-start.md` | Partially functional (source-only) |
| 9. Interaction with the crop enterprise it serves | `stage-9-crop-interaction.md` | Partially functional (source-only) |
| 10. Resale, auction and NAV | `stage-10-resale-auction-nav.md` | Partially functional (source-only) |
| 11. Failure modes and recovery | `stage-11-failure-recovery.md` | Partially functional (source-only) |
| 12. Profit, invariants and repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional (source-only) |

- `findings-and-fixes.md` — ranked open findings with exact fixes and positive/negative regressions, plus resolved items.
- `verification.md` — evidence classes, symbol checks and explicit non-claims.
