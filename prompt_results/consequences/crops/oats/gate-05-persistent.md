# Gate 5 — Persistent

Verdict: **Partially functional.** Failed stands, seedbank, compaction, soil N,
lot condition and debts survive tick/phase/year rollover; an unharvested oats
stand leaves **no** persisted carryover marker (F1).

Run identity: seed `1`, ruleset `standard`, canonical opening (`F-001`, 40 ac,
two zones), observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon and
730-day rollover assertions. Evidence `source-verified`.

## Trace tuple

| Field | Chain |
|---|---|
| Public tool/action and schema | `advance_one_day`, `end_phase`, `end_day`, `plant_field`, `terminate_crop`, `harvest_field`, `repay_loan`/ledger tools. |
| Registration and availability predicate | `TOOL_REGISTRY` `*` for time advance; `plant_field` `*`; `terminate_crop` `*`. |
| Handler | `runTick` / time-advance handlers; `createPlantingWorkOrder`; `terminate_crop`. |
| Engine mutation | `advanceFieldCrop` (day 365 Night) backfills `fieldHistory` for a standing crop via `writeCarryOverFieldMarker(field, stand.cropId, year)` → `withUnharvestedCarryoverMarker` → **early return for oats** (`UNHARVESTED_HISTORY_MARKERS` only `pumpkin`/`dry_bean`). Non-harvested stands keep `cropStand` at year rollover; `field.compaction`, `field.weedSeedbank`, `soil.nitrogenKgHa`, `field.fieldHistory` survive; lots keep moisture/grade/wet clocks; ledger/receivables persist. |
| Scheduler / Night caller | `runTick` → `agronomy` day-365 Night; `market-system.ts` Night; `scheduler/carry-over.ts`. |
| Persisted state | `field.cropStand`, `field.fieldHistory`, `field.compaction`, `field.weedSeedbank`, `soil.nitrogenKgHa`, `inventory` lots, `ledger`, `finance`. |
| Observation / alert | `field:unharvested:<field>:<crop>` loop reads `carryMarkers.unharvested` — **only pumpkin/dry_bean** (so no oats alert). `crop:standing_shatter` persists; `get_field_status` shows the stale stand. |
| Recovery action | `harvest_field` (late), `terminate_crop`, `plant_field {replant:true}`. |
| Buyer / disposal gate | Lot-based only; no phantom lot is minted from a standing or nurse stand. |
| Ledger / NAV settlement | `computeNav` values the standing crop via `growingCropValueCents`; no phantom cash; year rollover preserves balances. |
| Exact source symbol | `scheduler/carry-over.ts#writeCarryOverFieldMarker`; `field-history.ts#UNHARVESTED_HISTORY_MARKERS`, `#withUnharvestedCarryoverMarker`, `#unharvestedHistoryMarkers`, `#unharvestedCarryoverFitnessFactor`; `crop-completion.ts#advanceFieldCrop`; `observe-alerts.ts` unharvested loop. |
| Evidence class | `source-verified`. |

## Persistence receipts

- **Failed stand:** `cropStand.stage='failed'` persists until replant or
  termination; `deathCause` remains.
- **Seedbank / compaction / soil N:** mutated by `advanceWeedSeedbank`,
  `compactionAfterPass`, `dailyDenitrificationLossKgHa` and persist across
  year boundaries (no reset path in source).
- **Grain / straw lots:** `inventory` retains moisture, test weight, grade,
  `wetHoldingHours`, `storageQuality`, `valueCents`; night aging continues
  across the boundary.
- **Debts / receivables:** ledger + finance state are in the worked state and
  re-serialised; `assertStateInvariants` runs after each tick.
- **Year boundary (day 365):** `advanceFieldCrop` keeps the stand and writes a
  no-yield history row **only** for crops in `UNHARVESTED_HISTORY_MARKERS`;
  oats is absent → F1.

## Coverage caveats

- Could not assert a 730-day no-heal guarantee for oats because F1 leaves no
  row; the rest of the boundary behaviour is source-verified.
- Seeds `2`/`3` and `realism_v1` rollover were not probed.
