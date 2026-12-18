# Gate 7 — Recoverable at real cost (`sunflower_flowers`)

Verdict: **Partial** (source-verified; runtime not re-probed). Every paid recovery named by the
prompt is reachable and charged once, and none restores full grade for free; but the published
re-cool hint points at `hold_produce` (F4), and because an unheld lot already decays at cooler
setpoints (F1), paying to hold or re-cool buys no quality over simply leaving the lot unheld.

## Trace tuple

- **Public tool/action and schema.** `manage_bees`, `irrigate_field`, `fertilize`,
  `harvest_field` (next window), `manage_storage action=hold_flowers`, `build_structure`
  (`flower_cooler`), `repair_structure`, `sell_direct` (cull/forced sale), donation/processing
  outlets of `sell_product`/community tools.
- **Registration/availability predicate.** Apiary tools need the apiary domain; water tools need
  water state; `build_structure` needs cash and the `flower_cooler` kind.
- **Handler.** `tools/livestock/apiary.ts`, `tools/registry/field-work.ts`,
  `tools/registry/storage.ts#holdFlowers`, `tools/registry/structures.ts#structuresToolEntries`,
  `machinery-repair.ts#repairToolEntries`, `market-channels.ts`.
- **Engine mutation.** `postFlowerCutLabour` (wage accrual), `holdFlowers` (cooler link),
  `buildFlowerCoolerStructure` (capital + asset + structure), `postFlowerCoolerOperatingCost`,
  `disposeFlowerLot` (inventory removal + losses posting), hive/irrigation/N effects on stand
  quality.
- **Scheduler/Night caller.** `market-system.ts:551` (cooler operating cost);
  `finance/structure-wear-night.ts#structuresWearNight` (condition); `agronomy.ts` (stress).
- **Persisted state.** Worker pay and cut postings, cooler structure/asset condition,
  lot storage quality, ledger.
- **Observation/alert.** Cooler alerts, budget cost stack, cut refusal notices with
  `enablingTool` (`hire_worker`, `buy_ppe`, `repair_structure`, `build_structure`).
- **Recovery action and published cost.** See table below.
- **Buyer/disposal gate.** Cull channel or paid disposal.
- **Ledger/NAV settlement.** Capital, utilities/storage, labour, losses postings; NAV marks the
  structure and remaining lots.
- **Exact source symbols.** `infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` (370-380),
  `#postFlowerCoolerOperatingCost` (683); `labor.ts#postFlowerCutLabour` (253);
  `flower-enterprise.ts#disposeFlowerLot` (680),
  `#FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` (49); `crop-quality.ts#advanceStoredCropQuality` (1264).
- **Evidence class.** source-verified; committed-artifact for catalog costs.

## Published recovery costs (source/catalog-derived)

| Action | Cost | Bounds |
|---|---|---|
| Hive placement/hire | hive value 25,000¢; pollination fee 5,000¢/colony × 0.25 booking share | ±7.5 % yield at full coverage, flowering only |
| Irrigation | water-right/energy (12¢/kWh; 1.8 kWh/ML) | improves stand quality, cannot restore missed GDD |
| Nitrogen | input price per product rate | improves nutrient quality; cannot restore missed GDD |
| Re-cut | next catalog window and remaining cut | no retroactive cut; delay ≥ 720 °C·d costs 4 grade points/day |
| Re-cool | `hold_flowers` only | never increases grade; vase life keeps decaying |
| Cooler build | 400,000¢ capital + 24 owner hours | once per id (`flower_cooler` duplicate refused) |
| Cooler repair | ~60,000¢ (15 % of capital basis) | restores serviceability, not lost vase life |
| Cooler operating | ~1,710¢/day at 3.5 °C/92.5 % (1,485 energy + 225 handling, load-scaled) | posts every Night while the structure exists |
| Cull disposal | 25¢/bunch, min 1¢ | posts once, mints nothing |
| Cull channel sale | −60 % premium × grade haircut | only for `cull` |

## Per-entity verdicts

| Sub-entity | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation/refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Crop | Yes | Yes | Yes | Partial | Yes | Yes | Yes | Yes |
| Stand | Yes | Yes | Yes | Partial | Yes | Yes | Yes | Yes |
| Bunch lot | Yes | Yes | Partial | Yes | Yes | Partial — re-cool is quality-neutral (F1) | Partial (F7) | Yes |
| Rotation/outlet | Yes | Yes | Partial | Yes | Yes | Yes | Yes | Yes |

## Notes

- No free full-grade restoration was found: `advanceFlowerQuality` only lowers grade/vase life;
  `holdFlowers` ignores caller grade/price/setpoint keys (`ignoredArgs`); `sell_direct` ignores a
  caller `grade` label.
- The cull exit is reachable through the forced-sale, donation and processing gates, each of
  which calls the same `disposeFlowerLot` and posts the 25¢/bunch cost once; a missing lot returns
  `NO_SUCH_LOT` with no second charge.
