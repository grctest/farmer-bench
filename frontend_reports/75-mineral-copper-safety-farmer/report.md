# The mineral-and-copper-safety farmer

## Verdict

Playable with manual fallback - mineral, copper, condition and welfare tools all exist in the session surface, but Guided Farm has no mineral or copper actions and its feed shortcut cannot choose a lot or quantity, so balancing is a Manual task.

## Player loop

Assess mineral status, body condition and copper band; dose balanced minerals against real deficiencies; check copper risk before supplementing sheep or mixed species; honour copper withdrawal before any sale; watch condition and mortality; repeat through a second dosing cycle.

## Required actions

- Orientation: `assess_mineral_status`, `get_herd_status`, `get_welfare_report`, `track_condition`
- Dosing: `manage_livestock action=minerals` with `inventoryLotId`, `quantityKg`, mineral product, optional `clearDeficiencies`
- Deficiency evidence: `manage_livestock action=set_mineral_deficiencies` with `deficiencyFlags`
- Copper: `assess_copper_risk`, then `manage_livestock action=minerals`
- Feeding: `manage_livestock action=feed` (`inventoryLotId`, `quantityKg`, `components`, `moldRisk`)
- Sale gates: `sell_product`, `manage_livestock action=sell`, other outlets during withdrawal

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Mineral status assessment | No | Yes | Automated | No mineral panel or deficiency summary |
| Copper risk assessment | No | Yes | Automated | Risk text is inbox-only; no pre-dose warning |
| Body condition / trend | No | Yes | Automated | No BCS trend card |
| Welfare report | No | Yes | Automated | Not rendered outside the raw tool output |
| Dose minerals | No | Yes, with many optional fields | Automated | Inventory lot id is free text; no product or lot picker |
| Set deficiencies | No | Yes | Automated | `deficiencyFlags` is a comma-separated string; no published flag checklist |
| Feed a herd | Partial | Yes | Automated | Guided feed dialog renders no lot or quantity field |
| Withdrawal / sale gate | Partial | Yes | Automated | Only generic sell; no withdrawal badge or release path |

## Critical gaps

- The Guided catalog has no `assess_mineral_status`, `assess_copper_risk`, `track_condition`, `get_welfare_report` or mineral/deficiency action. Feed is the only relevant Guided chore, and it submits without a lot or quantity.
- `inventoryLotId` cannot be picked: `PlayScreen` builds entity options only for field, herd, work order, machine, worker, housing, crop and product ids, and `HoldingsCard` aggregates inventory by product. Lot ids exist only inside raw tool output.
- There is no pre-dose copper guard in the UI. `assess_copper_risk` is read-only and its result goes to the inbox; nothing blocks or confirms a dose that will poison sheep with cattle mineral.
- Deficiency flags are caller-supplied and there is no UI list of the published flags; a player must guess the accepted strings or read the schema description.
- Withdrawal after copper is invisible until a sale is rejected: no clock, no affected herds, no enabling action.
- Alerts in Guided Farm are text-only (`AlertsTab`), so a condition/mortality warning cannot open its enabling tool.
- No seed input in either human form; fixed-seed mineral trials cannot be repeated.
- The AI cockpit cannot be told to run this balancing policy.

## Recommended UX

- Add a Minerals & Copper card: deficiency flags, copper band, BCS trend, withdrawal clock, and Assess / Dose buttons.
- Build a Dose-minerals dialog: lot picker with product and kg available, kg input, clear-deficiency toggle, and a copper-risk banner that requires confirmation when the species/mineral combination is dangerous.
- Render `deficiencyFlags` as a checkbox list from the published set.
- Add lot-level inventory to `TurnContext` and a reusable lot picker.
- Show withdrawal badges on herd tiles and in every sale dialog.
- Route Guided alerts to their enabling actions.

## Priority

P1: mineral/copper Guided actions, lot picker and copper confirmation. P2: deficiency checklist and withdrawal badge. P3: BCS/welfare card and seed input.

## Acceptance script

1. Start a farm with sheep or mixed herds and mineral inventory.
2. From Manual, run `assess_mineral_status`; confirm reported deficiencies and inventory cover.
3. Run `assess_copper_risk`; record the band before dosing.
4. Stage `manage_livestock action=minerals` with a mineral lot and positive kg; submit and confirm the inventory debit.
5. Dose sheep with a cattle-mineral product; confirm the toxicity consequence or explicit warning, and the withdrawal.
6. Attempt a sale during withdrawal; confirm rejection names the release path. Advance until it clears and sell.
7. Repeat one dosing cycle. Record that steps 2-6 are unavailable in Guided Farm beyond generic feed.

## Core dependencies (out of scope)

- MN-01 remains open: the 100-head attribution cap yields different sale-gate outcomes by detail tier, and `applyCopperPoisoning` returns `capped` but the gate has no `attributionCapped` field.
- Copper toxicity thresholds, withdrawal days and mortality are engine rules.
- Mineral product catalog and accepted supplement ids come from core.
