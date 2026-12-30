# Gate 4 — Propagating

**Verdict: PARTIAL.** Within-herd disease spread and shared capacity are real and
persisted. There is no per-bird "sick bird" entry point (F-10), no broiler
shared-water-point coupling (the paddock water seam needs `paddockId`, which broilers
do not carry — F-06), and a rejected processing load does **not** block or delay other
lots (it returns before consuming slot head).

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action + schema | Infection enters through the Night `advanceHerdDisease` draw (seed `livestock`, `poultry_hpai` streams) or an operator `manage_livestock action=report_disease` on an already-infected herd; capacity contention through `send_to_processing` and `manage_livestock action=processor_delivery` |
| Registration / availability predicate | `poultryHpaiDrawEnabled: true` is passed unconditionally by `advanceHerdForTick`; `POULTRY_HPAI_SPECIES` = `['layer','broiler']`; `withinHerdSpread` true for `livestockDetail === 'herd'` or any detail seam |
| Handler | `advanceHerdForTick` → `advanceHerdDisease`, `withinHerdMortalityFor`; `send_to_processing` / `manageProcessorQueue` |
| Engine mutation | `disease.withinHerdPrevalencePct` (seeded at `100/max(1,head)`), `disease.daysRemaining`, `disease.quarantined`, `disease.controlZoneMiles` (HPAI), `extendedSystems.processorSlotLedger[...]`, `processorDeliveryUsage[...]`, `scheduled` |
| Scheduler / Night caller | `advanceHerdForTick` (Night); `advanceDiseaseControlZonesNight` (`livestock-reportable.ts`) ages the farm-level zone |
| Persisted state | `HerdDiseaseState` on the herd, `extendedSystems.diseaseControlZones`, slot ledger, `scheduled` rows |
| Observation / alert | `HERD_PREVALENCE` notice, `HERD_INFECTION`, reportable-HPAI alert (`observe-alerts.ts` ~2221), `poultryNextActions` |
| Recovery action | `manage_livestock action=treat`, `action=depopulate`, `action=report_disease`; `processor_queue` viewer |
| Buyer / disposal gate | `livestockSaleGate` (`QUARANTINE_BLOCK`, `CONTROL_ZONE_BLOCK`, `STANDSTILL_BLOCK`, `CLINICAL_SICK`); `processorDeliveryAcceptance`; `processorDeliverySlots` |
| Ledger / NAV settlement | `removeHeadAndValue` on depopulation + `DEPOPULATION_INDEMNITY_RATE` (0.5) credit; `postLedgerEntry` for treatment; NAV via `computeNav` |
| Exact source symbol | `advanceHerdDisease`, `withinHerdContactFactor`, `withinHerdIncidencePct`, `WITHIN_HERD_CONTACT_CAP` (`livestock-disease.ts`), `withinHerdMortalityFor` (`livestock-tick.ts`), `processorDailyCapacity`, `processorCapacityGate`, `withProcessorSlotBooking`, `processorSlotLedgerKey` (`livestock-processing.ts`), `herdSharesWaterWith` (`livestock-disease.ts`), `advanceDiseaseControlZonesNight`, `insideControlZone` (`livestock-reportable.ts`) |
| Evidence class | source-verified |

## What propagates

- **Within batch:** a single disease hit sets prevalence `100/head` and each Night
  `withinHerdIncidencePct` grows it by a density/housing/shared-water contact factor
  (capped at `2`), with quarantine and an active treatment each halving the effective
  draw. `withinHerdMortalityFor` adds a capped nightly share; `diseaseDensityMortality`
  adds `severity × densityRatio × 0.0002` per day.
- **Batch to processing:** the whole batch shares one `meatChickenGrade` input; a
  quarantined or diseased herd grades `processing` (0.6 multiplier) and
  `processorDeliveryAcceptance` refuses on `quarantine`/`clinical sickness`.
- **Batch to next batch:** `advanceHerdDisease` carries over across year boundaries
  because `disease.daysRemaining` decrements by day; a quarantined herd cannot be
  cleared by a new cycle.

## What does not propagate

- No public tool introduces a single sick bird; infection is a herd-level seeded draw
  (F-10). `report_disease` refuses non-reportable pathogens with `VALIDATION_ERROR`,
  and `high_path_ai` requires a persisted disease record or evidence artifact.
- Shared water point: `herdSharesWaterWith` only fires when two herds share a
  `paddockId`. Broilers are confined and normally carry none, so the shared-trough
  contact amplifier is not reachable for them (F-06).
- Shared crew: there is no crew-based disease transmission path from `labor-system`;
  crew costs are time/cash only.
- A rejected processing load returns **before** `withProcessorSlotBooking`, so it does
  not reduce remaining capacity or delay another herd. Accepted load head does
  (shared `processorSlotLedger`), and `processorDailyCapacity` scales to 0.6 of total
  herd head capped at 500, so contention between two broiler batches is reachable.
