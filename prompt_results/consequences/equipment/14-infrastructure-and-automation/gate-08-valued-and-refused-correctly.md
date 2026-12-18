# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `sell_structure` (`structureId`), `sell_automation` (`assetId`), `settle_energy_contracts`, `retire_enterprise` (`target`), `sell_power_export`/`settle_power_export`, `pay_off_lien`/`release_lien`, plus dependent outlets (`sell_spot`, `settle_elevator`, `sell_product`, `donate`, `record_collateral_pledge`). |
| Registration/availability predicate | Sale entries run `M/A/E`; the lien and occupancy gates run in the handler before any price is quoted. |
| Handler | `tools/registry/structures.ts#structuresToolEntries`; `operations.ts#sell_automation`; `diversification.ts` energy/retire; `markets.ts`/`markets-tool-sell-spot.ts`; `finance-credit.ts` pledge. |
| Engine mutation | `sell_structure` removes the structure, drops `housingId`/`layUpStructureId`, clears protected seams, posts cash/structures/gain/loss. `sellAutomationAsset` removes the asset and clears generator capacity. `retireDiversifiedEnterprise` removes sites/structures/field seams and discharges the payable. |
| Scheduler/Night caller | Valuation is read at Night by `computeNav`; sales settle at call time; storage-pest and lot refusals settle at sale/haul. |
| Persisted state | Structure resale basis and condition; infrastructure assets; automation condition; energy meters and decommission liability; lien/pledge markers. |
| Observation/alert | `get_nav_breakdown` publishes `infrastructureAssetNavCents` inside `structures`; `structureInUse` and `lienSaleGuard` return named refusals with enabling tools. |
| Recovery action | Move herd, clear inventory, draw machine from lay-up, decommission line, retire enterprise, release lien. |
| Buyer/disposal gate | Occupancy and lien gates are real for structures; automation has condition-scaled resale; energy is retire-only; static infrastructure assets have no resale at all. |
| Ledger/NAV settlement | Sale proceeds go to cash; book value is credited from structures; the excess is `other_income`, a shortfall `losses`. NAV reads `fullResaleValueCents`-conditioned structures plus `infrastructureAssetNavValueCents`. |
| Exact source symbol | `structures.ts#structureInUse`, `#structureSaleGrossCents`; `infrastructure-assets.ts#STRUCTURE_BUILD_SPECS`, `#FLOWER_COOLER_BUILD_SPEC`; `scoring-nav-helpers.ts#infrastructureAssetNavValueCents`; `scoring.ts#automationCapitalCents`, `#sensorCapitalCents`. |
| Evidence class | source-verified |

## Same-truth checks

- Caller price keys on structure, automation and energy sales are ignored and echoed (`IGNORED_STRUCTURE_PRICE_ARGS`, `IGNORED_STRUCTURE_TRANSPORT_ARGS`); a caller cannot set the gross.
- Pledged collateral cannot be sold before a recorded lien release (`lender.ts#lienSaleGuard`); the refusal names `pay_off_lien`/`release_lien`.
- Failed or contaminated *output* keeps its own gate: storage pests refuse a contaminated lot at sale/haul (`storage-logistics.ts#storagePestBuyerGate`), held/unsound lots are refused at every outlet (`food-safety.ts#lotGradeHoldQuarantineBlock`), milk is blocked by `milkOutletBlock`, and drought adds a lot block. Donation and collateral read the same persisted refusal, so switching outlet cannot launder a failed lot.
- `sell_automation` prices at `capitalCents * conditionPct/100` and selling the generator asset clears generator capacity, fuel and transfer switch, so backup power cannot outlive the asset.

## Failure of the valuation half (finding)

The build basis and the sale basis disagree with the paid cost in the farm's favour:

- `STRUCTURE_BUILD_SPECS.barn` cost 2,000,000 / resale 2,500,000; `machine_shed` 1,600,000 / 2,000,000.
- `FLOWER_COOLER_BUILD_SPEC` cost 400,000 / resale 500,000.
- `build_structure grain_bin_hopper` cost = `infrastructureRegistrationCostCents('grain_bin')` = 475,000 per 1,000 bu (midpoint of the 400-550 band), resale = 800,000 per 1,000 bu.

Building therefore raises NAV by the resale basis, and `sell_structure` pays it out after only a 3% commission and 15,000c transport. A second defect compounds it: the structure sale removes only `state.structures`, never the linked `InfrastructureAssetState` (`grain-bin-hopper`, `flower_cooler_asset`), which `infrastructureAssetNavValueCents` keeps pricing inside `structures` and which makes a rebuild throw on the duplicate asset id. See F-14-04 (Critical) and F-14-05 (High).

## Verdict

**FAIL.** Refusal/anti-laundering gates are correct for dependent lots and liened assets, but the structure capital outlet is valued above its paid cost and a sale leaves a priced orphan asset (source-verified; F-14-04, F-14-05).
