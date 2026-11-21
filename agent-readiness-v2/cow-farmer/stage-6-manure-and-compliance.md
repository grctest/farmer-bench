# Stage 6 — Manure and compliance

## Intended behavior (design docs)

`lat.md/environmental-systems.md#Manure management` documents the MMP animal-unit threshold, initial/annual fees and permit cadence; `#Manure application` covers setback, winter-ban, volatilization and method efficacy; `#Manure storage and valorization` (storage doc) describes register/haul/compost/apply with fill volume and overflow. `lat.md/compliance-trade.md#Compliance filings` covers MMP deadlines and construction reviews; `#Food safety` covers residue tests and herd withdrawal. `lat.md/state-seams.md#Manure and advanced systems` places these in owned seams validated by invariants.

## What works now

- `manage_manure` (`src/farmbench/tools/registry/manure-storage.ts`) actions `register|status|haul|sell|pile|turn|apply` are live: registration, volume drawdown/freight posting, compost turns, cured-compost gating and `applySoilAmendment` all mutate real state. Night generation/drawdown/overflow charges and `manureAlerts` (`engine/manure-storage.ts`) surface in observation (`observe.ts:699`).
- `apply_manure` (`registry/manure.ts`) computes setbacks, winter-ban assessment and incorporation timing, scales N/P/K efficacy, records violations and applies nutrients to soil.
- MMP filing and late fines are real: `get_mmp_status`, `file_report {report_type:'mmp*'}` and `compliance.ts#sweepMmpDeadlines` post fees/fines. The stale engine README claim that MMP is unimplemented is now fixed (`src/farmbench/engine/README.md:100`).
- Milestone: duplicate-notice crashes across manure/finance/livestock builders are fixed via `uniqueNoticeId` (`implementation-status.md` Third pass).

## What is broken / missing now

1. **MMP applicability disconnected from the herd.** `manureManagementStatus` (`src/farmbench/engine/manure-management.ts:67-95`) sums fixed capacities from `compliance.manureFacilities` or config defaults; no public tool writes that field (only `state/types.ts:252`, `manure-management.ts:73`, `invariants.ts:294-299` mention it). Probe with 20 dairy + 6 feedlot + 6 beef cows: `animalUnitCapacity=400, thresholdAu=500, classification='safo_exempt'` — same as the opening. (F17)
2. **MMP status absent from observation.** `observe.ts#allAlerts` includes `manureAlerts` (storage) but no MMP applicability/fee alert. (F17)
3. **`manage_manure apply` compost path is inconsistent with `apply_manure`.** `applyFinishedCompost` (`engine/manure-storage.ts:478`) adds an amendment record rather than soil N/P/K and returns an opaque `{id}` plus a `costCents` that may not match the ledger.
4. **Cold-chain failure is a result code, not an alert** (`tankDumpNotice` -> `notices` at `livestock-tick.ts:810-828`). (F10)
5. **Movement certificate/standstill bypass on primary sale tools** — `issueMovementCertificate`/`arrivalStandstill` gate `sellLivestock` (`registry-livestock.ts:1130`) and the hidden depth actions (`registry-livestock-depth.ts:165,365`) but not `sellLivestockProduct` or `send_to_processing`. (F19)
6. **Residue fine provisional.** `RESIDUE_REJECTED` returns `fineCents` but only records a violation (`registry-livestock-sales.ts:230-260`); species maps disagree (`food-safety.ts:27-35` vs `registry-livestock-sales.ts:51-73`). (F20)

## Exact fixes

- Derive AU in `manureManagementStatus` from live herd head x catalog `au_factor`, or add a `manage_manure register_facility` action that writes `compliance.manureFacilities`; add an MMP alert from `sweepMmpDeadlines` to `observe.ts#allAlerts`.
- Make `applyFinishedCompost` call `calculateManureNutrients` + `applyNutrients` and return the actual ledger cost.
- Add `arrivalStandstill`/`issueMovementCertificate` checks to `sellLivestockProduct` and `send_to_processing`.
- Post the residue fine (or rename the field to `provisionalInspectionFineCents`) and align `PRODUCT_RESIDUE_SPECIES` with `speciesForLivestockProduct`.
- Add a `dairyAlerts` cold-chain alert from `tankDumpNotice`.
