# Daily mass accrual and overflow charge

## Scope

`dailyManureKg` and `advanceManureStorageNight` must fill the store from real herd
state, and crossing capacity must post an overflow charge exactly once per trigger,
not indefinitely.

Prompt anchors: `lat.md/environmental-systems.md#Manure storage and valorization`,
`lat.md/finance.md#Night settlement`.

Source anchors:
- `src/farmbench/engine/manure-storage.ts:341` `registerManureFacility`
- `src/farmbench/engine/manure-storage.ts:525` `dailyManureKg`
- `src/farmbench/engine/manure-storage.ts:556` `advanceManureStorageNight`
- `src/farmbench/engine/manure-storage.ts:584` overflow trigger
- `src/farmbench/engine/finance-system.ts:184` Night-chain call

## Method

Fixed-seed engine probe (`probes/probe-pit-overflow.seed1.ts`, seed `"1"`).
Opening herd (60 layers) was scaled to 600 head and a 15 kg `pit` was registered,
exactly one day of measured generation. Eight days were advanced with `endPhase`
(4 phases per day), recording facility level, ledger, overflow marks, notices and
cash after each Night.

Dispatcher re-check (`probes/probe-invariants-dispatcher.seed1.ts`): `manage_manure
action=register` then three `advance_one_day` calls on the same 600-head / 15 kg
setup.

## Observed state changes

| completed day | daily generation | level kg | filled kg | clampLoss kg | overflow mark | overflow notice | extra cash vs baseline |
|---|---|---|---|---|---|---|---|
| 1 | 15 | 15 | 15 | 0 | none | none | 0 |
| 2 | 15 | 15 | 30 | 15 | `PIT-1` | `NOTICE-MANURE-OVERFLOW-0-2-PIT-1` | **−12,000c** (one fine) |
| 3 | 15 | 15 | 44 | 29 | `PIT-1` | same single notice | 0 |
| 4 | 15 | 15 | 59 | 44 | `PIT-1` | same single notice | 0 |
| 5–8 | 15 | 15 | +15/day | +15/day | `PIT-1` | same single notice | 0 |

- `dailyManureKg` measured 15 kg/day for 600 layers (0.025 kg/head/day).
- `advanceManureStorageNight` runs on the Night tick (`finance-system.ts:184`).
- `filledKg` counts gross generation, `clampLossKg` counts the overflow that was
  clamped and removed from the herd pool, and the conservation identity
  `filled − applied − hauled − windrowFeed − clampLoss == level` held every night.
- The overflow fine posts once through `pay(..., 'fines')` (`manure-storage.ts:587-593`)
  and the mark is stored in `extendedSystems.manureOverflowMarks`.
- While the mark is present, later Nights at capacity do **not** re-charge; the mark
  is cleared only when level falls to `capacity × (1 − 0.1)` freeboard
  (`manure-storage.ts:612-616`). Re-triggering after a drawdown below freeboard is
  therefore expected and is source-verified.
- Dispatcher path: `register` returned `OK`, status reported `daysToFull: 1` before
  fill, and after three `advance_one_day` calls the clock was day 4 morning with
  level 15/15 and exactly one `NOTICE-MANURE-OVERFLOW-0-2-PIT-1`.

## Rejection codes observed

- Duplicate facility registration: `ALREADY_CONTAINED`.
- Non-positive / unsafe-integer haul quantity: `VALIDATION_ERROR`.
- Haul above level: `INSUFFICIENT_INVENTORY`.
- Unknown facility: `NOT_FOUND`.

## Score effect

Overflow fine is a `fines` expense debit against `cash` credit, so cash and NAV
drop by 12,000c once per trigger (18,000c for a lagoon, 8,000c for a stockpile).

## Status

- Evidence class: `runtime-probed` (seed 1) + `source-verified`
- Outcome: **works as designed**; one economic observation is recorded in
  [findings-and-fixes.md](findings-and-fixes.md) (single charge per fill cycle, no
  ongoing penalty while permanently over capacity).
