# Gate 4 - Propagating

Prompt `07-swine` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: one sick pen, contaminated water, manure overflow.
- **Engine mutation**: `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`,
  `#neighbourIntroductionMultiplier`; `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir`.
- **Spread paths**: neighbouring pens/herds, shared water/fence/workers, manure zones and fields,
  neighbours, buyers and processors.
- **Persisted**: disease, quarantine, manure debt, treatments.
- **Observation**: health alerts, quarantine block, compliance notices.
- **Recovery**: treat, quarantine, clean pens, move manure.
- **Buyer gate**: same gate at every outlet.

Result: **PASS**.
