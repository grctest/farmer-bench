# Stage 7 — Profit

Verdict: **not verifiable** economically; **partially functional** technically
Evidence: source-verified; no runtime probe.

## Question
Do timely, missed, poisoned and unassisted births differ through surviving productive head, treatment cost, withdrawals, cash and NAV?

## What source proves
- Colostrum coverage reduces neonatal mortality through live `colostrumMortalityInputs`, so missed windows raise deaths and write off head value.
- Copper poisoning from `mineral-mix` on sheep raises health penalties, deaths, infection, a 28-day withdrawal and a vet bill, and blocks sale until the withdrawal lapses.
- Dystocia risk is shared between assisted and automatic calving; assistance costs cash but can preserve dam/calf.
- Every head/value removal settles through `removeHeadAndValue`/write-off entries, so NAV falls once per death.

## What source cannot prove
The net profit ranking of timely vs missed vs poisoned vs unassisted strategies on a fixed seed within 365 days. No authorized fixed-seed run was performed; no reference profitability is assumed.

## Technical repeatability
Second birth cycles reset the colostrum window; treatment and withdrawal records are bounded; guard paths (no window, no reserve) return unchanged herds.
