# Gate 4 — Propagating (cherry)

Verdict: **Partial.** Real coupling exists to NAV, owner hours, field history and the fruit lot; the
disease spread path has no live writer and no in-season carrier. Evidence: source-verified; no
runtime probe.

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365/730 days.
Runtime **not re-probed**.

## Trace tuple

| Required item | Cherry block evidence |
|---|---|
| Public tool/action and schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `remove_perennial_block`, `sell_perennial_fruit`, plus any owner-hour tool |
| Registration/availability predicate | Registry entries with no availability gate; `M/A/E` |
| Handler | `perennialBlockToolEntries` |
| Engine mutation | `establishBlock`, `applyBlockWork`, `harvestBlock`, `removeBlock` |
| Scheduler/Night caller | Agronomy Night pass for frost injury; Night owner-wellbeing reset of `workedHoursToday` (`labor-system.ts:400-425`) |
| Persisted state | structure `PERENNIAL-<fieldId>`, `extendedSystems.wellbeing.workedHoursToday`, `fieldHistory` row, fruit lot |
| Observation/alert | NAV breakdown (structures), `get_action_capacity` owner hours, successor establishment data, lot status |
| Recovery action | Repair structure / prune / remove / sell |
| Buyer/disposal gate | Sale grade+lien; removal lien on structure id |
| Ledger/NAV settlement | `computeNav` structures bucket + condition adjustment; cash postings |
| Exact source symbol | `structureNavBasisCents` (`scoring.ts:431-437`), `structureWriteDownCents` 440-458; `perennialCapacityGate` (`tools/registry/perennial-blocks.ts:42-64`); `orchardReplantSuccessorPressure` (`perennial-blocks.ts:819-846`) |
| Evidence class | source-verified |

## Propagating paths (real)

1. **Block → NAV structure.** `establishBlock` appends `PERENNIAL-<fieldId>` with resale value
   (`perennial-blocks.ts:480-494`). `computeNav` prices structures from `fullResaleValueCents` when
   stamped and adds one condition write-down (`scoring.ts:431-458, 790-796`). Nightly structure wear
   every 30th day lowers condition by 0.5 and rewrites resale from the stable basis
   (`finance/structure-wear-night.ts:15-53` → `machinery.ts:540-552`). Forced-liquidation prices
   structures at a 0.5 haircut (`scoring.ts:1057`). Removing the block discharges the structure once
   at its worn resale basis (`perennial-blocks.ts:1369-1390, 1443-1445`).
2. **Care → shared owner-hour cap.** `PERENNIAL_OWNER_HOURS = {establish 4, prune 2, thin 2, harvest 3,
   remove 2}` (`tools/registry/perennial-blocks.ts:31-33`). `perennialCapacityGate` refuses when
   `workedHoursToday + hours > OWNER_OPERATOR_BANDS.maxHoursPerDay` with `OWNER_HOURS_EXCEEDED` and
   `enablingTool: end_day` (`:42-64`), and `chargePerennialHours` debits the same seam (`:67-87`).
   The seam is shared with other owner-hour actions and reset at Night, so one day's heavy work
   blocks the next care action. It is enforced only when `extendedSystems.wellbeing` exists; the
   standard opening has it (`scenario.ts:801-809`), so the cap is live.
3. **Removal → field history → successor.** `removeBlock` appends
   `{cropId, yearIndex, yieldPerAcre: 0, diseasePressurePct}` to the four-season `fieldHistory`
   (`perennial-blocks.ts:1402-1410`). `orchardReplantSuccessorPressure` reads that row at the next
   establishment of any `orchard_replant` host (cherry/apple/peach/grape/strawberry share the group,
   `crop-quality.ts:1652-1677`) and scales `rotationPathogenPressure` by the worst recorded disease
   (`:819-846`, called at `establishBlock:442-445`). With disease always zero (below) the successor
   pressure is exactly neutral.
4. **Harvest → inventory lot → cash.** One lot per field-year (`FRUIT-<fieldId>-<year>`), sold only
   by `sellPerennialFruitLot` at book value; the same value sits in the inventory NAV bucket until
   sold, then in cash.
5. **Frost injury → harvest factor → biennial history.** The injury lowers the recorded quality
   score, which becomes the last entry the next bearing year's biennial test reads
   (`perennialBlockFactor:1497-1505`).

## Spread gap (disease)

`ROTATION_PATHOGEN_HOST_GROUPS.cherry = 'orchard_replant'` exists, but the only writer of nonzero
`diseasePressurePct` would be `recordBlockDiseasePressure` (`perennial-blocks.ts:790-812`) and it has
**no caller**; `orchardReplantSuccessorPressure` can only read disease that was itself written by an
earlier establishment from history. On a clean opening no seed exists, so every block's disease stays
0, `blockStandHealth01 = 1`, `perennialBlockHealthFactor = 1`, and the `perennial:disease` alert never
fires. There is no in-season spread path (shared equipment, adjacency, irrigation water) and no
stand-loss state. Finding C2.
