# Corn header (8-row) - individual-entity readiness audit

- **Entity:** `corn_header_8row` - "Corn header (8-row)", header T1 `harvest` combine header.
- **Prompt:** `prompts/plan-prompt/equipment-32-corn-header-8row.md`
- **Evidence base:** direct reads of the current tree (catalog JSON, engine, tool registries), lat.md design intent, and the prompt's post-remediation notes.
- **Evidence classes:** source-verified / committed-artifact / runtime-probed / historical. Nothing below is runtime-probed.

## Overall verdict

**Partially functional -> Partially functional** (technical support), **Not verifiable -> Not verifiable** (economic viability). Both verdicts are unchanged by the enhancement pass.

The catalog identity, acquisition (cash/lease/lead/used), crop-scope gate, wear/service/breakdown, repair, resale/auction/NAV and invariant paths are wired end to end for `corn_header_8row`. The gaps are documented below: they are mostly partial mechanics and prompt drift rather than a broken core loop. A seeded 365-day run was not performed, so profitability and repeatability remain Not verifiable.

**Enhancement pass:** 6 findings re-checked - 5 confirmed, 1 corrected (CH-04's citation `machinery-repair.ts:558 -> 588`), 0 invalidated, 0 new. CH-06 (cold-exposure cap) is confirmed but was omitted from the top-5 list below. Catalog values and the shared cold-wear/cold-exposure paths were re-derived from current source; runtime not re-probed.

## Stage matrix

| Stage | Verdict | One-line basis |
|---|---|---|
| 01 Identity, catalog and acquisition | Fully functional | The three price figures are labelled distinctly in the catalog schema (`purchase_price_cents`, `used_price_cents`, `lease_cents_per_month`), not three aliases. |
| 02 Capability and compatibility | Fully functional | The scope is exact: [corn, corn_early, sorghum, sunflower]. `corn_early` is an alias for crop logic only and does not widen cover to small grains. |
| 03 Best and worst conditions | Partially functional | Lodging and wet-field signals are observable before commit. |
| 04 Settings and calibration | Partially functional | The windows are fixed constants rather than persisted configuration, so a new machine model cannot publish its own band without a code change (Medium, still open). |
| 05 Operation and capacity | Fully functional | The 6.1 m width and 8 kph rating set the harvest ceiling; the combine tank and operator hours are the binding constraints. |
| 06 Wear, service and breakdown | Fully functional | Headers roll their own cutterbar/strike curve instead of the power-unit hazard, so header-only neglect breaks the header behind a serviced combine. |
| 07 Repair and parts | Fully functional | The prompt names `repairStructureToolEntries` as the header repair path, but that filtered list is structure-only; the header is repaired by `repair_machine` from the same `repairToolEntries` array, so the capability exists under a different symbol (Low prompt drift). |
| 08 Winter, cold and storm exposure | Partially functional | A stored header is protected from freeze by lay-up and from flood by floodSafe, but a storm damages only structures and infrastructure assets, so a shedded header takes no storm damage (Medium). |
| 09 Interaction with crops and storage | Fully functional | The soybean mismatch is not a mere warning: the order is refused by default, and if acknowledged the 18% field loss is applied to the lot quantity through `headerMismatchOutcome`. |
| 10 Resale, auction and NAV | Fully functional | A worn or grounded header fetches less than a maintained one; the leased flag refuses a sale. |
| 11 Failure modes and recovery | Fully functional | Each guard returns before mutation and names the next enabling tool. |
| 12 Profit, invariants and repeatability | Not verifiable | Technical support is assessed from source; economic viability is Not verifiable without a seeded run. |

## Top findings

1. CH-01 Medium - Combine setting windows are a module constant, not persisted configuration (src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS (1615))
2. CH-02 Medium - Header loss input is settings/order-derived, not a persisted stand condition (src/farmbench/engine/machinery-system.ts#applyCombineLoss (1449))
3. CH-03 Medium - Storm damage does not reach stored machine implements (src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage (1233))
4. CH-04 Low - Prompt cites `repairStructureToolEntries` for header repair, but it is structure-only (src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries (588))
5. CH-05 Low - Cold-season wear multiplier is 4, not the documented 2 (src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER (line 181))

See `findings-and-fixes.md` and `verification.md`.
