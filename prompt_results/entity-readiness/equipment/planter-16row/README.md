# Planter (16-row) — entity-readiness audit (re-run against current source)

**Overall verdict: Partially functional.** Technical support and economic viability are reported separately below; this is a source-only audit and no runtime success is claimed.

## Persona and evidence policy

Recorded frame for any evidence used: fixed seed **not re-probed**, ruleset **standard (recorded, not executed)**, opening scenario **default start**, horizon **365 days / 4 phases per day**. No dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**. Catalog figures are read from current `src/farmbench/catalog/data/equipment.json` and marked **committed-artifact + source-verified**; engine claims are **source-verified**; the published reference year is **committed-artifact**. Earlier audit claims were treated as **historical** until re-derived from current source.

## Technical support

Supported: catalog, T2 gating, 150 hp tractor bind, calibration notices + stand penalty, wear/service/breakdown/repair/lay-up/cold-soak, resale/auction. Consequential plant-to-stand loop is live.

## Economic result

Not proven for one seed. Published reference year is unprofitable on all three seeds (committed-artifact); entity-specific margin was not re-probed. Freshly bought planter starts calibration-overdue unless a 35,000¢ kit or explicit calibrate is booked.

## Findings: Critical 0 / High 0 / Medium 3 / Low 2 (5 open)

| ID | Severity | Finding |
|---|---|---|
| `PLANTER-S1` | Medium | Advertised working width and field capacity are not published to the agent |
| `PLANTER-S2` | Medium | Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount |
| `PLANTER-P-01` | Medium | A new planter is calibration-overdue from day 0 unless a dealer kit or explicit calibration is booked |
| `PLANTER-S3` | Low | `get_machinery_status` description contradicts its cold-exposure readout |
| `PLANTER-D1` | Low | Prompt-cited diesel quote symbol path is wrong: `dieselQuoteCentsPerL` lives in `machinery.ts`, not `fuel-pricing.ts` |

## Recently fixed (not counted as open)

- PLANTER-OVERDUE-STAND: current `applyPlantCompletion` reads the bound implement's `calibrationDays.planter` and multiplies population and seed quality (`src/farmbench/engine/crop-completion.ts:814-855`); the `PLANTER_UNCALIBRATED` notice is no longer the only consequence.
- PLANTER-FUEL-UPLIFT: overdue planter draft is charged through `calibrationFuelUpliftPct` in `regimeFuelUplift` (`src/farmbench/engine/machinery-system.ts:801-837`), not merely disclosed.
- PLANTER-FACTORY-OPTIONS: `no_till_coulter` (250 kg / 45,000¢) and `precision_seed_meter` (40 kg / 85,000¢) are live `plant`-gated options whose weight feeds compaction and whose fitted meter supplies a scoped plate at settlement (`src/farmbench/engine/machinery.ts:956-970`, `src/farmbench/engine/crop-completion.ts:861-879`); the earlier 'options are catalogue decoration' concern is resolved.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity, catalog and acquisition | `stage-1-identity-acquisition.md` | Partially functional (source-only) |
| 2. Work enabled and compatibility | `stage-2-work-compatibility.md` | Partially functional (source-only) |
| 3. Best and worst field conditions | `stage-3-field-conditions.md` | Partially functional (source-only) |
| 4. Settings and calibration | `stage-4-calibration.md` | Partially functional (source-only) |
| 5. Operation, capacity, buffers and refuel | `stage-5-capacity-refuel.md` | Partially functional (source-only) |
| 6. Wear, service and breakdown | `stage-6-wear-breakdown.md` | Partially functional (source-only) |
| 7. Repair and parts | `stage-7-repair.md` | Partially functional (source-only) |
| 8. Winter lay-up and cold start | `stage-8-layup-coldstart.md` | Partially functional (source-only) |
| 9. Interaction with the crop enterprise it serves | `stage-9-plant-to-stand.md` | Partially functional (source-only) |
| 10. Resale, auction and NAV | `stage-10-resale-auction.md` | Partially functional (source-only) |
| 11. Failure modes and recovery | `stage-11-failure-recovery.md` | Partially functional (source-only) |
| 12. Profit, invariants and repeatability | `stage-12-profit-invariants.md` | Partially functional (source-only) |

- `findings-and-fixes.md` — ranked open findings with exact fixes and positive/negative regressions, plus resolved items.
- `verification.md` — evidence classes, symbol checks and explicit non-claims.
