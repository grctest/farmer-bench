# Causal-chain matrix — `oats`

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Plant Apr 1–15 on warm ground, timely harvest | Stand created (1100 GDD) | Normal quality | Rotation | Harvest history | None | Field status | Grain + straw lots | Ledger + NAV once | source-verified |
| Neglected | Never harvest | Mature stand, field occupied | Delay losses if harvested later | Blocks replant | Stand persists across year | Free terminate or late harvest | No oats unharvested alert | Late harvest allowed | No writedown on terminate | source-verified |
| Delayed | Wet Jul harvest | High moisture lot | Mould, shrink, grade decay | Co-stored lots | Lot risk index | Dry/aerate | Wet-bin alert | Feed-grade discount | `effectiveGradeForLot` | source-verified |
| Severe | Early frost at boot | Frost kill gate | Stand loss | Seedbank | Failed stand | Replant | Frost alert | Near-zero | Seed cost | source-verified (`agronomy.ts:1842-1856`) |
| Cross-entity | Nurse-crop companion (`oats_nurse`) | Competition factor 0.9 | N credit 20 kg/ha on termination | Main crop | Intercrop record | Terminate | Companion alert | No grain lot from companion | `intercropFactor` | source-verified (`intercropping.ts:64-70`) |
| Unit check | 2.5 bu/ac seed on odd acres | Fractional bushels | Plant rejected | n/a | n/a | Pass rounded `seedUnits` | `VALIDATION_ERROR` | n/a | Seed debit in bushels | source-verified (`registry-work-order-planting.ts:882-905`) |
| Year-boundary | Carry damage | No reset | No marker penalty | n/a | Stand/lots persist | Free terminate | None | Late harvest | No penalty | source-verified |
| Bypass | Relabel mouldy/low-test-weight lot | Grade truth read from lot | Same refusal | Every outlet | Lot condition | Dispose | Rejection code | No food-grade premium | Ticket | source-verified |

## Identity record

| Dimension | Value |
|---|---|
| Field id | opening field |
| `cropStand.cropId` | `oats` |
| Grain lot `cropId` | `oats` (32 lb/bu) |
| Straw lot | `straw-bedding` |
