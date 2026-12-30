# Gate 8 — Valued and refused correctly

**Gate status: Partially functional / not fully compliant (source-verified; not runtime-probed).**

## Shared outlet truth

| Outlet / path | Public action / handler | Safety and quality authority currently used | Drought/water-damage authority | Caller override handling | Result |
|---|---|---|---|---|---|
| Spot crop sale | `sell_spot` -> `sellSpotLot` / `settledLotPriceCents` | `effectiveGradeForLot`, `lotConsumptionBlock`, contract/lien/hold gates | `resolveDroughtOutlets` is called only to attach `droughtOutletAdvisory` to the result; no drought grade/multiplier is passed to `sellSpotLot` | Caller price/grade aliases are ignored/echoed; `ignoredLotOutletArgs` | **F-05:** a drought-condemned lot can still be sold using its ordinary lot grade; the advisory is not a gate |
| Food-bank donation | `donate` -> `lotConsumptionBlock` / `sharedOutletLotBlock` | Shared consumption safety block; transfer id; daily cap; standing neutralization | Same advisory-only call in return data | Caller override keys echoed; consumes specific inventory lot | **F-05:** drought damage does not block or dock donation |
| Neighbour sale / product gift | `trade_with_neighbour`, `sell_direct` (community path) | `sharedOutletLotBlock` / `neighbourSaleBlock` | No drought severity input found on this path | Caller price/grade ignored | Same persisted drought state not consumed |
| Feed diversion | `feed`/livestock ration paths | Shared consumption and unsafe-forage/quality gates | No drought clamp on feed diversion path | Caller quality labels are not the authority | No evidence of drought-damaged crop being refused as feed; the `DROUGHT_OUTLET_TARGETS.feedDiversion` mapping exists but is advisory |
| Custom irrigation / custom slaughter | Custom-work / contractor path | Work-order/contract gates; not a lot consumption path | Not connected to `resolveDroughtOutlets` settlement | Not caller-label-led for settlement | Advisory mapping exists only; no refusal |
| Insurance / salvage / collateral | Insurance and distressed-lot paths | Lot hold/safety/quality gates | No drought-aware valuation or collateral haircut found in these paths | Not a caller-input authority | No direct drought clamp observed |
| `sell_structure` / `sell_machine` | Sale of water structure / pivot | Condition/resale/commission; in-use/leased/lien gates | Water-system structure condition is priced; drought history is not carried as a separate asset discount | Caller price ignored | Structure condition and overall market affect value, but no explicit drought legacy on fixed assets |
| Water-right valuation | `computeNav` / `waterRightCapitalCents` | Holding 1,000c/ac; forced 700c/ac; expired rights excluded | Drought does not revalue the right in NAV; expiry does | No sale tool | Consistent with a residual—not a liquid—asset; drought impact is indirect |
| `get_water_status` advisory | `water.get_water_status` | `resolveDroughtOutlets` builds all seven outlets for the first inventory lot with empty definitions | It uses `droughtSeverityForState` and `droughtLotGradeCeiling`, reporting `grade`/`payableMultiplier` | Caller overrides echoed | Read-only; not a settlement gate |

## Findings

- **F-05 (High):** The seven-outlet `droughtOutletLotBlock` is an exported, state-derived safety idea, but current callers in `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts`), `donate` (`src/farmbench/tools/registry/community.ts`) and `get_water_status` (`src/farmbench/tools/registry/water.ts`) only add its result as `droughtOutletAdvisory`. Actual sale/donation/feed/custom/insurance/salvage/collateral handlers do not call it. Thus the same persisted drought truth is not consumed by all outlets and cannot refuse/dock a lot. This fails the anti-laundering requirement even though no caller-price mint is observed in the existing path.
- **F-01 (Critical) in this gate:** On zoned fields, the water-right usage and energy settlement does not update `state.water.irrigationEvents`, so downstream crop and water-accounting truth is incomplete; a later readout cannot reconstruct what was applied or charged.
- **No contamination field to launder:** caller overrides such as `assertedGrade`, `droughtSeverity`, `price`, `buyer` are refused/echoed by `resolveIrrigationCallerInputs`/`ignoredWaterOutletArgs`, but there is no persisted source/pivot-line contamination state that an alternate outlet could read (F-10). That is an absent authority, not a proven bypass.
- **Positive:** the shared `lotConsumptionBlock`/`sharedOutletLotBlock` gates do check holds, quarantine, unsoundness, traceability, and lien settles on the primary lot path; water-right and structure sales use engine-derived quotes and caller price fields are ignored.

## Gate conclusion

The engine does not launder a caller-supplied grade or price on the existing spot sale path, and lot safety gates are shared across the primary and donate paths. However, `droughtOutletLotBlock` is not live, so the required uniform drought/water-damage authority at every alternate outlet is not implemented. A positive regression would assert the same condemned/water-damaged lot is refused or uniformly docked at spot, donation, neighbour trade, feed diversion, custom, insurance, salvage and collateral; a negative regression must assert caller labels cannot clear it. Neither can be claimed from a runtime run here.

