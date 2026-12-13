# Stage 10 - Resale, auction and NAV

Verdict: **Fully functional** (source-verified). Finding BS-02 (Medium).

## Claim under test

At condition 70 the barn resales for 2,500,000c and the shed for 2,000,000c, but disposal prices actual condition and damage. `resaleValueAtCondition`/`auctionRealisedGrossCents` are live callers of a sell action; price is source truth; cash and NAV post once; a storm-damaged or flooded structure is worth less; disposal removes the structure and stored equipment; `scoreFarmRun` counts both assets and clearances.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Condition pricing | `machinery.ts#resaleValueAtCondition` 541-552 -> `structureResaleValueAtCondition` 559-566 | source-verified |
| Sale | `sell_structure` (`structures.ts` 176+): gross 161-168, 3% + 15,000c settlement, caller prices ignored, lien guard, one balanced post, removal | source-verified |
| In-use guard | Refuses while a herd is housed or a machine sheltered (100-115); otherwise clears references (304-330) | source-verified |
| NAV | `scoring.ts#structureNavBasisCents` 454-461, `#structureWriteDownCents` 463-483, summed 826 | source-verified |
| Damaged worth less | Sale basis is condition-scaled; storm lowers condition | source-verified |
| Clearances | Herd `housingId` and machine `layUpStructureId` cleared on permitted sale | source-verified |

## BS-02 (Medium): opening NAV anchors exceed the cash realisation and do not track damage until a condition write

The barn and shed have no `fullResaleValueCents` stamp. NAV carries the persisted anchor (2,500,000c / 2,000,000c) while a same-day sale pays `anchor * 70/70 - 3% - 15,000` (2,410,000c / 1,925,000c). If storm damage lowers condition without a stamped basis, `structureWriteDownCents` still returns 0 while condition > 0 (463-483), so NAV stays at the anchor while the sale quote falls. A failed barn can therefore be booked at full value.

Fix: stamp the full-condition basis on opening structures or price NAV from `structureResaleValueAtCondition` net of settlement costs. Positive regression: opening NAV equals the net sale quote. Negative: a storm-damaged barn values below a sound one in both NAV and sale.

## Notes

- Disposal cannot orphan stored equipment or a herd: the sale guard and reference clearing cover both.
