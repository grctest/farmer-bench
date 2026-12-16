# Gate 3 - Progressive and bounded

Prompt `07-swine` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: persistent density, water/feed gaps, unfinished ration, disease.
- **Engine mutation**: shared `dailyMortality` clamps + integer head/debt; density stress via
  `overstockingConditionPenalty`/`overstockingMortalityUplift`; `rationSwitchPenalty`; disease
  severity/prevalence caps.
- **Persisted**: condition, health, disease, manure, debt.
- **Observation**: attrition/prevalence notices, ration status.
- **Recovery**: thin, correct ration, water, treat.
- **Ledger/NAV**: feed cost, write-off, grade loss.

Caveat: disposal compounding is one-shot per death movement (SW-01).

Result: **PASS with caveat**.
