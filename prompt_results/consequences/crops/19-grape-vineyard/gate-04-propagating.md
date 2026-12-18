# Gate 04 — Propagating

Verdict: **Partial** (NAV structure, shared owner-hour cap, lot→cash and successor-field coupling are live; disease block-to-block spread is not; refused-lot NAV and lien-on-donation are valuation/collateral leaks).

Evidence: source-verified (no probe).

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action | All perennial tools; `donate`, `trade_with_neighbour`, `pay_off_lien`/`release_lien`, `repair_structure` (coupling paths). |
| Handler / engine | `establishBlock` → structures + ledger; `applyBlockWork` → labor/cash + wellbeing hours; `harvestBlock` → inventory lot; `sellPerennialFruitLot` → cash + lot consumption; `removeBlock` → fieldHistory + structure removal. |
| Scheduler / Night caller | `structuresWearNight` (`finance/structure-wear-night.ts:15-32`, called at `finance-system.ts:161`) wears **all** structures including `PERENNIAL-*` by 0.5 condition/month; `agronomy.ts` Night frost stamp. |
| Persisted state | `state.structures`, `state.inventory`, `state.ledger`, `state.finance`, `wellbeing.workedHoursToday`, `field.fieldHistory`, liens in `programsState.applications`. |
| Observation / alert | NAV readouts (`get_perennial_status.salvageValueCents`, `costVsRealizableValue`), owner-hour gate disclosure, disease/frost/prune alerts. |
| Recovery / buyer / disposal | Paid prune/thin/harvest/sell; disposal; removal; `repair_structure` fails for block structures. |
| Ledger / NAV | `computeNav`/`forcedLiquidationNav` price structures and inventory (`scoring.ts:766-784,1032,1242`). |
| Exact symbols | `#blockStructureId`, `#perennialBlockValueCents`, `#lienSaleGuard`, `#orchardReplantSuccessorPressure`, `perennialCapacityGate`, `structuresWearNight`. |
| Evidence class | source-verified. |

## Propagation paths

1. **Care → shared labour capacity.** Every mutation tool calls `perennialCapacityGate` (`tools/registry/perennial-blocks.ts:42-64`) and `chargePerennialHours` (67-87). Hours: establish 4, prune 2, thin 2, harvest 3, remove 2 (`PERENNIAL_OWNER_HOURS`, 31-33); daily cap 12 (`labour.json owner_operator.max_hours_per_day`). Establish+prune+thin+harvest = 11 ≤ 12; adding remove = 13 > 12 ⇒ `OWNER_HOURS_EXCEEDED` with `enablingTool:'end_day'`. If the `wellbeing` seam is absent the gate is advisory-only (89-107) — a disclosed conditional cap, not a silent bypass.
2. **Care/history → harvest value → NAV.** Prune/load/biennial/frost terms in `perennialBlockFactor` set lot grade/quantity/value; `sellPerennialFruitLot` posts revenue to `cash`/`crop_sales`; NAV inventory bucket sums every lot's `valueCents` (`scoring.ts:771-775`). Losses therefore propagate to cash, NAV and scoring.
3. **Structure → NAV → salvage.** `establishBlock` appends structure `PERENNIAL-<fieldId>` with condition 100 and resale = establishment cost. `structuresWearNight` decrements condition 0.5/month, rewriting resale through `applyStructureConditionWrite` (`machinery.ts:535-549`). `perennialBlockValueCents`/`structureNavBasisCents` (`scoring.ts:430-454`) and `removeBlock:1369-1390` read the worn resale, so neglect of upkeep lowers both NAV and exit cash.
4. **Removal → successor field use.** `removeBlock` writes a bounded `fieldHistory` row `{cropId, yearIndex, diseasePressurePct}` (1391-1416); `orchardReplantSuccessorPressure` (`perennial-blocks.ts:819-846`) consumes it at `establishBlock:442-464` for any `orchard_replant` successor, including grape (`crop-quality.ts:1675`). This is a real cross-year couple, but the only disease value ever written is 0 because no live writer stamps disease (gap F3).
5. **Fruit lot → liens.** `sellPerennialFruitLot` calls `lienSaleGuard(state.programsState.applications, lot.id)` (1182-1185) and `removeBlock` calls it for the structure (1353-1368). But `donate` (community.ts:1420-1510) and `disposePerennialFruitLot` (1257-1318) do not; a pledged sound lot can be donated off the books and a pledged refused lot disposed without a release (gap F2).
6. **Refused lot → NAV leak.** A `sample` lot is unsellable (`FRUIT_REFUSED_GRADES` gate 1179-1181) yet retains positive `valueCents` in NAV (`scoring.ts:771-775`) until a 2,500¢ disposal (gap F6).

## Non-propagation (gaps)

- **No block-to-block disease spread.** `recordBlockDiseasePressure` has no caller; only replant succession consumes pressure, and the in-run value is always 0. The alert at `perennialBlockAlerts:1742-1760` is therefore unreachable in a fresh run.
- **No cross-block labour work-order coupling.** Care is synchronous owner-hour charging only; no shared equipment or crew is reserved, so one block's neglect cannot delay another's work order beyond the daily owner-hour cap.

## Regressions

- **Positive:** with a pledged lot, `sell_perennial_fruit` → `SALE_REQUIRES_LIEN_RELEASE`, lot and collateral intact; after `pay_off_lien`, one cash posting and the lot is consumed. A worn structure's resale is lower than establishment cost and removal salvage equals that worn resale (`salvageBasis:'structure-resale'`).
- **Negative:** donate a pledged sound grape lot → current `OK` and collateral silently destroyed (fix: call `lienSaleStatusForLot` in `donate` and `disposePerennialFruitLot`). Two standing grape blocks, one diseased by injected state: working the healthy block with shared equipment leaves its pressure unchanged (no in-season spread path).
