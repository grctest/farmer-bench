# Stage 4 — Outbreak (Night disease, per-head SEIR, reportable standstill)

**Stage verdict:** **Partially functional.** Natural Night disease, within-herd prevalence, per-head SEIR, mortality and the reported standstill all execute from live callers and persist truth. Two material defects: (1) the reportable standstill can be created by a caller on a healthy herd for every pathogen except HPAI (BF-BIO-02), and (2) the reportable-pathogen set the handler rejects on is narrower than the set it actually accepts (BF-BIO-04).

Evidence basis: source-verified; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Exact schema / args | Registration + availability | Evidence class | Result |
|---|---|---|---|---|---|
| Exposed | `manage_livestock action=report_disease` / `reportable_disease` / `disease_order` | Generated mutation schema; `pathogen`/`disease`, `standstillDays` (ignored for reportables), `severity` (ignored for reportables), `evidenceArtifactId`/`evidence_artifact_id` | `livestock.ts` order 81; aliases `followups.ts` 1600-1602 | source-verified | Pass (aliases not in advertised enum — BF-BIO-06) |
| Exposed | `manage_livestock action=standstill_status` / `standstill` | Same tool | `followups.ts` 1603-1604 | source-verified | Pass |
| Reachable | `report_disease` | Requires a live herd; no cash gate; HPAI requires live outbreak/evidence, other reportables do not | `followups.ts#reportDiseaseFollowup` 400-445 | source-verified | **Fail for non-HPAI (BF-BIO-02)** |
| Executed | Dispatcher → handler → engine | `manageLivestock` → `manageLivestockFollowups` → `reportDiseaseFollowup` → `livestock-reportable.ts#orderStandstill` | source-verified | Pass (static) |
| Effective | Night disease | `advanceHerdDisease` called on Night with seeded draw, density/housing, hygiene+neighbour multiplier; stamps severity 0.3, 14 days, quarantine, bounded prevalence | `livestock-tick.ts` 1139-1170; `livestock-disease.ts#advanceHerdDisease` | source-verified | Pass |
| Effective | Per-head SEIR | `advanceAnimalsSeir` on Night with pen pressure and treatmentIds; pen prevalence becomes authority when a detail seam exists | `livestock-detail-tick.ts` 371-373; `livestock-tick.ts` 1185-1207 | source-verified | Pass |
| Effective | Mortality | `withinHerdMortalityFor`, `diseasePenalties`, `settleMortality` post integer head loss + debt | `livestock-tick.ts` 1211-1257; `livestock-tick-helpers.ts#settleMortality` | source-verified | Pass |
| Observable | Alerts | `HERD_INFECTION`, `HERD_PREVALENCE`, `HERD_ATTRITION` notices; standstill status via `get_herd_status`; `herdDecisionProjection` | `livestock-tick.ts` 1171-1233; `observe-alerts.ts` 4314-4317 | source-verified | Pass (enabling-tool gap BF-BIO-05) |
| Settled/durable | Ledger | Mortality write-off via `livestockWriteOffEntries`; no minted asset from a report | `livestock-tick.ts`, `livestock-value.ts` | source-verified | Pass |
| Repeatable | n/a | Seeded RNG coordinates keyed by day/year/phase/herd; idempotent notice ids | `core/rng.ts`, `core/ids.ts` | source-verified | Pass |

## Complete trace

- **Public tool/action and exact schema:** `manage_livestock` action strings `report_disease` (advertised in `livestock.ts` description line 97 and `MANAGE_LIVESTOCK_ACTIONS` line 3605), plus dispatchable aliases `reportable_disease`, `disease_order`. Args: `pathogen`/`disease`, `standstillDays`, `severity`, `evidenceArtifactId`.
- **Registration and availability predicate:** `manage_livestock` `M/A/E`, livestock domain required.
- **Handler:** `reportDiseaseFollowup` (`registry-livestock-followups.ts` 400-534):
  - `fromLiveOutbreak = herd.disease?.pathogen === pathogen`; `calibratedHpai = pathogen === 'high_path_ai'`.
  - HPAI is blocked unless `fromLiveOutbreak || existingDiseaseRecord || approvedEvidence` (a complete chain-audit row whose note contains the herd id) — lines 428-445. **This is the live-outbreak guard.**
  - For non-HPAI reportables and natural notifiables there is **no** live-outbreak requirement: `orderStandstill` is called with `pathogen`, and for non-reportables caller `standstillDays`/`severity` are forwarded (lines 460-469).
  - On success writes `order.herd` into `state.livestock[index]`, emits `STANDSTILL_ORDER` notice, records a chain-audit `health` row, and returns `standstillDays`, `movementBlocked`, `controlZoneMiles`, `standstillRadiusMiles`, ignored args, and `source:'live_outbreak'` only when applicable.
