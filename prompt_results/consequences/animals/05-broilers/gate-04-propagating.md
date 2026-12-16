# Gate 4 - Propagating

Prompt `05-broilers` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: one sick bird, contaminated feed/water, ammonia-laden litter.
- **Engine mutation**: `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` and
  `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir` (pen SEIR when detailed).
- **Spread paths**: pen-mates, shared litter/air, feed/water, crew, processing load (one
  contaminated batch rejects the load and delays other lots), buyer.
- **Persisted**: disease, quarantine, withdrawal, litter.
- **Observation**: health alerts, quarantine block.
- **Recovery**: treat, vaccinate, isolate, depopulate.
- **Buyer gate**: same gate at every outlet.

Result: **PASS**.
