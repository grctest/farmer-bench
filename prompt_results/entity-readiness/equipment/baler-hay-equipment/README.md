# Baler + hay equipment — entity-readiness audit (re-run against current source)

**Overall verdict: Partially functional.** Technical support and economic viability are reported separately below; this is a source-only audit and no runtime success is claimed.

## Persona and evidence policy

Recorded frame for any evidence used: fixed seed **not re-probed**, ruleset **standard (recorded, not executed)**, opening scenario **default start**, horizon **365 days / 4 phases per day**. No dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**. Catalog figures are read from current `src/farmbench/catalog/data/equipment.json` and marked **committed-artifact + source-verified**; engine claims are **source-verified**; the published reference year is **committed-artifact**. Earlier audit claims were treated as **historical** until re-derived from current source.

## Technical support

Supported: two distinct operations, 75 hp bind, forage moisture/quality path, straw-bedding inventory conversion, storage gate, wear/service/repair/lay-up, resale/auction.

## Economic result

Not proven for one seed; ref year unprofitable (committed-artifact). Wet-bale combustion and storage are live Night/forage seams; bale-setting calibration quality debit is not.

## Findings: Critical 0 / High 0 / Medium 2 / Low 2 (4 open)

| ID | Severity | Finding |
|---|---|---|
| `BALER-S1` | Medium | Advertised working width and field capacity are not published to the agent |
| `BALER-S2` | Medium | Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount |
| `BALER-S3` | Low | `get_machinery_status` description contradicts its cold-exposure readout |
| `BALER-D1` | Low | Prompt-cited diesel quote symbol path is wrong: `dieselQuoteCentsPerL` lives in `machinery.ts`, not `fuel-pricing.ts` |

## Recently fixed (not counted as open)

- BALER-CALIBRATION-KIND — FIXED (partial): `CALIBRATION_KINDS` now includes `'baler'` and `calibrationKindsForMachine` maps `baler` machines to `['baler']` (`src/farmbench/engine/calibration.ts:56`, `src/farmbench/tools/registry/machinery-logistics.ts:99`). The bounded quality debit itself is still unwired — see BALER-B-01.
- BALE-LOOP — FIXED/live: `bale_forage` settles through `applyForageWorkOrderCompletion` with moisture-derived quality, and `bale_straw` converts field residue into `straw-bedding` inventory with a ledger posting (`src/farmbench/engine/crop-operations.ts:1778-1816`).

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity, catalog and acquisition | `stage-01-identity-catalog-acquisition.md` | Partially functional (source-only) |
| 2. Work enabled and compatibility | `stage-02-work-enabled-compatibility.md` | Partially functional (source-only) |
| 3. Best and worst field conditions | `stage-03-field-conditions.md` | Partially functional (source-only) |
| 4. Settings, moisture and calibration | `stage-04-settings-moisture-calibration.md` | Partially functional (source-only) |
| 5. Operation, capacity, buffers and refuel | `stage-05-operation-capacity-refuel.md` | Partially functional (source-only) |
| 6. Wear, service and breakdown | `stage-06-wear-service-breakdown.md` | Partially functional (source-only) |
| 7. Repair and parts | `stage-07-repair-parts.md` | Partially functional (source-only) |
| 8. Winter lay-up and cold start | `stage-08-winter-layup-cold-start.md` | Partially functional (source-only) |
| 9. Interaction with the forage enterprise it serves | `stage-09-forage-enterprise-loop.md` | Partially functional (source-only) |
| 10. Resale, auction and NAV | `stage-10-resale-auction-nav.md` | Partially functional (source-only) |
| 11. Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Partially functional (source-only) |
| 12. Profit, invariants and repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional (source-only) |

- `findings-and-fixes.md` — ranked open findings with exact fixes and positive/negative regressions, plus resolved items.
- `verification.md` — evidence classes, symbol checks and explicit non-claims.