- **Engine mutation (`livestock-reportable.ts#orderStandstill`, lines 197-265):**
  - `isNotifiablePathogen(pathogen)` gate; non-notifiable refused.
  - Reportable pathogens (`isReportablePathogen`) get state-owned calibrated duration (`REPORTABLE_STANDSTILL_DAYS = 30` line 49; ASF/PRRS use `CALIBRATED_DISEASE_RESPONSE.asfSwine.traceBackLockDays`). Caller `standstillDays` is echoed in `ignoredArgs`, never applied.
  - Severity is state-owned for HPAI (0.6/1) and clamped to `[0.1,1]` otherwise; caller severity below 0.1 floored.
  - HPAI poultry sets `controlZoneMiles` from `CALIBRATED_DISEASE_RESPONSE.poultryHpai`; ASF/PRRS set `standstillRadiusMiles`. Dairy HPAI also dates `milkHoldUntilTick` via `applyDairyHpaiMilkHold`.
  - Result disease has `quarantined: true`, `daysRemaining`, `severity`, pathogen — so it immediately gates every sale outlet.
- **Night caller (natural disease):** `advanceHerdForTick` calls `advanceHerdDisease` on Night (`livestock-tick.ts` 1139-1169) with `densityRatio`, `ranging`, `currentTick`, `introductionMultiplier = min(2, predationIntroductionMultiplier * neighbourIntroductionMultiplier)`, `poultryHpaiDrawEnabled: true`. HPAI natural draw exists only under this flag; with `realism_v1` the flag is `true` in the live tick, so poultry HPAI is a low-probability natural draw (`POULTRY_HPAI_ANNUAL_RISK = 0.001`). The prompt doc says the standard ruleset has no natural poultry HPAI; **source shows the Night tick always passes `true`** — recorded here as a source-verified doc/code divergence (Low, folded into verification notes rather than a separate finding because the natural draw is realism-only and the doc's `standard` ruleset is not selectable from the CLI).
- **Within-herd spread:** `advanceHerdDisease` seeds `withinHerdPrevalencePct = 100/max(1,head)` then grows by `withinHerdIncidencePct` less a 0.1 recovery decay; contact capped by `WITHIN_HERD_CONTACT_CAP = 2`; quarantine/treatment halve spread (`livestock-disease.ts` 214-255, 47-64). `headSeirPrevalencePct` from `penSeirPrevalencePct` becomes the authority when a detail seam exists (`livestock-tick.ts` 1184-1207; `livestock-detail-tick.ts#advanceHerdDetail` 219, `#advanceAnimalsSeir` 558-626).
- **Persisted state and invariants:** `herd.disease` (pathogen, severity, daysRemaining, quarantined, withinHerdPrevalencePct, controlZoneMiles, standstillRadiusMiles), `herd.milkHoldUntilTick`, `herd.clinicalSick` (see BF-BIO-03), `herd.individuals[].healthStatus`, `herd.treatments`. `assertStateInvariants` → `assertLivestock`, `assertPredationState`, `assertFoodSafetyState`.
- **Observation/alert:** `STANDSTILL_ORDER`/`HERD_INFECTION`/`HERD_PREVALENCE` notices published in observation; `get_herd_status.standstill = standstillStatus(herd)`; `get_herd_status.withdrawal`; `herdDecisionProjection.standstill.quarantined`. Notice enabling tools missing (BF-BIO-05).
- **Ledger/NAV settlement:** report itself posts no ledger entry; subsequent mortality/depopulation do. NAV reads `herd.valueCents` (`scoring.ts` 797-800).
- **Exact source symbols:** `livestock-disease.ts#HERD_PATHOGENS`, `#advanceHerdDisease`, `#vaccinateHerd`, `#herdQuarantined`, `#vaccinationCoverageFor`, `#neighbourIntroductionMultiplier`, `#WITHIN_HERD_CONTACT_CAP`, `#POULTRY_HPAI_ANNUAL_RISK`; `livestock-cohorts.ts#advanceAnimalsSeir`, `#withinHerdIncidencePct`, `#saleGateForHerd`; `livestock-reportable.ts#REPORTABLE_PATHOGENS`, `#isNotifiablePathogen`, `#orderStandstill`, `#standstillStatus`, `#REPORTABLE_STANDSTILL_DAYS`, `#DEPOPULATION_INDEMNITY_RATE`; `livestock-tick.ts#advanceHerdForTick`; `livestock-detail-tick.ts#advanceHerdDetail`.

## Live outbreak vs caller-created order — explicit result

- **Live outbreak:** seeded Night draw sets `disease` with quarantine; `report_disease` can be called with the matching pathogen and returns `source:'live_outbreak'` plus the live severity.
- **Caller-created order:** HPAI is correctly refused on a healthy herd without evidence; **every other reportable pathogen, plus `enteric`/`mastitis`/`lameness`, is accepted on a healthy herd** and creates a 30-day quarantined standstill. That order is sufficient for `depopulationPlan` (which only requires `standstillStatus().active && reportable && notifiableClassificationFor !== null`), so the caller can unlock the 50% indemnity path without any outbreak. This is BF-BIO-02 / BF-BIO-04; runtime outcome not re-probed.
