# Grain header (20 ft) - individual-entity readiness audit

- **Entity:** `grain_header_20ft` - "Grain header (20 ft)", header T1 `harvest` combine header.
- **Prompt:** `prompts/plan-prompt/equipment-31-grain-header-20ft.md`
- **Evidence base:** direct reads of the current tree (catalog JSON, engine, tool registries), lat.md design intent, and the prompt's post-remediation notes.
- **Evidence classes:** source-verified / committed-artifact / runtime-probed / historical. Nothing below is runtime-probed.

## Overall verdict

**Partially functional** (technical support), **Not verifiable** (economic viability).

The catalog identity, acquisition (cash/lease/lead/used), crop-scope gate, wear/service/breakdown, repair, resale/auction/NAV and invariant paths are wired end to end for `grain_header_20ft`. The gaps are documented below: they are mostly partial mechanics and prompt drift rather than a broken core loop. A seeded 365-day run was not performed, so profitability and repeatability remain Not verifiable.

## Stage matrix

| Stage | Verdict | One-line basis |
|---|---|---|
| 01 Identity, catalog and acquisition | Fully functional | The three price figures are labelled distinctly in the catalog schema (`purchase_price_cents`, `used_price_cents`, `lease_cents_per_month`), not three aliases. |
| 02 Capability and compatibility | Fully functional | The scope is exact: [soybean, winter_wheat, oats, barley, canola, dry_bean]. It does not cover corn or sorghum. |
| 03 Best and worst conditions | Partially functional | Lodging and wet-field signals are observable before commit. |
| 04 Settings and calibration | Partially functional | The windows are fixed constants rather than persisted configuration, so a new machine model cannot publish its own band without a code change (Medium, still open). |
| 05 Operation and capacity | Fully functional | The 6.1 m width and 8 kph rating set the harvest ceiling; the combine tank and operator hours are the binding constraints. |
| 06 Wear, service and breakdown | Fully functional | Headers roll their own cutterbar/strike curve instead of the power-unit hazard, so header-only neglect breaks the header behind a serviced combine. |
| 07 Repair and parts | Fully functional | The prompt names `repairStructureToolEntries` as the header repair path, but that filtered list is structure-only; the header is repaired by `repair_machine` from the same `repairToolEntries` array, so the capability exists under a different symbol (Low prompt drift). |
| 08 Winter, cold and storm exposure | Fully functional | Storm damage reaches unlaid-up machines (headers included) through `applyMachineStormDamage` (`events.ts:1190`), lay-up protects, and flood/freeze paths are live; only the six-night cold cap remains a Low gap. |
| 09 Interaction with crops and storage | Fully functional | The corn mismatch is not a mere warning: the order is refused by default, and if acknowledged the 18% field loss is applied to the lot quantity through `headerMismatchOutcome`. |
| 10 Resale, auction and NAV | Fully functional | A worn or grounded header fetches less than a maintained one; the leased flag refuses a sale. |
| 11 Failure modes and recovery | Fully functional | Each guard returns before mutation and names the next enabling tool. |
| 12 Profit, invariants and repeatability | Not verifiable | Technical support is assessed from source; economic viability is Not verifiable without a seeded run. |

## Top findings

1. GH-01 Medium - Combine setting windows are a module constant, not persisted configuration (src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS (1615))
2. GH-02 Medium - Header loss input is settings/order-derived, not a persisted stand condition (src/farmbench/engine/machinery-system.ts#applyCombineLoss (1449))
3. ~~GH-03 Medium - Storm damage does not reach stored machine implements~~ - **[INVALIDATED in enhancement pass]**: `applyMachineStormDamage` (`src/farmbench/engine/infrastructure-assets.ts:1373-1428`, called from `events.ts:1190`) already damages unlaid-up machines, headers included.
4. GH-04 Low - Prompt cites `repairStructureToolEntries` for header repair, but it is structure-only (src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries (588))
5. GH-05 Low - Cold-season wear multiplier is 4, not the documented 2 (src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER (line 181))

See `findings-and-fixes.md` and `verification.md`.

## Enhancement pass

Verdict unchanged (Partially functional / Not verifiable economic). Re-verified: 4 confirmed
(GH-01, GH-02, GH-05, GH-06), 1 corrected (GH-04 line drift 558 -> 588), 1 invalidated (GH-03),
0 new. No runtime probe was performed.
