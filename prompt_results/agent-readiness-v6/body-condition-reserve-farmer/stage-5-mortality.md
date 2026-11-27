# Stage 5: Mortality — body-condition-reserve-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Shortage mortality from Night sufficiency through head loss, movement records, cash/asset value and sale eligibility; timely top-ups averting it.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Mortality helper | `dailyMortality` derives a per-head loss from sufficiency/tiers | source-verified |
| Night caller | `settleMortality` and `advanceHerdForTick` apply head loss on Night ticks | source-verified |
| Movement records | `appendHerdMovement` stamps dated losses | source-verified |
| Value | `livestockNavValueCents` rescales herd value by surviving head/health/condition | source-verified |
| Sale eligibility | Livestock sale gates use persisted herd state | source-verified |
| Recovery | Top-ups change sufficiency on the next tick and avert later mortality | source-verified |
| Ledger / NAV | Head loss changes NAV once through the herd bucket | source-verified |
| Invariants | `assertLivestock` bounds head/health | source-verified |

## Positive path

A timed feed/water top-up before a freeze keeps sufficiency above the mortality threshold and avoids head loss.

## Negative / guard path

An unattended herd loses head at Night with a movement record and lower NAV. No new defect found here.

## Exact source citations

- src/farmbench/engine/livestock-reserves.ts#dailyMortality#conditionDrift
- src/farmbench/engine/livestock-tick-helpers.ts#settleMortality#herdSufficiency
- src/farmbench/engine/livestock-tick.ts#advanceHerdForTick
- src/farmbench/engine/livestock.ts#updateLivestock
- src/farmbench/engine/zone-observability.ts#livestockNavValueCents

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
