# Gate 3 - Progressive and bounded

Prompt `05-broilers` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: sustained overcrowding, wet litter, heat, water outage, wrong phase.
- **Engine mutation**: shared `dailyMortality` clamps + integer head loss and debt;
  `rationSwitchPenalty`; `heatIntakeFactor`; litter decay clamped at 0; disease severity bounded
  with prevalence cap; FCR from `feedConversionAtWeight`.
- **Persisted**: weight, health, litter, disease, mortality debt.
- **Observation**: attrition/prevalence notices, chore alerts.
- **Recovery**: thin, correct ration, water, litter, cooling, treatment.
- **Ledger/NAV**: feed cost, mortality write-off, grade discount.

Caveat: disposal compounding is one-shot per death movement (BR-02).

Result: **PASS with caveat**.
