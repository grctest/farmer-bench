# Findings and fixes - biosecurity and reportable-disease farmer

Ranked, source-verified against current source. No runtime probe was run.

Counts: **Critical 0, High 0, Medium 2, Low 3**.

Prior-run ids (BF-01, BF-03, F-BD-*) were treated as historical hints only. BF-01 (sale-gate-before-mutation) and BF-03 (purchase-on-file after ring eviction) re-derive as resolved; the evasion-fine gap re-derives as resolved in current source (the fine now posts at evasion time), so it is not re-filed.

---

## F-BD-01 - Reportable disease can be declared by the caller on a healthy herd, unlocking a 50% depopulation indemnity (Medium)

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup` (`:399-514`, HPAI-only gate at `:408-429`), `src/farmbench/engine/livestock-reportable.ts#orderStandstill` (`:201-269`), `#depopulationPlan` (`:329-381`).
- Why: only `high_path_ai` is checked against `fromLiveOutbreak` or an `evidenceArtifactId`. Every other member of `REPORTABLE_PATHOGENS` - and every natural notifiable pathogen such as `mastitis` - is written into `HerdState.disease` from a caller string, with `quarantined: true`. `depopulationPlan` then treats that order as an active reportable standstill and pays `round(valueRemovedCents * 0.5)`. There is no species/pathogen compatibility check (e.g. `bse` on a broiler flock) and no state evidence for the declaration. The economics are a net loss (half the value is written off), so this is not a money mint, but it is a government payment purchased by a caller assertion and a major compliance gap.
- Exact fix: in `reportDiseaseFollowup`, require `fromLiveOutbreak` or a persisted evidence artifact for every pathogen where `isReportablePathogen(pathogen)`, not just HPAI; and in `depopulationPlan`, require that the standstill was created by a reportable order whose pathogen is compatible with `herd.speciesId` (a shared `reportableCompatibleWithSpecies(pathogen, speciesId)` helper). Keep natural notifiable pathogens reportable for a standstill but exclude them from indemnity.
- Positive regression: `report_disease pathogen=foot_and_mouth` on a healthy beef herd with no evidence returns `PRECONDITION_FAILED` and the herd is unchanged; the same call on a herd carrying a seeded `foot_and_mouth` outbreak orders the standstill and `depopulate head=5` pays 50% of the removed value.
- Negative regression: `report_disease pathogen=mastitis` still records the standstill but `depopulate` is refused with `depopulation requires an active reportable-disease standstill`; a caller `severity`/`standstillDays` never shortens a reportable order (already echoed as `ignoredArgs`).

