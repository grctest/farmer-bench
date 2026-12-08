# Potato planter (4-row) - individual-entity readiness audit

- **Entity:** `potato_planter_4row` - "Potato planter (4-row)", planter T2 `plant` tractor-mounted implement.
- **Prompt:** `prompts/plan-prompt/equipment-28-potato-planter-4row.md`
- **Evidence base:** direct reads of the current tree (catalog JSON, engine, tool registries), lat.md design intent, and the prompt's post-remediation notes.
- **Evidence classes:** source-verified / committed-artifact / runtime-probed / historical. Nothing below is runtime-probed.

## Overall verdict

**Partially functional** (technical support), **Not verifiable** (economic viability).

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (technical support); **Not verifiable -> Not verifiable** (economic viability).

The catalog identity, acquisition (cash/lease/lead/used), crop-scope gate, wear/service/breakdown, repair, resale/auction/NAV and invariant paths are wired end to end for `potato_planter_4row`. The gaps are documented below: they are mostly partial mechanics and prompt drift rather than a broken core loop. A seeded 365-day run was not performed, so profitability and repeatability remain Not verifiable.

### Enhancement pass

Re-verified every finding against the current tree (no runtime probe, no `bun test`, no lat CLI): **5 confirmed, 0 corrected, 0 invalidated, 0 new**. All five cited symbols still exist at their cited locations. Shared machinery issues (cold wear multiplier, six-night cold cap, automatic Night lay-up) are the same canonical defects reported by the sprayer (S60-04), roller (RL-03, NEW-01) and other machinery entities; they must be fixed once in the shared helpers.

## Stage matrix

| Stage | Verdict | One-line basis |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional | All catalog literals match the prompt (2,600,000 c, 1,365,000 c, 58,500 c, 28-day lead, 150 hp, 3 m, 3 ac/h, [potato]) - source-verified. |
| 02 Acquisition: cash, lease, lead and used condition | Fully functional | Used price is the catalog used figure and arrives at condition 58 / 2000 h with a 0-day lead; new units keep the full purchase value until wear recomputes it. |
| 03 Work enabled, crop scope and compatibility | Fully functional | The [potato] scope is a hard activation gate: an order on another crop returns CROP_SCOPE_MISMATCH even if the caller labels the field. |
| 04 Best and worst field conditions | Fully functional | Mud, frozen and forced multipliers are bounded and source-verified. |
| 05 Settings and calibration | Fully functional | The 2200 lb/ac potato seed-piece rate and null final-stand fraction are honoured; the canola-only finalStandFraction branch leaves potato at 1 (source-verified). |
| 06 Operation, capacity, buffers and refuel | Fully functional | Seed consistency is checked against the catalog rate and the order factor; a mismatched unit or population factor throws rather than half-applying. |
| 07 Wear, service and breakdown | Fully functional | The wear, service and hazard math is source-verified and matches the prompt formulas. |
| 08 Repair and parts | Fully functional | Peak-season parts delay, express premium and yard discount are all state-derived, not caller-supplied. |
| 09 Winter lay-up and cold start | Partially functional | The 8% per-night cap and the 0.25 summer-diesel penalty are source-verified. |
| 10 Interaction with the crop and enterprise served | Fully functional | The planter error is consumed from the persisted calibration stamp, not a caller-supplied stand. |
| 11 Resale, auction and NAV | Fully functional | A leased unit is refused a sale and directed to end_lease; a lien refuses until release_lien; a bound unit is refused MACHINE_IN_USE. |
| 12 Failure modes and recovery | Fully functional | Each guard returns before any state mutation, and the rejection data names the next enabling tool. |
| 13 Profit, invariants and repeatability | Not verifiable | Technical support is assessed from source; economic viability is Not verifiable without a seeded run. |

## Top findings

1. PP4-01 Low - Catalog working speed is null; 8 kph is a fallback, not a rating (src/farmbench/catalog/data/equipment.json (potato_planter_4row))
2. PP4-02 Low - Published order rate is catalog ac/h; condition scaling is applied later in the scheduler (src/farmbench/engine/machinery.ts#machineWorkRateFactor (374))
3. PP4-03 Low - Cold-season wear multiplier is 4, not the documented 2 (src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER (line 181))
4. PP4-04 Low - Cold exposure has no hard six-night annual cap (src/farmbench/engine/machinery-system.ts#applyMachineColdExposure (2534))
5. PP4-05 Low - Night auto-lay-up debits 8,500 c per machine without an explicit request (src/farmbench/engine/machinery-system.ts#applyMachineLayUp (2404, `automatic = true`))

See `findings-and-fixes.md` and `verification.md`.
