# Stage 10 - Resale, auction and NAV

Verdict: **Fully functional** (source-verified). Finding FS-03 (Medium).

## Claim under test

At condition 80 the tank resales for 300,000c and at condition 70 the water system for 500,000c, but disposal prices actual condition. `resaleValueAtCondition`/`auctionRealisedGrossCents` are live callers of a sell action; price is source truth; cash and NAV post once; a damaged/flooded utility is worth less; disposal removes the asset and remaining fuel/water inventory; `scoreFarmRun` counts both assets.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Condition pricing | `machinery.ts#resaleValueAtCondition` 541-552 -> `structureResaleValueAtCondition` 559-566 | source-verified |
| Sale | `sell_structure` (`structures.ts` 176+): gross 161-168, 3% + 15,000c settlement, caller prices ignored, one balanced post, removal | source-verified |
| Occupancy guard | Refuses if inventory is stored (including diesel), a herd is housed, a machine is sheltered, or a diesel delivery is in transit (76-140) | source-verified |
| NAV | `scoring.ts#structureNavBasisCents` 454-461, `#structureWriteDownCents` 463-483, summed 826 | source-verified |
| Damaged worth less | Sale quote is condition-scaled | source-verified |

## FS-03 (Medium): opening NAV anchors exceed the cash realisation and ignore damage until a write

Neither utility has a `fullResaleValueCents` stamp. NAV carries 300,000c / 500,000c while a same-day sale nets 276,000c / 470,000c (3% + 15,000c). After storm damage without a stamped basis, `structureWriteDownCents` stays 0 while condition > 0, so NAV remains at the anchor while the sale quote falls.

Fix: stamp the full-condition basis at opening or price NAV from the condition-scaled disposal basis net of settlement. Positive regression: opening NAV equals the net sale quote. Negative: a storm-damaged tank values below a sound one in both views.

## Notes

- Disposal is blocked while fuel remains, so a sale cannot orphan diesel inventory (this is the guard that makes FS-01's post-sale delivery the only orphan path).
