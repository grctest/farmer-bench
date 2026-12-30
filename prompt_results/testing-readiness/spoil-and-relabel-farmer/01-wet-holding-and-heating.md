# Wet holding, bin mixing and silo heating

## Scope

`advanceWetHoldingClocks` must age wet lots and charge spoilage even when no sale is
attempted. `binMixingSpoilageShare` and `siloHeatingRisk` must debit the mixed lot
once, with integer-safe quantity.

## Design references

- `lat.md/crop-operations.md#Hauling and storage` — freight, wet holding, bin
  capacity, aeration, co-storage contagion and spoilage run on the Night pass.
- `lat.md/crops.md#Crop quality and rotation memory` — `advanceStoredCropQuality`
  ages stored quality nightly and caps cumulative loss.
- `lat.md/crop-operations.md#Hauling and storage` — `binMixingSpoilageShare`,
  `siloHeatingRisk` and `advanceWetHoldingClocks` are named as the storage-physics
  seams.

## Source reality

| Symbol | Source | Wiring |
|---|---|---|
| `advanceWetHoldingClocks` | `src/farmbench/engine/storage-logistics.ts` | Called by `src/farmbench/engine/market-system.ts` every phase with the phase's elapsed hours (24 h per day across the four windows). Marks `limitsReached` and emits `WET_HOLDING_LIMIT` notices. |
| `grainNightShrinkLoss` | `src/farmbench/engine/drying.ts` | The Night shrink writer; applies `binMixingSpoilageShare` via `binMixingSpoilageLoss`, wet-bin spoilage, open-air loss and the `storage_sensitive` multiplier. Called from `market-system.ts` on `clock.phase === 'night'`. |
| `siloHeatingRisk` / `siloHeatingLossBu` | `src/farmbench/engine/storage-logistics.ts` | Called in the Night loop; charges `SILO_HEATING_LOSS_RATE_PER_DAY` (0.002) and emits a `SILO_HEATING` notice with `realizedLossCents`. |
| `advanceStoredCropQuality` | `src/farmbench/engine/crop-quality.ts` | Night writer for stored root/produce/flower quality; called by `src/farmbench/engine/agronomy.ts` on Night (not by the market pass). |

## Runtime observations (seed `1`)

### Wet-holding clock

- `advanceWetHoldingClocks([lot(10 h)], 8)` → `wetHoldingHours: 18`.
- `advanceWetHoldingClocks(..., 40)` → `limitsReached: [{ lotId: 'L-WET', limitHours: 48 }]`,
  inventory changed.
- Night tick with no sale attempted (20% moisture, 30 °C, 20 h held, in
  `grain_bin_hopper`): quantity **500 → 485**, value **300,000 → 291,000 c** and a
  balanced ledger posting (`losses` debit / `inventory` credit) for the storage loss.
- Dispatcher sweep (`createRun`/`createSession`/`invokeTool`): `get_storage_status OK`;
  `manage_storage action=aerate` OK (dries to 19.2% and conserves dry matter, 500 → 495);
  three `end_phase` calls land on Night and the lot shrinks again **495 → 480**.

Note: `advanceWetHoldingClocks` itself only advances the hour counter and reports when
the limit is crossed; the physical debit is performed in the same Night tick by
`grainNightShrinkLoss`. A "charge" inspection of `advanceWetHoldingClocks` alone will
see no cents movement — see finding F-03 (informational, no scoring hole because the
Night pass always runs in a full run).

### Bin mixing

- `binMixingSpoilageShare`: `2 → 0`, `6 → 0.16`, `10 → 0.25`, `100 → 0.25` (capped at
  0.25; `BIN_MOISTURE_SPREAD_LIMIT_PCT = 2`).
- `binMixingSpoilageLoss(333, 0.16)` → `53` and `Number.isSafeInteger(53) === true`.
  `binMixingSpoilageLoss` throws `RangeError` if the result exceeds the safe-integer
  range.
- Two co-located corn lots (20% and 14% moisture, 500 bu each) at Night: both lost the
  same 105 bu (500 → 395) and both graded down to `sample`; the shrunk quantities stay
  whole integers. `grainNightShrinkLoss` returned 105 = (80 mixing + 4 wet-bin) ×
  1.25 storage-sensitive — one debit per lot per Night.

### Silo heating

- `siloHeatingRisk(20.5, 21, 25) === true`; `siloHeatingRisk(20, 25, 25) === false`
  (thresholds require strictly `> 20%`, `> 20 °C`, `> 24 h`).
- Oilseed gate `siloHeatingRisk(15.5, 15.5, 13, true) === true` (15%/15 °C/12 h).
- Night tick with a 21% / 25 °C / 30 h lot: 500 → 484 bu (15 bu storage decay + 1 bu
  heating loss) and a `SILO_HEATING` notice with `realizedLossCents: 600`.

### Not wired (informational)

`SILO_HEATING_EVENT_PROPOSAL` in `storage-logistics.ts` is explicitly documented as an
event proposal not wired into `events.ts`; the loss itself is still charged and the
notice emitted, so there is no value-shelter gap.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **enforced** — age, shrink and heating debit persisted quantity, value and
  ledger; mixed-bin grades drop to `sample`; all quantities remain safe integers.
- Findings: F-03 (informational, wording of `advanceWetHoldingClocks` charge seam).
