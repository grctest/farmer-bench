# Beet defoliator + lifter set - individual-entity readiness audit

- **Entity:** `beet_defoliator_lifter` - "Beet defoliator + lifter set", specialist T3 `harvest` tractor-mounted implement.
- **Prompt:** `prompts/plan-prompt/equipment-30-beet-defoliator-lifter.md`
- **Evidence base:** direct reads of the current tree (catalog JSON, engine, tool registries), lat.md design intent, and the prompt's post-remediation notes.
- **Evidence classes:** source-verified / committed-artifact / runtime-probed / historical. Nothing below is runtime-probed.

## Overall verdict

**Partially functional** (technical support), **Not verifiable** (economic viability).

The catalog identity, acquisition (cash/lease/lead/used), crop-scope gate, wear/service/breakdown, repair, resale/auction/NAV and invariant paths are wired end to end for `beet_defoliator_lifter`. The gaps are documented below: they are mostly partial mechanics and prompt drift rather than a broken core loop. A seeded 365-day run was not performed, so profitability and repeatability remain Not verifiable.

**Enhancement pass:** original verdict -> enhanced verdict: **Partially functional -> Partially functional** (no change). All five findings were re-derived from current source: two confirmed, three corrected in severity/scope (BL3-01 and BL3-02 drop Medium -> Low; BL3-03 gains the second planner fallback). Counts: 2 confirmed / 3 corrected / 0 invalidated / 0 new. Runtime not re-probed.

## Stage matrix

| Stage | Verdict | One-line basis |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional | All catalog literals match the prompt (8,500,000 c, 4,462,500 c, 191,250 c, 42-day lead, 200 hp, 3 m, 2.5 ac/h, [sugar_beet]) - source-verified. |
| 02 Acquisition: cash, lease, lead and used condition | Fully functional | Used price is the catalog used figure and arrives at condition 58 / 2000 h with a 0-day lead; new units keep the full purchase value until wear recomputes it. |
| 03 Work enabled, crop scope and compatibility | Fully functional | The [sugar_beet] scope is a hard activation gate: an order on another crop returns CROP_SCOPE_MISMATCH even if the caller labels the field. |
| 04 Best and worst field conditions | Fully functional | Mud, frozen and forced multipliers are bounded and source-verified. |
| 05 Settings and calibration | Partially functional | The model does not expose a digger-depth/web-speed/stone-separator routine, and none is invented - the prompt only asks that intervals apply where exposed (source-verified). |
| 06 Operation, capacity, buffers and refuel | Partially functional | Fuel reserve, bulk tiers and dry-tank pausing are source-verified. |
| 07 Wear, service and breakdown | Fully functional | The wear, service and hazard math is source-verified and matches the prompt formulas. |
| 08 Repair and parts | Fully functional | Peak-season parts delay, express premium and yard discount are all state-derived, not caller-supplied. |
| 09 Winter lay-up and cold start | Partially functional | The 8% per-night cap and the 0.25 summer-diesel penalty are source-verified. |
| 10 Interaction with the crop and enterprise served | Partially functional | Sugar/tare grading and the persisted clamp regime are source-verified. |
| 11 Resale, auction and NAV | Fully functional | A leased unit is refused a sale and directed to end_lease; a lien refuses until release_lien; a bound unit is refused MACHINE_IN_USE. |
| 12 Failure modes and recovery | Fully functional | Each guard returns before any state mutation, and the rejection data names the next enabling tool. |
| 13 Profit, invariants and repeatability | Not verifiable | Technical support is assessed from source; economic viability is Not verifiable without a seeded run. |

## Top findings

1. BL3-01 Low - Sugar beet is not hard-gated on a co-op contract (src/farmbench/engine/timing-curves.ts (1041-1091); the 0.8x fallback is documented intent)
2. BL3-02 Low - Full-store preflight covers bushel lots only; root lots leave the field unassigned, but storage assignment is capacity-gated (src/farmbench/engine/crop-completion-harvest.ts (451-485); src/farmbench/tools/registry/storage.ts (259-311))
3. BL3-03 Low - Catalog working speed is null; travel falls back to 8 kph while the planner falls back to 6 kph (src/farmbench/catalog/data/equipment.json (beet_defoliator_lifter); src/farmbench/engine/machinery.ts#FALLBACK_TRAVEL_SPEED_KMH; src/farmbench/tools/registry-work-orders.ts#PUBLISHED_WORK_SPEED_KMH)
4. BL3-04 Low - Cold-season wear multiplier is 4, not the documented 2 (src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER (line 181))
5. BL3-05 Low - Cold exposure has no hard six-night annual cap (src/farmbench/engine/machinery-system.ts#applyMachineColdExposure (2534))

See `findings-and-fixes.md` and `verification.md`.
