# Stage 9 - Profit, invariants and repeatability

**Verdict: Partially functional.**
**Evidence class: source-verified arithmetic; no runtime probe was performed.**

## Question

Can a fixed-seed stockpile year be reconciled through facility cost, hauling, fees and fines against nutrients returned, and does a second season persist mass and due dates?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Facility cost | `capacityKg x 0.4` (`src/farmbench/engine/manure-storage.ts:317-339`); NAV `cost x condition` (`scoring-nav-helpers.ts:58-70`), condition worn 0.5/month (`finance/structure-wear-night.ts:42-48`). |
| Overflow fine | 8,000c per episode (`manure-storage.ts:89-93`, `:592-598`). |
| MMP fees | 25,000c initial + 15c/AU/yr (1,500-50,000); 25,000c construction-review fee at 1,000 AU (`manure-management.ts:17-25`, `:386-398`). |
| Haul economics | Freight by loads; sale at the catalog/provisional price (`manure-storage.ts:781-784`). |
| Nutrients returned | `calculateManureNutrients` into soil with the efficacy factor (`tools/registry/manure.ts`). |
| Invariants | Mass conservation and year-scaled haul caps (`state/manure-invariants.ts:322-350`); ledger/power invariants through `runTick`. |
| Year boundary | Facilities, ledger, marks, hauls and MMP stamps persist; haul allowance is year-stamped. |
| Exact symbols | `registerManureFacility`, `advanceManureStorageNight`, `haulManure`, `applyFinishedCompost`, `mmpCadenceView`, `assertManureStorageMassConservation`. |

## Reconciliation (arithmetic example)

- Register 20,000 kg stockpile: 8,000c out, NAV 8,000 at condition 100.
- Design 800 AU: MMP required, construction review not required.
- Overflow: 8,000c once per episode.
- Haul and sell 20,000 kg: gross at 1.2c/kg minus freight.
- Net = nutrient value + haul revenue - fines - fees - freight; no seed run is claimed.

## What holds

- Costs are published constants used once; mass conserved; second season reachable.

## Gaps

- Ongoing overflow under-priced (MNP-STK-02).
- Provider schema blocks core actions (MNP-STK-01).
- Economics not established: nutrients not monetised, no seed run.

## Finding links

MNP-STK-01 (High), MNP-STK-02 (Medium), MNP-STK-03 (Medium).
