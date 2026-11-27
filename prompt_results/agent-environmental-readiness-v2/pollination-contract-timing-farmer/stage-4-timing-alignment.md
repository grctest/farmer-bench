# Stage 4 — Timing alignment

**Prompt requirement:** can the agent tell whether the rental window overlaps actual crop flowering via `stageForGdd`?

## What works

- The live engine does consult flowering at delivery time. At settlement, a colony delivers only if its branded field has a `cropStand` that is `flowering` **or** `stageForGdd(stand.gddAccrued, stand.gddTarget) === 'flowering'`, and `contract.bloomOverlapDays > 0` (`src/farmbench/engine/bees.ts:1288-1312`; `stageForGdd` at `src/farmbench/engine/phenology.ts:277-291`). A vegetative stand pays no delivery fee.
- Overlap is accumulated daily while a contract is accepted and the day is inside its window: for each contracted colony, its seam's field must be in `floweringFieldIds`, which is computed from `stand.stage === 'flowering' || stageForGdd(...) === 'flowering'` (`bees.ts:751-766,1176-1196`).
- The resulting `bloomOverlapDays` is persisted on the contract and surfaced in `ApiaryObservation` (`observe-views.ts:1503-1510`) and in the settlement `deliveryBasis` string (`bees.ts:1367-1379`). This is the agent's post-hoc alignment readout.
- `get_field_status` publishes `predictedFloweringDayFor` (`phenology.ts:12-33`; [[lat.md/crops#Crop development]]), and offers project GDD-based windows using the same 0.5–0.7 flowering fraction (`registry-apiary-contracts.ts:98-121`), so design-level alignment exists.

## What is broken / missing for an AI agent

- **Pre-acceptance alignment is not computable from a single tool output.** The offer's window and the field's `predictedFloweringDay` are separate reads; the agent must translate day-of-year ↔ year-index itself. Combined with the year-tagging defect (stage 2), a "crop in bloom" offer can still be misaligned in settlement terms.
- `bloomOverlapDays` is only accumulated when `day` is inside `contract.startDay..endDay` **and** `contract.yearIndex` matches the current year (`bees.ts:1176-1184`). A contract tagged to next year accrues no overlap this year even while the crop is physically flowering.
- `fieldWeather`/drought/smoke can suppress forage without changing the flowering stage; the `forageScale` floor of 0.4 (`bees.ts:1334`) means an aligned contract can still pay only ~40% fee, but the offer does not forecast that risk.

## How to fix

1. Emit `bloomOverlapEstimateDays` and `alignment: 'aligned' | 'misaligned'` on each offer using the same `stageForGdd` window and year index as settlement.
2. Accumulate `bloomOverlapDays` against physical flowering whenever an accepted contract's colony is on a field, regardless of year-index bookkeeping, and let settlement use that evidence.
3. Include `forageScale` in the offer's risk text so the agent sees the full-fee ceiling.
