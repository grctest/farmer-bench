# Potato harvester (2-row trailed) - individual-entity readiness audit

- **Entity:** `potato_harvester_2row` - "Potato harvester (2-row trailed)", specialist T2 `harvest` tractor-mounted implement.
- **Prompt:** `prompts/plan-prompt/equipment-29-potato-harvester-2row.md`
- **Evidence base:** direct reads of the current tree (catalog JSON, engine, tool registries), lat.md design intent, and the prompt's post-remediation notes.
- **Evidence classes:** source-verified / committed-artifact / runtime-probed / historical. Nothing below is runtime-probed.

## Overall verdict

**Original verdict -> enhanced verdict:** Partially functional (technical support), Not verifiable (economic viability) -> **Partially functional** (technical support), **Not verifiable** (economic viability) - unchanged.

The catalog identity, acquisition (cash/lease/lead/used), crop-scope gate, wear/service/breakdown, repair, resale/auction/NAV and invariant paths are wired end to end for `potato_harvester_2row`. The gaps are documented below: they are mostly partial mechanics and prompt drift rather than a broken core loop. A seeded 365-day run was not performed, so profitability and repeatability remain Not verifiable.

**Enhancement pass:** 5 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01: a purchase `combine` calibration stamp on a specialist lifter with no applicable routine, plus an unclearable `TYRES_UNCALIBRATED` notice; shared canonical `planter-8row` NEW-02). See `findings-and-fixes.md`.

## Stage matrix

| Stage | Verdict | One-line basis |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional | All catalog literals match the prompt (6,800,000 c, 3,570,000 c, 153,000 c, 35-day lead, 150 hp, 1.8 m, 2 ac/h, [potato]) - source-verified. |
| 02 Acquisition: cash, lease, lead and used condition | Partially functional | Used price is the catalog used figure and arrives at condition 58 / 2000 h with a 0-day lead; new units keep the full purchase value until wear recomputes it. |
| 03 Work enabled, crop scope and compatibility | Fully functional | The [potato] scope is a hard activation gate: an order on another crop returns CROP_SCOPE_MISMATCH even if the caller labels the field. |
| 04 Best and worst field conditions | Fully functional | Mud, frozen and forced multipliers are bounded and source-verified. |
| 05 Settings and calibration | Partially functional | The model does not expose a digger-depth/web-speed/stone-separator routine, and none is invented - the prompt only asks that intervals apply where exposed (source-verified). |
| 06 Operation, capacity, buffers and refuel | Partially functional | Fuel reserve, bulk tiers and dry-tank pausing are source-verified. |
| 07 Wear, service and breakdown | Fully functional | The wear, service and hazard math is source-verified and matches the prompt formulas. |
| 08 Repair and parts | Fully functional | Peak-season parts delay, express premium and yard discount are all state-derived, not caller-supplied. |
| 09 Winter lay-up and cold start | Partially functional | The 8% per-night cap and the 0.25 summer-diesel penalty are source-verified. |
| 10 Interaction with the crop and enterprise served | Fully functional | Cure grade, bruise ceiling and excess-N penalty are source-verified and consumed at settlement. |
| 11 Resale, auction and NAV | Fully functional | A leased unit is refused a sale and directed to end_lease; a lien refuses until release_lien; a bound unit is refused MACHINE_IN_USE. |
| 12 Failure modes and recovery | Fully functional | Each guard returns before any state mutation, and the rejection data names the next enabling tool. |
| 13 Profit, invariants and repeatability | Not verifiable | Technical support is assessed from source; economic viability is Not verifiable without a seeded run. |

## Top findings

1. PH2-01 Medium - No potato-lift contractor service (src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES (409))
2. PH2-02 Medium - Full-store preflight covers bushel lots only, not root crops (src/farmbench/engine/crop-completion-harvest.ts (451-485 BIN_FULL preflight))
3. PH2-03 Low - Catalog working speed is null; 8 kph is a fallback, not a rating (src/farmbench/catalog/data/equipment.json (potato_harvester_2row))
4. PH2-04 Low - Cold-season wear multiplier is 4, not the documented 2 (src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER (line 181))
5. PH2-05 Low - Cold exposure has no hard six-night annual cap (src/farmbench/engine/machinery-system.ts#applyMachineColdExposure (2534))

See `findings-and-fixes.md` and `verification.md`.
