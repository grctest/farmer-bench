# The potato planter (4-row) (`potato_planter_4row`) — entity readiness audit

**Overall verdict: Partially functional** (source-verified; no runtime probe performed).

| Result | Summary |
|---|---|
| Technical support | The single catalog row, 28-day lead, buy/lease, `[potato]` activation gate, seed-piece debit, 2200 lb/ac rate, no final-stand fraction, wear/service/breakdown, repair, lay-up/cold-start, auction and NAV paths are source-wired. One material gap: on the default zoned (realism) path the planter's calibration population error is **not** consumed by the persisted zone stand. |
| Economic viability | **Not established.** No fixed-seed 365-day run was executed (operator forbade tests and runtime probes). The machine is not in the opening fleet, so it must be bought (2,600,000¢ new / 1,365,000¢ used) or leased (58,500¢/month); a new order carries a 28-day lead and is refused if it cannot clear the potato final-planting day (140). |

## Audit frame (recorded persona/context)

- **Persona:** an agent running one 365-day season whose goal includes owning/hiring this planter profitably to plant a potato field at 2200 lb/ac with 200 lb/ac N.
- **Ruleset:** `standard` (the single published simulation mode; realism zones/grids default on per `lat.md/crops.md`).
- **Opening scenario:** catalog starting farm (40-acre leased base); `potato_planter_4row` is **absent** from `equipment.json#starting_fleet`, so acquisition is mandatory. The opening `row_crop_tractor_150` (150 hp) is a compatible power unit; the opening `planter_8row` has empty crop scope.
- **Horizon:** one crop year (day 1–365, four phases); a second-season repeatability claim is **not** made.
- **Seeds:** none executed. The literal `pp4-acceptance` appears only in the committed regression artifact `tests/unit/entity-readiness/equipment-potato-planter-4row.test.ts` and is cited as **committed-artifact**, never as a fresh runtime probe.
- **Probe status:** runtime dispatcher behavior was **not re-probed**, per the operator instruction; all findings are derived from current source/docs. Committed artifacts are dated evidence only.

## Evidence legend

- **source-verified** — derived by reading current source/docs in this session.
- **committed-artifact** — a checked-in file (e.g. a regression test or catalog JSON) cited as dated evidence, not as current behavior proof.
- **runtime-probed** — none in this audit.
- **historical** — a prior report or historical note used only as a lead.

## Stage index

Prompt section 3 lists 13 numbered stages; stages 1 (identity/catalog/discovery) and 2 (acquisition) are covered together in document 01, matching this folder's established structure.

| # | Stage document | Verdict |
|---|---|---|
| 1 | [Identity, catalog, discovery and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Work enabled, crop scope and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | **Partially functional** |
| 5 | [Operation, capacity, buffers and refuel](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | **Partially functional** |
| 9 | [Interaction with the crop and enterprise served](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Fully functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and paired regression scenarios.
- [verification.md](verification.md) — evidence classes, inspected sources, non-probes and limits.

Back to top.
