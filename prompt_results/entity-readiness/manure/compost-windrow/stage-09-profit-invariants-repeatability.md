# Stage 9 - Profit, invariants and repeatability

**Verdict: Partially functional.**
**Evidence class: source-verified arithmetic; no runtime probe was performed.**

## Question

Can a fixed-seed compost year be reconciled through facility cost, hauling, fees and fines against nutrients returned, and does a second season preserve mass balance and due dates?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Host facility cost | `capacityKg x 0.4/0.8/1.2` by kind (`manure-storage.ts:317-339`); NAV `cost x condition`. |
| Feedstock | Drawn from the host facility (`:897-906`); finished 55%, lost 45% (`:920-921`). |
| Labour | Turns 1.5 h each + cure 2 h, paid at `COMPOST_LABOUR_CENTS_PER_HOUR` at cure (`:652-667`). |
| Application | `applySoilAmendment('compost')` price/window plus gated nutrients (`:1005-1128`). |
| Invariants | Mass conservation; windrow feedstock reconciliation (`state/manure-invariants.ts:322-360`). |
| Year boundary | Windrows age by absolute day across years; host facility and ledger persist. |
| Exact symbols | `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `assertManureStorageMassConservation`. |

## Reconciliation (arithmetic example, 1,000 kg feedstock)

- Feedstock 1,000 kg -> finished 550 kg, lost 450 kg.
- Turns: 3 x 1.5 h = 4.5 h; cure 2 h; total 6.5 h x loaded wage = labour cents at cure.
- Application: amendment cost for the field acres plus N/P/K from 550 kg scaled by efficacy.
- Nutrient value is not monetised, so the net is not a profit figure.

## What holds

- Mass is conserved and reconciled.
- Labour and amendment costs are published and once-only in their own paths.
- A second season is reachable (windrows age across the year, records persist).

## Gaps

- Turn labour is deferred/double-counted (MNP-CMP-02).
- The provider schema blocks the actions (MNP-CMP-01).
- Economics are not established: no seed run, and nutrient return is not valued.

## Finding links

MNP-CMP-01 (High), MNP-CMP-02 (Medium).
