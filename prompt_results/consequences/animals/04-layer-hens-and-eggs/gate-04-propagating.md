# Gate 4 — Propagating

Verdict: **Partially functional** (source-verified).

Within-herd spread, shared-water contact and the farm-level control zone are implemented; cross-flock shared litter / coop air / shared crew is not.

| Trace element | Current source |
|---|---|
| Public tools / actions and schema | `manage_livestock action=report_disease`; `schedule_health_programme`; `run_herd_diagnostic`; `manage_livestock action=movement`; `quarantine_herd`. |
| Registration / availability predicate | Livestock domain present; health programme requires `schedule_health_programme`; `vaccinateHerd` via `runHealthDiagnostic`. |
| Handler | `reportDiseaseFollowup` → `orderStandstill`; `vaccinateHerd`; `result` → `disease` write; `issueMovementCertificate`. |
| Engine mutation | `advanceHerdDisease`: `annualRisk = 0.02 * housingRisk * (0.5+density) * (1-vaccinationCoverage) * programmeMultiplier * max(1, introductionMultiplier)`; nightly `1-(1-annualRisk)^(1/365)`; hit seeds `severity 0.3`, `14` days, quarantine. Prevalence seeded `100/max(1, head)`; each Night grows by `withinHerdIncidencePct` and decays `0.1`. `withinHerdContactFactor` caps at `WITHIN_HERD_CONTACT_CAP 2`, ranging ×0.5, shared water ×0.75; quarantine and active treatment each ×0.5. |
| Scheduler / Night caller | `advanceHerdForTick` (passes `poultryHpaiDrawEnabled: true`); `advanceHerdDetail` in individual detail; `advanceDiseaseControlZonesNight` ages the farm-level zone. |
| Persisted state | `disease.{pathogen, severity, daysRemaining, quarantined, controlZoneMiles, withinHerdPrevalencePct}`, `vaccinations`, `extendedSystems.diseaseControlZones`, `movements[].evasionMarker`. |
| Observation / alert | `HERD_PREVALENCE` notice; `livestockSaleGate` `QUARANTINE_BLOCK`/`STANDSTILL_BLOCK`/`CONTROL_ZONE_BLOCK` with `enablingTool`; `domainObservationAlerts` quarantine rows; `poultryAlerts`. |
| Recovery action | `manage_livestock action=treat` (withdrawal), `run_herd_diagnostic` vaccination, `manage_livestock action=depopulate` with indemnity. |
| Buyer / disposal gate | `livestockSaleGate` refuses all outlets while quarantined; `livestockProductGateBlock` carries the same codes to egg sale; `lotWithdrawalProbe` blocks a lot whose lineage herd is withdrawn. |
| Ledger / NAV settlement | Treatment/vet fees post; depopulation posts `removeHeadAndValue` and `livestockWriteOffEntries`; indemnity `round(valueRemoved * 0.5)`. |

## Real couplings

- One bird to flock-mates: `withinHerdPrevalencePct` plus `withinHerdMortalityFor` on Night; `herdQuarantined` blocks the whole herd.
- Cooperative water: `herdSharesWaterWith` reads the persisted `paddockId` (not a caller flag).
- Farm-level control zone: `recordDiseaseControlZone` mirrors `controlZoneMiles` so a depopulated flock cannot lift it; `advanceDiseaseControlZonesNight` ages it.
- A contaminated egg lot reaches the same buyer and is refused at every outlet (Gate 8).
- A depopulation order reaches the whole flock via `depopulationPlan` (`headCount` capped at `herd.head`).

## Gaps

- **Cross-flock shared litter, coop air and shared crew are not modelled** (F-11). Two distinct layer flocks share no disease term beyond `herdSharesWaterWith` (same `paddockId`) and `neighbourIntroductionMultiplier` (external premises). The design explicitly forbids pen SEIR from leaking into a clean pen.
- Natural poultry HPAI is a single-herd draw (`poultry_hpai` stream), not a farm-wide outbreak; an agent must report the disease to obtain a control zone.

Evidence class: source-verified.
