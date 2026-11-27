# Pollination-contract-timing farmer — agentic-readiness audit (v2, original analysis)

**Verdict: Partially ready.**
**Core gap:** full-fee settlement now genuinely requires crop flowering, but offers generated on/after day 60 are tagged to the *next* crop year while their window is projected from the *current* stand, so a mid-season bloom cannot be rented and paid in the same year; no fixed-seed timing counterfactual is published.

**Lens:** rental windows must align with actual crop flowering or settlement collapses to a booking fee; pollination-target fields only (no full crop/marketing tech trees).

## Stage documents

1. [Orientation](stage-1-orientation.md) — `manage_bees offers`, `inspect_contracts`, `get_field_status`.
2. [Offer generation](stage-2-offer-generation.md) — `nextPollinationOffer`/`pollinationOffers`.
3. [Acceptance](stage-3-acceptance.md) — `ApiaryPollinationContract`, `activePollinationContractColonyIds`, `requiredHivesPerAcre`.
4. [Timing alignment](stage-4-timing-alignment.md) — rental window vs `stageForGdd` flowering.
5. [Settlement](stage-5-settlement.md) — `createApiarySystem` delivery settlement.
6. [Booking-fee fallback](stage-6-booking-fee-fallback.md) — `POLLINATION_BOOKING_FEE_SHARE`.
7. [Profit](stage-7-profit.md) — fixed-seed reward for timing.

## Key design docs and source symbols

- [[lat.md/livestock#Apiary]] — contracts, calibrated pollination fee band, effective hives, bloom windows.
- [[lat.md/events-markets#Contracts and futures]] — contract/market timing context.
- [[lat.md/crops#Crop development]] — `stageForGdd`, `predictedFloweringDayFor`, `get_field_status`.
- [[lat.md/tool-plumbing#Bees and apiary]] — contract tool routing.
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`, `#manageApiaryContracts`.
- `src/farmbench/engine/bees.ts#ApiaryPollinationContract`, `#activePollinationContractColonyIds`, `#createApiarySystem`.
- `src/farmbench/engine/phenology.ts#stageForGdd`, `#predictedFloweringDayFor`.
- `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE`.
- `src/farmbench/engine/calibrated-livestock.ts#calibratedPollinationFeeCentsPerHive`.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`.

## What works

- Offers, acceptance and inspection are routed through `manage_bees` (`tools/livestock/apiary.ts:12-42`) and mutate real contract/seam state (`registry-apiary-contracts.ts:178-317`).
- Offers are crop-bloom-timed from GDD projections when a pollination-sensitive stand exists, with a nectar-season-only fallback (`registry-apiary-contracts.ts:84-173`); fees use the calibrated midpoint with a seeded ±10% bid (`:75-83`).
- Settlement consults live flowering via `stageForGdd` and requires `bloomOverlapDays > 0` (`bees.ts:1294-1305`), so misaligned rentals no longer pay a full fee.
- Booking-fee fallback is applied at `POLLINATION_BOOKING_FEE_SHARE = 0.25` (`apiary-booking-fee.ts:1`, `bees.ts:1342-1346`), with a `settlementNote`.
- Colonies are branded onto the contracted field at acceptance (`registry-apiary-contracts.ts:290-304`), so delivery can be attributed.

## What is broken / missing

- Offer `yearIndex` is chosen from the current day vs nectar-season start (`registry-apiary-contracts.ts:51-59`) while the bloom window is projected from the current stand (`:84-143`); settlement filters on `contract.yearIndex === completedClock.yearIndex` (`bees.ts:1281-1284`). Mid-season offers therefore cannot pay for the bloom they were projected from.
- The prompt's `nextPollinationOffer` symbol no longer exists (private `pollinationOffers`); no tool exposes predicted bloom overlap before acceptance.
- No fixed-seed contract-timing driver/counterfactual; the reference-year mechanic scenarios contain no pollination case.

Full severity-ranked findings: [findings-and-fixes.md](findings-and-fixes.md).
