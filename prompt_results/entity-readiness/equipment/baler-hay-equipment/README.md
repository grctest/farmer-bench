# Baler + hay equipment — entity-readiness audit (re-run against current source)

**Overall verdict: Partially functional.** Technical support is source-verified; economic viability is **not proven** for one seed. This is a source-only audit — no runtime success is claimed.

## Persona and evidence policy

Fixed seed / ruleset / opening scenario / horizon for any evidence used: **not re-probed**. No dispatcher probe, `bun test`, full check chain or live provider was run. Runtime behaviour is marked **not re-probed**. Catalog figures are read from current `src/farmbench/catalog/data/equipment.json` (**committed-artifact + source-verified**); engine/tool claims are **source-verified**; earlier audit reports are **historical** and were re-derived before being retained or resolved.

## Technical support

`baler_hay_equipment` resolves once: baler T1, `bale_straw` + `bale_forage`, 3,500,000/1,837,500/78,750 c, 7-day lead, 75 hp, 1.5 m (`equipment.json:385-410`). The end-to-end machinery loop (acquisition → bind → work-order → Night wear/service/cold → settlement → scoring → invariants) is present in current source; the open findings below are observation/valuation/spec-path gaps rather than missing core loops.

## Economic result

Not proven for one seed; no fixed-seed 365-day run was executed. Reference margins remain committed-artifact evidence, not proof of entity profitability.

## Findings: Critical 0 / High 1 / Medium 2 / Low 4 (7 open)

| ID | Severity | Finding |
|---|---|---|
| `BALER-CAL-DEAD` | High | Advertised baler calibration quality debit has no live consumer |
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
- **bale/forage loop & contractor — RESOLVED/live.** `bale_forage` settles through `applyForageWorkOrderCompletion` with moisture-derived quality (`crop-operations.ts:1251-1265`; `forage.ts:929-1020`), `bale_straw` converts residue to straw-bedding inventory (`crop-operations.ts:1778-1816`), wet bales carry a Night combustion draw (`forage.ts:458-525`), and custom-hire is a priced reachable tool (`machinery/hire-contractor.ts:704-931`). The remaining gap is the calibration debit above.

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
| 9. Interaction with the forage enterprise | `stage-09-forage-enterprise-loop.md` | Partially functional (source-only) |
| 10. Resale, auction and NAV | `stage-10-resale-auction-nav.md` | Partially functional (source-only) |
| 11. Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Partially functional (source-only) |
| 12. Profit, invariants and repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional (source-only) |

- `findings-and-fixes.md` — ranked open findings with exact fixes and positive/negative regressions, plus resolved items.
- `verification.md` — evidence classes, symbol checks and explicit non-claims.