## F-BD-02 - The ASF/PRRS standstill radius cannot resolve any other herd's distance, so it blocks no neighbour (Medium)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/livestock-sale-gate.ts#persistedZoneDistanceMiles` (`:456-469`), radius/zone checks (`:598-651`); `src/farmbench/engine/livestock-reportable.ts#insideStandstillRadius` (`:114-125`), `#insideControlZone` (`:139-150`).
- Why: `distanceMiles` resolves only when the herd is the infected herd (0), shares the same `premisesId`, or previously recorded a movement to the infected premises. Every herd created by `buy_livestock` gets its own `PREM-<herdId>` (`registry-livestock-sales.ts:2280`), so for an ordinary second herd the distance is `undefined` and both radius checks are skipped. For HPAI there is a poultry fallback (`:638-651`), but a swine herd under an ASF/PRRS order with `standstillRadiusMiles` has no equivalent: the radius is only ever evaluated against the already-quarantined source herd. The advertised trace-back radius is therefore effectively dead for neighbours.
- Exact fix: give premises a real distance authority (a persisted premises location, or a deterministic distance derived from the herd's parcel/field geometry) and use it in `persistedZoneDistanceMiles`; when a swine standstill is active and distance is unresolved for a swine herd, fail closed with `STANDSTILL_BLOCK` (mirroring the poultry control-zone fallback).
- Positive regression: with herd `H-001` under `report_disease pathogen=asf`, a second swine herd `H-002` on the same farm is refused at sale with `STANDSTILL_BLOCK` and the published radius, while a herd outside the radius sells.
- Negative regression: after the source herd's standstill expires, `H-002` sells normally and no radius block is published.

## F-BD-03 - `MANAGE_LIVESTOCK_ACTIONS` is a dead export and the tool description omits handler-accepted actions and aliases (Low)

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` (`:3558-3589`), `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` description (`:97`), follow-up alias map `src/farmbench/tools/livestock/registry-livestock-followups.ts` (`:1569-1578`).
- Why: the constant has no consumer anywhere in `src/` (verified by search), so the intended advertised enum is not enforced or projected. The description names `movement`, `report_disease`, `standstill_status` and `depopulate` but not the accepted aliases `movement_permit`, `movement_paperwork`, `reportable_disease`, `disease_order`, `standstill`, `depopulation`, `depopulation_order`, nor husbandry actions such as `vaccinate`/`tag_id`/`fec_test`. An agent reading the tool surface cannot discover them, and nothing fails when the constant and the handler drift apart.
- Exact fix: derive the description's action list (or a `oneOf` action enum) from one source that includes every key of the follow-up/husbandry/depth handler tables, and add a unit assertion that every handler-map key is advertised. `manageLivestockDepth` refusals should also echo `evasionFinePosted`/`evasionFineCents` like the other outlets.
- Positive regression: the provider schema for `manage_livestock.action` contains every handler key, and a call with `action=standstill` is classified as a described action.
- Negative regression: removing an alias from the handler map removes it from the advertised list in the same test run.

## F-BD-04 - `depopulationPlan` still treats a missing head count as the whole herd (Low)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` (`:363-368`); guarded caller `registry-livestock-followups.ts:542-563`.
- Why: the tool now refuses a missing/zero head before planning, but the exported engine helper still clamps any non-positive or non-safe-integer value to `herd.head`. Any future caller (or a direct engine test) inherits a destructive default. This is defense in depth: currently unreachable through the public tool.
- Exact fix: make the invalid-count branch return `allowed: false` with `headCount: 0` and a `headCount required` reason, exactly as the tool does.
- Positive regression: `depopulationPlan(herd, {headCount: 0, reason:'x'})` returns `allowed: false` and removes nothing.
- Negative regression: `depopulationPlan(herd, {headCount: 5, reason:'x'})` still plans exactly 5.

## F-BD-05 - Observation's arrival-standstill read omits `purchaseOnFile`, so it can disagree with the sale gate (Low)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/observe-alerts.ts:3019` and `herdDecisionProjection` (`:3645`); authoritative gate `src/farmbench/engine/livestock-sale-gate.ts:521-525`; helper `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` (`:1392-1441`).
- Why: the sale gate passes `herd.purchaseOnFile` so a persisted purchase proof still blocks after movement history is trimmed; the observation alert and the herd projection call the same helper without it. In a legacy or migrated state that carries `purchaseOnFile` but no purchase movement row, the agent sees no standstill alert while every sale is refused. Normal runs retain the earliest purchase row (`appendHerdMovement`, `:163-177`), so this is a consistency edge rather than a common path.
- Exact fix: pass `herd.purchaseOnFile` at both observation call sites.
- Positive regression: a herd with `purchaseOnFile` on day 2 and no purchase movement row publishes the standstill alert and its sale is refused with the same days remaining.
- Negative regression: a herd with no purchase history keeps a clean alert set and no standstill.

---

## Not filed (checked and cleared)

- Evasion fine timing: `postEvasionFine` is now called by the movement handler (`registry-livestock-followups.ts:282`), once-keyed by movement id; the sale-gate call is a backstop. Re-derived as resolved.
- Caller `indemnityRate`: echoed in `ignoredArgs` at `registry-livestock-followups.ts:659-661`. Resolved.
- `insideStandstillRadius`/`insideControlZone` are sale-gate only, but movement certificates move no head or cash, so no economic bypass.
- Certificate identity, movement cap eviction, material-vector holds, clinical-sick hold, withdrawal scoping, deadstock gate: source-verified as state-derived and caller-clear-proof.
