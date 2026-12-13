# Stage 9 - Profit, invariants and repeatability

**Verdict: Partially functional.**
**Evidence class: source-verified arithmetic; no runtime probe was performed.**

## Question

Can a fixed-seed lagoon year be reconciled through facility cost, hauling, fees and fines against nutrients returned, and does a second season persist mass and due dates?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Facility cost | `capacityKg x 0.8` (`src/farmbench/engine/manure-storage.ts:317-339`); NAV `cost x condition` (`src/farmbench/engine/scoring-nav-helpers.ts:58-70`), condition worn 0.5/month (`finance/structure-wear-night.ts:42-48`). |
| Overflow fine | 18,000c per episode (`manure-storage.ts:89-93`, `:592-598`). |
| MMP fees | 25,000c initial + 15c/AU/yr (1,500-50,000) and a 25,000c construction-review fee at 1,000 AU (`manure-management.ts:17-25`, `:386-398`). |
| Haul economics | Freight by loads; sale at the catalog/provisional price (`manure-storage.ts:781-784`). |
| Nutrients returned | `calculateManureNutrients` into soil with the efficacy factor (`tools/registry/manure.ts`). |
| Invariants | Mass conservation and year-scaled haul caps (`state/manure-invariants.ts:322-350`); ledger/power invariants through `runTick`. |
| Year boundary | Facilities, ledger, marks, hauls and MMP stamps persist; the haul allowance is year-stamped. |
| Exact symbols | `registerManureFacility`, `advanceManureStorageNight`, `haulManure`, `applyFinishedCompost`, `mmpCadenceView`, `assertManureStorageMassConservation`. |

## Reconciliation (arithmetic example)

- Register a 20,000 kg lagoon: 16,000c out, NAV 16,000 at condition 100.
- Design capacity 800 AU: MMP required (> 500), construction review not required (< 1,000).
- Register a 25,000 kg lagoon: 20,000c, 1,000 AU -> construction review and 25,000c permit fee.
- Overflow: 18,000c once per episode.
- Haul and sell 20,000 kg: gross at the provisional 1.2c/kg minus freight.
- Net season = nutrient value + haul revenue - fines - fees - freight; no seed run is claimed.

## What holds

- Costs are published constants used once; mass is conserved; a second season is reachable.

## Gaps

- Ongoing overflow under-priced (MNP-LAG-02).
- Provider schema blocks core actions for a native caller (MNP-LAG-01).
- Economics not established: nutrients are not monetised and no seed was run.

## Finding links

MNP-LAG-01 (High), MNP-LAG-02 (Medium), MNP-LAG-03 (Medium).
