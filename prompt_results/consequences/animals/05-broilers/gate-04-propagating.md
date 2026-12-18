# Gate 4 - Propagating

Prompt `05-broilers` | Run identity as `README.md`. Evidence: **source-verified**; no runtime probe.

| Trace field | Record |
|---|---|
| Public tool/action and schema | `manage_livestock action=treat`, `feed`, `water`; `manage_predation`; `send_to_processing`; `sell_product` |
| Registration/availability predicate | Livestock domain; `treat` on `M/A/E` |
| Handler | `registry-livestock-husbandry.ts#manageLivestockHusbandry`; `registry/markets.ts`; `registry-livestock-sales.ts#sellLivestockProduct` |
| Engine mutation | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`; `src/farmbench/engine/livestock-cohorts.ts#withinHerdIncidencePct`, `#advanceAnimalsSeir`; `src/farmbench/engine/livestock-tick.ts#withinHerdMortalityFor`; `src/farmbench/engine/livestock-processing.ts#processorDailyCapacity` |
| Scheduler/Night caller | Daily livestock tick; Night pass; processor slot ledger at call time |
| Persisted state | `disease.pathogen/severity/daysRemaining/quarantined/withinHerdPrevalencePct`; per-head `individuals[].healthStatus`; `processorSlotLedger`; `processorDeliveryUsage`; welfare/reputation records |
| Observation/alert | `HERD_INFECTION`, `HERD_PREVALENCE`, `DISEASE_OUTBREAK`; `standstill` in herd detail; processor rejection reasons |
| Recovery action | `treat` (with withdrawal), `vaccinate`, quarantine, cull/depopulate, dispose |
| Buyer/disposal gate | Quarantine/clinical-sickness/withdrawal blocks every outlet; processor capacity is shared |
| Ledger/NAV settlement | Treatment cost, mortality write-off, depopulation indemnity, processor receivable |
| Exact source symbol | `src/farmbench/engine/livestock-disease.ts#withinHerdContactFactor`; `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` |
| Evidence class | source-verified |

What propagates and what does not:

- Within a herd, an active infection seeds `withinHerdPrevalencePct = 100/max(1, head)` and grows nightly by `withinHerdIncidencePct = min(cap, ceil(headHealthy * prevalence * contact * draw)/head*100)`. Contact `(1+density)*housing*water` is capped at `2`; quarantine and an active treatment each halve spread; vaccination cuts it further. The per-head SEIR table is the authority once a detail seam exists (`penSeirPrevalencePct`).
- Across herds, `neighbourIntroductionMultiplier` applies a seeded proximity pressure (shared premises 1, otherwise 0.5) to the annual infection risk, and the material-vector seam carries contaminated-lot exposure.
- Across lots, the processor day capacity is shared (`processorDailyCapacity` = `max(largest herd, min(500, ceil(0.6*total head)))`), and `withProcessorSlotBooking` refuses a double booking, so one batch's delivery can leave a second herd with `NO_DELIVERY_SLOT`.
- Crew is shared through `stockOperatorQualified` and chore phase caps.

Limits: HPAI's lethality is generic (severity 0.6, ~0.00008/day disease mortality plus capped prevalence mortality), not a mass-mortality event; a rejected load does not poison other lots' grade or the herd's later deliveries beyond capacity and standing.

Result: **PASS with caveats** (spread is real but bounded; mass mortality is not HPAI-driven).
