# Pollination-contract-timing farmer — agentic-readiness audit (re-run vs current source)

**Verdict: Mostly ready, with proof/booking seams.** Offers follow real crop bloom windows, `stageForGdd` is consulted at settlement, full fee requires bloom overlap, and the 0.25 booking-fee fallback is applied on misalignment. Remaining gaps: no published fixed-seed timing counterfactual, contract acceptance relocates hives for free, offer IDs are non-stable as GDD accrues, and the settlement basis is absent from `get_apiary_quality`.

**Lens/persona.** Rental windows and actual crop flowering must align or settlement collapses to a booking fee. Honey-only apiary, `--seed 1`, public tools, no live provider. Crop fields in scope only as contract targets.

## Evidence legend
- **[S] source-verified** — direct read of current `src/` and non-test `lat.md/`.
- **[R] runtime-probed** — Node v26 type-stripping on current pure functions.
- **[C] committed-artifact** — baseline JSON as committed.

## What works ([S] unless noted)
- `nextPollinationOffer` (`registry-apiary-contracts.ts:66-214`) derives bloom windows from field stands using GDD-projected flowering, falling back to the catalog nectar season only when no fields exist.
- `ApiaryPollinationContract` and `activePollinationContractColonyIds` tracked in `bees.ts:287`, `:635-655`; settlement at `:1455-1570` fires on/after `endDay`.
- Timing alignment via `stageForGdd` (`phenology.ts:433`) consulted at settlement (`bees.ts:1467-1478`); full fee requires `bloomOverlapDays > 0` and live delivered colonies.
- Booking-fee fallback `POLLINATION_BOOKING_FEE_SHARE=0.25` (`apiary-booking-fee.ts`) applied when no colony delivers (`bees.ts:1530-1538`).

## What is broken or missing
1. **High** — No fixed-seed profitable rental-timing season published: [C] seeds 1–3 `profitable:false`; [S] `ENVIRONMENTAL_LENSES:13-19` has no timing lens.
2. **Medium** — Contract acceptance relocates hives for free: [S] `registry-apiary-contracts.ts:443-457` writes `apiarySeams.fieldId` for every rented colony without `hiveMoveStress` (`bees.ts:459`), `repositionCost` (`apiary-quality.ts:595`) or the stand-plan briefing used by `manageBeesPlace` (`registry-livestock-bees-actions.ts:58-194`).
3. **Medium** — Offer IDs change as GDD accrues: [S] `registry-apiary-contracts.ts:186,204` embed start/end day in `offerId`; shifting windows yield `STALE_OFFER` (`:330-348`) / `POLLINATION_WINDOW_ELAPSED` (`:369-383`).
4. **Low** — Settlement basis absent from `get_apiary_quality`: [S] `foundation.ts:609-663` lacks `bloomOverlapDays`/`deliveryBasis` carried in `ApiaryObservation:948+`.

## Stage documents
[1 Orientation](stage-1-orientation.md) · [2 Offer generation](stage-2-offer-generation.md) · [3 Acceptance](stage-3-acceptance.md) · [4 Timing alignment](stage-4-timing-alignment.md) · [5 Settlement](stage-5-settlement.md) · [6 Booking-fee fallback](stage-6-booking-fee-fallback.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols
`lat.md/livestock.md#Apiary`, `lat.md/events-markets.md`, `lat.md/crops.md`; `registry-apiary-contracts.ts#nextPollinationOffer`, `bees.ts#ApiaryPollinationContract`, `#activePollinationContractColonyIds`, `#createApiarySystem`, `#POLLINATION_BOOKING_FEE_SHARE`, `phenology.ts#stageForGdd`.

## Method / constraints
Design docs read first; every gap re-verified against current source. No live provider, no source/tests/config/`lat.md` modified, no golden artifacts touched.
