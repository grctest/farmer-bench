# Gate 4 - Propagating

Prompt `02-feedlot-cattle` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Trigger**: one BRD case left untreated; contaminated ration; shared water outage.
- **Engine mutation**: `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`
  (density and housing raise the hazard; quarantine halves spread) and
  `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir` (pen SEIR authority when a
  detail seam exists - `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` discards the
  aggregate incidence in that case).
- **Spread paths**: pen-mates, shared bunk/water, manure/ammonia and barn hygiene
  (`predationIntroductionMultiplier`), neighbouring herd
  (`neighbourIntroductionMultiplier`, cap 1.5), shared crew and processor queue.
- **Persisted state**: disease, prevalence, quarantine, treatments.
- **Observation**: `HERD_PREVALENCE`, quarantine block code.
- **Recovery**: quarantine, treat, vaccinate.
- **Buyer gate**: one refused load stalls the queue slot for other lots
  (`processorSlotLedgerKey`).

Result: **PASS**.
