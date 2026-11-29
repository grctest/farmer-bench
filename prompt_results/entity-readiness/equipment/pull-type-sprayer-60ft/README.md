# Pull-type sprayer (60 ft) — entity-readiness audit (re-run against current source)

**Overall verdict: Partially functional.** Technical support is source-verified; economic viability is **not proven** for one seed. This is a source-only audit — no runtime success is claimed.

## Persona and evidence policy

Fixed seed / ruleset / opening scenario / horizon for any evidence used: **not re-probed**. No dispatcher probe, `bun test`, full check chain or live provider was run. Runtime behaviour is marked **not re-probed**. Catalog figures are read from current `src/farmbench/catalog/data/equipment.json` (**committed-artifact + source-verified**); engine/tool claims are **source-verified**; earlier audit reports are **historical** and were re-derived before being retained or resolved.

## Technical support

`sprayer_pull_60ft` resolves once: sprayer T1, `spray`, 2,200,000/1,155,000/49,500 c, 7-day lead, 75 hp, 18.3 m, 7 ac/h (`equipment.json:142-167`). The end-to-end machinery loop (acquisition → bind → work-order → Night wear/service/cold → settlement → scoring → invariants) is present in current source; the open findings below are observation/valuation/spec-path gaps rather than missing core loops.

## Economic result

Not proven for one seed; no fixed-seed 365-day run was executed. Reference margins remain committed-artifact evidence, not proof of entity profitability.

## Findings: Critical 0 / High 0 / Medium 3 / Low 5 (8 open)

| ID | Severity | Finding |
|---|---|---|
| `RTK-OVERLAP` | Medium | Overlap waste is charged unconditionally, ignoring RTK/guidance status |
| `DRAIN-ID` | Low | Boom drain at lay-up is keyed to an equipment-id substring, not the catalog kind |
| `CAP-OBS` | Medium | Advertised working width/capacity are absent from the public catalog projection |
| `USED-BASIS` | Medium | Used purchase stamps the used price as the full-condition basis |
| `DIESEL-PATH` | Low | Prompt-cited diesel quote symbol path is wrong |
| `COLD-DESC` | Low | `get_machinery_status` description contradicts its cold-exposure readout |
| `AUCTION-FEE` | Low | The 7,500 c fee posts on failed settlement, not on relisting |
| `LAYUP-PATH` | Low | Prompt-cited `applyMachineLayUp` symbol is not exported |

## Now-fixed / resolved (no longer reproduce)

- **odom-drift — RESOLVED.** `lat.md/machinery-labor.md` now states that `applyMachineOdometer` runs in the unconditional Night pass; source confirms (`machinery-system.ts:1501-1526,524-529`). The 500 km service clock is live in every ruleset.
- **config-obs — RESOLVED.** `get_machinery_status` now publishes `configure`, `installedOptions`, `parlorStalls`, `parlorSessionCows`, `linerHours`, `vacuumKpa`, `milkCapacityL`, `milkUsedL` and `bulkTankUsedL` (`tools/registry/machinery.ts:758-771`). The prior 'configured/dairy state absent from status' finding no longer reproduces.
- **no-till / trafficability gates — RESOLVED/live.** `TILLAGE_SYSTEM_CONFLICT` is raised at order creation (`tools/registry-work-orders.ts:363-374`) and `assertTillageSystem` runs in `engine/state/invariants-extra.ts:1829`; frozen ground pauses active orders (`machinery-system.ts:257-266,431-440`).
- **wear / service / breakdown / cold-soak — RESOLVED/live.** `applyMachineWear` uses min(5, hours × wearFactor × 0.1 × weatherWearMultiplier) (`machinery.ts:232-255`), cold wear factor 2 vs 0.5 and combined hazard cap 0.6 (`machinery-system.ts:372-428`), service at 100 h/500 km with 2% + 12,000 c (`machinery.ts:208-229,603-611`; `machinery-system.ts:1765-1880`), lay-up 8,500 c with a 6-night/8%-per-night cold-loss cap (`machinery-system.ts:1496,1582-1681,1688-1762`).
- **auction economics — RESOLVED/live.** `auctionRealisedGrossCents` applies condition/hours/age/±10% noise (`machinery.ts:1560-1616`) and 3% commission + 15,000 c transport in `auctionSettlement` (`machinery.ts:1711-1742`).
- **spray calibration / inventory / labels — RESOLVED/live.** Over-application consumes real chemical inventory from the persisted rate stamp (`crop-operations.ts:559-580`), efficacy is haircut by `sprayEfficacyForField` (`agronomy-spray-efficacy.ts:5-34`), and label/PHI/REI/plant-back/pollinator gates are live (`registry-work-orders.ts:415-430,1615,1733`).

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity, catalog and acquisition | `stage-01-identity-acquisition.md` | Partially functional (source-only) |
| 2. Work enabled and compatibility | `stage-02-compatibility.md` | Partially functional (source-only) |
| 3. Best and worst field/weather conditions | `stage-03-field-weather.md` | Partially functional (source-only) |
| 4. Settings and calibration | `stage-04-calibration.md` | Partially functional (source-only) |
| 5. Operation, capacity, buffers and refuel | `stage-05-capacity-buffers.md` | Partially functional (source-only) |
| 6. Wear, service and breakdown | `stage-06-wear-service-breakdown.md` | Partially functional (source-only) |
| 7. Repair and parts | `stage-07-repair-parts.md` | Partially functional (source-only) |
| 8. Winter lay-up and cold start | `stage-08-layup-coldstart.md` | Partially functional (source-only) |
| 9. Interaction with the crop enterprise | `stage-09-crop-enterprise.md` | Partially functional (source-only) |
| 10. Resale, auction and NAV | `stage-10-resale-auction-nav.md` | Partially functional (source-only) |
| 11. Failure modes and recovery | `stage-11-failure-recovery.md` | Partially functional (source-only) |
| 12. Profit, invariants and repeatability | `stage-12-profit-repeatability.md` | Partially functional (source-only) |

- `findings-and-fixes.md` — ranked open findings with exact fixes and positive/negative regressions, plus resolved items.
- `verification.md` — evidence classes, symbol checks and explicit non-claims.
