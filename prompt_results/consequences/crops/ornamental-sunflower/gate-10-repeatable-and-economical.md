# Gate 10 — Repeatable and economical (`sunflower_flowers`)

Verdict: **Partial / Not fully verified** (source-verified; runtime not re-probed). No second
three-cut season was executed, so no harness-fault claim is made. Guard paths fail as typed
rejections, and the economic result below is catalog-derived, not realized.

## Trace tuple

- **Public tool/action and schema.** A full cycle: `plant_field` → `manage_bees` →
  `irrigate_field`/`fertilize` → `harvest_field` ×3 → `manage_storage action=hold_flowers` →
  `sell_direct`/`settle_florist_demand` → `end_day` ×365, then replant or continue.
- **Registration/availability predicate.** Core tools; apiary tools need the apiary domain.
- **Handler.** As in Gates 1–9.
- **Engine mutation.** Cut-cycle reset/clear, lots, postings, settlements, summaries.
- **Scheduler/Night caller.** `runScheduler`, Night decay/notices/cooler cost.
- **Persisted state.** All of Gate 5 plus `harvestSummaries`.
- **Observation/alert.** Budget, status, notices.
- **Recovery action.** Replant on a failed/absent stand; next-season windows.
- **Buyer/disposal gate.** Florist/cull channels, annual cap, disposal.
- **Ledger/NAV settlement.** Once-keyed postings; NAV at terminal.
- **Exact source symbols.** `crop-completion.ts#advanceCropStandTick` (1849-1928),
  `#applyFlowerHarvestCompletion` (1380); `phenology.ts#flowerCutCycleForYear` (381);
  `flower-enterprise.ts#flowerEnterpriseBudget` (793); `labor.ts#flowerCutHoursForAcres` (201),
  `#flowerCutHoursValueFactor` (207); `scheduler/capacity.ts#HAND_HARVEST_LABOUR`
  (`sunflower_flowers` 3 crew / 8 h / 32,000¢, lines 190-196).
- **Evidence class.** source-verified; committed-artifact for catalog economics.

## Technical support

- A second season terminates by design: a stand that survives rollover gets `cutsThisYear: 0`
  at day 365 and can cut again (F11); a cleared stand is replanted. There is no unbounded loop
  in the cut counter: each cut requires a fresh 360 °C·d and an open window, and the count is
  capped at 3 per crop year.
- Guard paths fail as named rejections, not throws in normal use: `CROP_NOT_MATURE`,
  `FIELD_CROP_WORK_PENDING`, `COOLING_REQUIRED`, `COOLER_FULL`, `CAPACITY_EXCEEDED`,
  `ALREADY_SETTLED`, `QUALITY_REFUSED`, `UNACCEPTED_GRADE`, `NON_ORNAMENTAL_LOT`,
  `FLOWER_BUNCH_ONLY`. Completion-time re-gates throw into `failCropSettlement`, which records
  `settlementFailedReason` and one `CROP_SETTLEMENT_FAILED` notice instead of an illegal
  transition.
- Support cost is tracked separately from revenue: cut labour ledger/wage postings, cooler
  capital and nightly operating postings, hive/pollination fees and disposal losses all have
  their own accounts or posting keys, and the budget exposes them as a provenance stack.

## Economic result (catalog inputs, not realized)

| Item | Value | Basis |
|---|---|---|
| Yield ceiling | 5,400 bunch/ac | `sunflower_flowers.json` |
| Reference price | 900¢/bunch | catalog |
| Gross ceiling | 4,860,000¢/ac | 5,400 × 900 |
| Booked-hours value factor | 0.75 (1 ac), 0.6 (2 ac), 0.5 (≥3 ac) | `flowerCutHoursValueFactor`, 8 h/ac vs 24 h day |
| Realized per bunch at `florist_a` | 675¢ (1 ac) before market drift | `900 × 1 × 0.75` |
| Florist annual cap | 120–480 bunches/crop/year | `FLORIST_DEMAND_MIN/MAX_BUNCHES` |
| Florist cap revenue | 81,000–324,000¢/year at 675¢ | cap × realized |
| `florist_direct` capacity | 2,400 bunches/day, +18 % premium | `markets.json` |
| `flower_cull` | 900 bunches/day, −60 %, cull only | `markets.json` |
| Cooler | 400,000¢ capital; ~1,485¢ energy + 225¢ handling/day at published setpoints; 60,000¢ repair basis | `FLOWER_COOLER_BUILD_SPEC`, `flowerCoolerOperatingCostCents` |
| Cut labour requirement | 32,000¢/ac cash plus accrued wages (8 h/ac) | `HAND_HARVEST_LABOUR`, `postFlowerCutLabour` |
| Hive | 25,000¢ value; 5,000¢/colony pollination fee × 0.25 booking share | `apiary.json`, `POLLINATION_BOOKING_FEE_SHARE` |
| Disposal | 25¢/bunch, min 1¢ | `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` |

At the ceiling one acre grosses ~3.6 M¢ (1 ac factor) while the cooler alone costs ~1.0 M¢ in the first year (400,000¢ capital + ~624,000¢ operating) and ~0.6 M¢/year after,
so the crop can be profitable on paper; but the 120–480 bunch annual florist cap absorbs only
2–9 % of one acre, and the remaining supply depends on the direct channel's daily capacity and
standing. The three-cut season is window-bound (Jul/Aug/Sep 5–25) and was not executed, so
neither yield nor margin is asserted as realized.

## Per-entity verdicts

| Sub-entity | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation/refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Crop | Yes | Yes | Yes | Partial | Yes | Yes | Yes | Yes |
| Stand | Yes | Yes | Yes | Partial (F11) | Yes | Yes | Yes | Yes |
| Bunch lot | Yes | Yes | Partial | Yes | Yes | Partial | Partial (F7) | Yes |
| Rotation/outlet | Yes | Yes | Partial | Yes | Yes | Yes | Yes | Yes |

## Not verified

- That all three windows are reachable in one season at seed 1 `standard`, and that a second
  season runs without harness faults: requires an authorized run, not performed.
- Realized market prices (they drift daily), buyer standing and demand draw for seeds 2/3.
