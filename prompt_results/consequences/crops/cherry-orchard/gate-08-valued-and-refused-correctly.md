# Gate 8 — Valued and refused correctly (cherry)

Verdict: **Pass with Low-severity outlet gaps.** The fruit lot, block salvage and lien truth are consumed consistently; no caller label upgrades a lot and no weak outlet launders a refused grade. Evidence: source-verified; no runtime probe.

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365/730 days.
Runtime **not re-probed**.

## Trace tuple

| Required item | Cherry block evidence |
|---|---|
| Public tool/action and schema | `sell_perennial_fruit` (generated lotId schema), `donate` (product/quantity/lotId), processing and forced-sale branches, `remove_perennial_block` |
| Registration/availability predicate | perennial sale entry in `TOOL_REGISTRY`; donation/processing entries in their own groups; no cherry-specific gate |
| Handler | `perennialBlockToolEntries` sell 431-438; `community.ts` donate 1386-1524; `market-channels.ts`; `value-added-processing.ts` |
| Engine mutation | `sellPerennialFruitLot`, `disposePerennialFruitLot`, `consumeInventoryQuantity`, `removeBlock` |
| Scheduler/Night caller | none |
| Persisted state | lot removal, cash posting, structure removal |
| Observation/alert | lot grade and `fruitSaleBasis` on the lot; block salvage in `get_perennial_status` |
| Recovery action | paid disposal for refused lots |
| Buyer/disposal gate | `FRUIT_REFUSED_GRADES = ['sample']` (`perennial-blocks.ts:295`); `FRUIT_QUALITY_REFUSAL_CODE = 'QUALITY_REFUSED'` (`:298`); `FRUIT_FLOWER_LOT_CODE` (`:301`); `FRUIT_INSTANT_SALE_ONLY_CODE` (`:315`); lien `SALE_REQUIRES_LIEN_RELEASE` (`:1182-1185`); `INVALID_SALE` (`:1186-1197`) |
| Ledger/NAV settlement | sale cash debit / crop_sales credit at `lot.valueCents` (`:1198-1210`); disposal losses debit / cash credit 2,500 (`:1285-1294`); removal cash / equipment |
| Exact source symbol | `sellPerennialFruitLot` 1125-1248; `disposePerennialFruitLot` 1257-1318; `removeBlock` 1325-1463 |
| Evidence class | source-verified |

## One truth, every outlet

| Truth | Sale | Disposal | Donation | Processing/forced sale | Removal |
|---|---|---|---|---|---|
| `sample` grade | refused `QUALITY_REFUSED` (`:1179-1181`) | accepted at 2,500¢ | routed to the same paid disposal (`community.ts:239-249`) | routed to the same paid disposal (`market-channels.ts:222-232`, `value-added-processing.ts:52-62`) | n/a |
| Relabelled/cooled basis | refused `INSTANT_SALE_ONLY` (`:1171-1175`) | n/a | n/a | n/a | n/a |
| Flower bunch mislabelled as fruit | refused `FLOWER_BUNCH_ONLY` via `bushelOnlyLotBlock` (`:1158-1163`, `:1274-1277`) | same | shared outlet block | shared outlet block | n/a |
| Pledged lot | refused until release (`:1182-1185`) | **not checked** (C13) | **not checked** (C13) | not checked (C13) | structure lien guarded (`:1353-1368`) |
| Caller price/grade | no price argument; grade is engine-owned on the lot; revenue is `lot.valueCents` (`:1194`) | flat cost | n/a | n/a | salvage is `structure.resaleValueCents`, not caller-supplied |
| Duplicate sale | second call `NO_SUCH_LOT` | second call `NO_SUCH_LOT` | receipt transfer id blocks replay (`deriveDonationTransferId`) | same | second call `NO_PERENNIAL_BLOCK` |

## Notes and gaps

- The lot value is minted by `harvestBlock` from the engine factor and grade (`:1004-1027`); no outlet
  re-grades it. `sellPerennialFruitLot` derives `priceCentsPerUnit` from `valueCents / quantity` only
  for reporting and pays `valueCents`, so rounding cannot leak cents (`:1186-1194`).
- `FRUIT_REFUSED_GRADES` contains only `sample`; a US No. 2 lot always sells, and there is no buyer
  standing/capacity discount on this channel. That is a simplification, not a laundering path.
- Donation of a sound cherry lot removes its NAV with no cash (standing only, neutralized in NAV,
  `scoring.ts` environmental quality); refused lots are disposed at cost. Neither mints cash.
- Lien gap: `disposePerennialFruitLot` and the donation product branch never call `lienSaleGuard`,
  so a pledged fruit lot can leave the farm without a release. No cash is minted, but lender
  collateral disappears (finding C13).
- Removal pays the same worn resale basis NAV carries (`structureNavBasisCents` + write-down =
  resale), so no NAV compounding and no undepreciated refund.
