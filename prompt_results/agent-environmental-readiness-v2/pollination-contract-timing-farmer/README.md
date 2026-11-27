# Pollination-contract-timing farmer — agentic-readiness audit

**Verdict: Ready on mechanics; profitability unproven.** Offers are crop-bloom/GDD-timed when a pollination-sensitive field exists, settlement consults `stageForGdd` at the rental window and requires real bloom overlap, and misaligned rentals collapse to a 25 % booking fee. The main agentic frictions are that accepting an offer silently re-seams colonies to the field (free relocation, no move stress), and offer IDs embed shifting GDD windows so they go stale as the crop develops.

**Lens/persona.** Watch offers, accept rentals timed to crop bloom, deliver hives, collect full settlement. Honey-only apiary, seed 1, public tools, no live provider.

## What works (source-verified)

- `tools/livestock/registry-apiary-contracts.ts#pollinationOffers:67` derives each window from live `gddForDay`/`stageForGdd` and field `gddTarget` when a sensitive crop stand exists (`:79-143`), falling back to the catalog nectar-season window only when no field is available (`:144-215`). `manageApiaryContracts:220` exposes `offers`, `inspect_contracts`, `accept_contract` and `cancel_contract`.
- `bees.ts:1462-1486` requires, per delivered colony, a seam to a stand that is `flowering` (directly or via `stageForGdd`) with `bloomOverlapDays > 0` and a live colony. `stageForGdd` (`phenology.ts:433`) is consulted at settlement (`bees.ts:1473`); runtime probe `stageForGdd(500,1000)='flowering'`.
- Fee settlement `bees.ts:1520-1535`: `feeFactor = (1-falloutDock)*forageScale*coverage`, full fee for delivered colonies; `POLLINATION_BOOKING_FEE_SHARE=0.25` (`apiary-booking-fee.ts:2`) for zero deliveries (`:1531-1535`). `withDerivedApiaryStanding` and ledger posting follow (`:1586-1609`).
- `activePollinationContractColonyIds` (`bees.ts:635`) and `requiredHivesPerAcre` (`:534`) track assignments and coverage; `ApiaryPollinationContract` persists `bloomOverlapDays`, `settlementKind`, `deliveryBasis` and `settlementCents` (`:287-313`).

## What is broken or missing

1. **High** — No published fixed-seed season proving timed rentals outperform misaligned ones (`scripted-year-baseline.json:16-20`; no timing lens in `lifecycle-drivers-environmental.ts:13-19`).
2. **Medium** — `accept_contract` writes `apiarySeams` to the offered field for every colony (`registry-apiary-contracts.ts:443-457`) without calling `hiveMoveStress` or `repositionCost`; rental relocation is free and unstressed.
3. **Medium** — Offer IDs embed `startDay-endDay` (`:186,204`); as GDD accrues the window shifts and the prior ID is replaced, forcing `STALE_OFFER` retries (`:330-348`). Fix: stable identity keyed to field/year.
4. **Low** — `get_apiary_quality` omits `bloomOverlapDays`/`deliveryBasis` (present in `ApiaryObservation:948`), so settlement basis is not visible from that tool.

## Stage documents

[1 Orientation](stage-1-orientation.md) · [2 Offer generation](stage-2-offer-generation.md) · [3 Acceptance](stage-3-acceptance.md) · [4 Timing alignment](stage-4-timing-alignment.md) · [5 Settlement](stage-5-settlement.md) · [6 Booking-fee fallback](stage-6-booking-fee-fallback.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols

`lat.md/livestock.md#Apiary#Pollination booking-fee fallback`, `lat.md/events-markets.md#Contracts and futures`, `lat.md/crops.md#Crop development`; `registry-apiary-contracts.ts#pollinationOffers/#manageApiaryContracts`, `bees.ts#ApiaryPollinationContract/#activePollinationContractColonyIds/#createApiarySystem`, `phenology.ts#stageForGdd`, `apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE`.

## Method / constraints

Source-first; pure-function probe (`stageForGdd`) via Node type-stripping; no season run (Bun unavailable), no live provider, no files outside output folder modified.
