# Stage 9 - Profit, invariants and repeatability

**Verdict: Partially functional.**
**Evidence class: source-verified arithmetic; no runtime probe was performed.**

## Question

Can a fixed-seed pit year be reconciled through facility cost, hauling, compliance fees and fines against nutrients returned to fields, and does a second season persist mass and due dates?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Facility cost | `capacityKg x 1.2` cents (`manure-storage.ts:317-339`); NAV at `cost x condition` (`scoring-nav-helpers.ts:58-70`). |
| Condition | Monthly wear 0.5 points from `structuresWearNight` (`src/farmbench/engine/finance/structure-wear-night.ts:42-48`). |
| Overflow fine | 12,000c per episode (`manure-storage.ts:89-93`, `:592-598`). |
| MMP fees | 25,000c initial + 15c/AU/yr (min 1,500, max 50,000) (`manure-management.ts:17-25`). |
| Haul economics | `freightCostCents(distanceKm, loads)`, sale at catalog price (provisional 1.2c/kg), `MANURE_KG_PER_LOAD` from truck payload (`manure-storage.ts:112-114`, `:781-784`). |
| Nutrients returned | `calculateManureNutrients` into soil via `applyNutrients` with the efficacy factor (`registry/manure.ts`). |
| Invariants | Mass conservation (`manure-invariants.ts:322-350`); collection caps including hauls <= 24 x (year+1); MMP filing fields; power/ledger invariants through `runTick`. |
| Year boundary | Facilities, mass ledger, marks, hauls and MMP stamps persist; a new year resets the haul allowance by year stamp. |
| Exact symbols | `registerManureFacility`, `advanceManureStorageNight`, `haulManure`, `applyFinishedCompost`, `mmpCadenceView`, `assertManureStorageMassConservation`. |

## Reconciliation (arithmetic example)

- Register a 10,000 kg pit: 12,000c out, NAV 12,000c at condition 100.
- A full pit overflow: 12,000c fine once; excess kg destroyed.
- Haul 10,000 kg and sell: gross 12,000c at the provisional price, minus freight.
- MMP at 500+ AU: 25,000c initial, then 1,500-50,000c/yr.
- Net of a season = nutrients returned + haul revenue - fines - fees - freight; no seed run is claimed.

## What holds

- Every cost is a published constant used once.
- Mass is conserved and the collection is capped across years.
- A second season is reachable: records persist and year-scoped caps reset.

## Gaps

- Ongoing overflow is under-priced (MNP-PIT-02), so the economic comparison is misleading after the first fine.
- The provider schema blocks the core actions for a native caller (MNP-PIT-01), so a fixed-seed operational loop cannot be fully expressed through the advertised surface.
- Economics are not established: nutrient value is not monetised and no seed was run.

## Finding links

MNP-PIT-01 (High), MNP-PIT-02 (Medium), MNP-PIT-03 (Medium).
