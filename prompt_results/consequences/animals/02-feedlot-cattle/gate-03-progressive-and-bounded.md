# Gate 3 - Progressive and bounded

Prompt `02-feedlot-cattle` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Trigger**: sustained ration gap, frozen trough, overcrowding, heat spell, manure buildup, BRD.
- **Engine mutation**: `src/farmbench/engine/livestock-reserves.ts#dailyMortality` bounded causes
  with clamped rate and integer head loss; `#settleMortality` fractional debt clamp;
  `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` charges abrupt phase changes;
  `#heatIntakeFactor`/`#thermalBandsForDay` cut intake; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`
  grows within-herd prevalence with a recovery decay.
- **Persisted state**: condition, health, weight, disease severity/prevalence, withdrawal,
  pen condition, manure kg.
- **Observation**: `HERD_PREVALENCE`, `HERD_ATTRITION`, reserve alerts, processor acceptance reasons.
- **Recovery**: ration correction, water, thinning, cooling, treatment, manure removal.
- **Ledger/NAV**: mortality write-off; feed cost; later grade discount.

Caveat: disposal charge is one-shot per death movement (FB-05 in `01-beef-cow-calf`).

Result: **PASS with caveat**.
