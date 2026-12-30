# Gate 4 — Propagating

**Verdict: Partially functional (source-verified).** Real propagation exists for manure → fields /
compliance and disease → neighbour/premises pressure, but confinement pen-to-pen spread through
shared water/workers is not modelled (bounded to `paddockId`, workers explicitly excluded).

## Trace tuple

| Element | Swine truth |
|---|---|
| Public tool/action | `apply_manure`, `manage_manure`, `buy_livestock`, `manage_livestock action:movement`, `manage_livestock action:report_disease`, `quarantine_herd` |
| Handler | `registry/manure.ts#applyManure`, `manageManure`, `registry-livestock-followups.ts` (`report_disease`, `movement`), `quarantineHerd` |
| Engine mutation | `applyManure` writes field N/P/K + `manureApplicationRecords` + `compliance.violations`; `advanceHerdDisease` may write `disease` (quarantine); `recordDiseaseControlZone` writes control zones; `neighbourIntroductionMultiplier` feeds `introductionMultiplier` |
| Scheduler / Night caller | `advanceHerdForTick` → `advanceHerdDisease(..., sharedWater, introductionMultiplier)`; `advanceIncidentsNight`; `sweepMmpDeadlines`; `recordViolation` inspection lottery |
| Persisted state | `HerdState.disease`, `state.extendedSystems.compliance.violations`, `manureApplicationRecords`, `diseaseControlZones`, field `soil` N/P/K |
| Observation / alert | violation records, `DISEASE_OUTBREAK`, `HERD_INFECTION`, `CONTROL_ZONE_BLOCK`/`STANDSTILL_BLOCK` refusals, `HERD_SPILL_INCIDENT` |
| Recovery | `apply_manure` in a safe window; `clean_incident`; `quarantine_herd`; `report_disease`/`standstill_status` |
| Buyer / disposal | `livestockSaleGate` (`QUARANTINE_BLOCK`, `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`) |
| Ledger / NAV | `INSPECTION_FINE_CENTS` (manure_window 10000, manure_frozen 7500, manure_runoff 5000), `MMP` late penalty, neighbour/reputation adjustments |
| Source symbol & evidence | `grazing.ts#penManureZoneSpread` (producer gap F-01), `registry/manure.ts#applyManure`, `livestock-disease.ts#herdSharesWaterWith`, `#neighbourIntroductionMultiplier`, `compliance.ts#recordViolation`; **source-verified** |

## Proven spread paths

- **Manure → fields → neighbours:** `apply_manure` computes N/P/K, writes `manureApplicationRecords`
  and records `manure_window`/`manure_frozen`/`manure_runoff` violations; after ≥3
  `manure_runoff` violations it raises a `community_complaint` violation; repeat runoff escalates
  to neighbour complaint; MMP late fees adjust regulatory reputation. Field soil update is real.
  `penManureZoneSpread`/`applyPenManureZoneSpread` is helper-only (F-01).
- **Disease → herd:** `advanceHerdDisease` quarantines the infected herd and spreads within the
  herd (SEIR prevalence) and negatively affects the 14-day disease window; `herdQuarantined` blocks
  every sale outlet.
- **Disease → neighbouring herds:** `neighbourIntroductionMultiplier` adds a seeded, capped (1.5)
  pressure from other herds' severity × premises proximity; `introductionMultiplier` is folded into
  annual risk (capped at 2 with predation). `herdSharesWaterWith` raises within-herd contact when
  two herds share a `paddockId`.
- **Shared workers / confinement water:** **not** modelled: `advanceHerdDisease` explicitly does
  not use worker count, and `herdSharesWaterWith` requires a shared `paddockId` (confinement swine
  herds created by `buyLivestock` get distinct `PREM-${herdId}`) — F-06.
- **Manure → water:** the schema has no swine-only "manure into water" direct path; runoff is
  captured through `manure_runoff`/`manure_frozen` violations and `apply_manure` setbacks.
- **Fire / spill:** `seedHerdIncidentsFromEvents` seeds a bounded incident on exposed swine herds
  (`HERD_INCIDENT_SPECIES` includes `swine`); `advanceHerdIncidentsNight` debits health, condition
  and feed until paid `clean_incident` (450c/point).
