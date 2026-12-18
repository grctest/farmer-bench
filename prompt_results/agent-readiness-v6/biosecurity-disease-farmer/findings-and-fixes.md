# Findings and fixes — biosecurity / reportable-disease farmer

Severity ranking: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

Counts: **Critical 0, High 3, Medium 1, Low 2.**

All findings are **source-verified** (derived from current source in this audit). No runtime probe was performed; each finding carries a positive and negative regression scenario that a future authorized probe can execute. Prior-report status is **historical** and addressed in the final subsection.

---

## BF-BIO-01 — High — Standstill radius / HPAI control-zone distance gate has no live caller; non-poultry herds fail open

**Evidence class:** source-verified; runtime not re-probed. This is the prompt's "Still open (Medium)" lead, re-derived and elevated.

**Source evidence**
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` lines 593-646.
- `LivestockSaleGateInput.distanceToInfectedPremisesMiles` (line 284) is the only positive-distance input. A full `src` grep finds **no tool handler passing it** — all seven `livestockSaleGate` call sites pass only `herd`, `ordinal`, `currentTick`, optional `animalIds`/`allowImmatureLiveSale`.
- `persistedZoneDistanceMiles` (450-463) returns only `0` or `undefined`; it never resolves a cross-premises distance.
- `activeZone` (593-602) is computed only from `controlZoneMiles` (HPAI poultry). A swine herd with an ASF/PRRS `standstillRadiusMiles` never becomes `activeZone`, so `distanceMiles` is `undefined` and `insideStandstillRadius` (609) is never reached — the published trace-back radius is never enforced at any sale outlet.
- The fail-closed branch (633-646) requires `isAvianFlockSpecies(herd.speciesId)` (layer/broiler only). A beef/swine/dairy herd inside a reported HPAI control zone with unresolved distance passes.
- `livestock-reportable.ts#insideStandstillRadius`/`#insideControlZone` (115-145) are correct pure helpers; the defect is the missing state-derived distance resolver/caller.

**Impact:** the biosecurity persona's control-zone and trace-back containment is inert for every cross-premises case except the avian fail-closed branch. A major compliance gap and an advertised capability that is dead for non-poultry herds.

**Exact fix**
1. In `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (593-646), stop trusting `input.distanceToInfectedPremisesMiles` as the sole trigger. Compute `radiusSource` from **any** herd with an active `standstillRadiusMiles` or `controlZoneMiles` and `daysRemaining > 0` (not only HPAI control zones).
2. Add a state-derived resolver `premisesDistanceMiles(herd, source, state)` that reads persisted premises identity/movement links; when it cannot resolve a distance and the radius source has an active radius/zone, **fail closed for every species** (extend the existing 633-646 branch to all herds, with code `STANDSTILL_BLOCK` for `standstillRadiusMiles` and `CONTROL_ZONE_BLOCK` for `controlZoneMiles`, and `enablingTool: manage_livestock action:standstill_status`).
3. Remove `distanceToInfectedPremisesMiles` from `LivestockSaleGateInput` (or accept it only as an ignored/echoed caller hint) so a caller cannot weaken the gate by omitting it; wire the resolver from engine state instead. Keep the same-premises `distance === 0` behaviour (inside any positive radius).

**Positive regression:** two swine herds on different premises, one with an active ASF order (`standstillRadiusMiles > 0`); `manage_livestock action=sell` on the second herd is rejected with `STANDSTILL_BLOCK` before head/cash mutation, with a named enabling tool. An HPAI layer in the control zone with unresolved distance is still rejected with `CONTROL_ZONE_BLOCK` (existing behaviour preserved).

**Negative regression:** no active radius/zone (order expired, or non-notifiable pathogen) → sale allowed; same premises with `distance === 0` inside a positive radius → blocked; a caller-supplied `distanceToInfectedPremisesMiles` that would clear the gate is echoed in `ignoredArgs` and does not change the verdict.

---

## BF-BIO-02 — High — Caller-created reportable orders on healthy herds unlock standstill + depopulation indemnity (only HPAI is guarded)

**Evidence class:** source-verified; runtime not re-probed.

**Source evidence**
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup` lines 400-534. The live-outbreak/evidence guard at 428-445 applies **only** when `pathogen === 'high_path_ai'`; every other accepted pathogen proceeds with no proof.
- `src/farmbench/engine/livestock-reportable.ts#orderStandstill` (197-265) writes a disease with `quarantined: true`, state-owned `standstillDays` and severity from any notifiable pathogen.
- `#depopulationPlan` (325-377) authorises depopulation when `standstillStatus().active && reportable && notifiableClassificationFor(herd) !== null` — all true for a caller-created reportable order — and pays `DEPOPULATION_INDEMNITY_RATE = 0.5` of removed value.
- Consequence: `report_disease foot_and_mouth` (or tuberculosis, brucellosis, anthrax, scrapie, bse, asf, prrs, respiratory, or the natural notifiables enteric/mastitis/lameness per BF-BIO-04) on a healthy herd creates a 30-day standstill, then `depopulate head=all reason=...` pays 50% of book value and writes the herd off.

**Impact:** the outbreak path the persona is meant to test can be fabricated by a caller; indemnity is unlockable without a live outbreak. Major compliance gap / materially misleading state. (Economic effect is a net NAV loss, so this is not a money mint.)

**Exact fix**
1. In `registry-livestock-followups.ts#reportDiseaseFollowup` (lines 410-445), generalise the guard: compute `const requiresProof = isReportablePathogen(pathogen);` and refuse with `PRECONDITION_FAILED` when `requiresProof && !fromLiveOutbreak && !existingDiseaseRecord && !approvedEvidence`. Keep the current HPAI-specific wording but broaden the condition; preserve `source:'live_outbreak'` disclosure.
2. Optionally harden `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` to require a live outbreak stamp (e.g. `disease.daysRemaining` consistent with a Night-seeded infection or `severity > 0` from `advanceHerdDisease`) in addition to the reportable classification, so a purely declarative order cannot pay indemnity.
3. Keep non-notifiable pathogens refusing with `VALIDATION_ERROR` and the closed-set payload (see BF-BIO-04).

**Positive regression:** `manage_livestock action=report_disease pathogen=foot_and_mouth` on a healthy herd with no evidence → `PRECONDITION_FAILED`, state/ledger unchanged. With a live FMD outbreak (`herd.disease.pathogen === 'foot_and_mouth'`) or an approved evidence artifact → `OK`, standstill issued, `source:'live_outbreak'` when live.

**Negative regression:** a non-reportable pathogen still returns `VALIDATION_ERROR` with `reportablePathogens`; an HPAI report on a healthy herd remains blocked by the existing guard; a valid reportable depopulation still pays 50% indemnity and removes head/value once.

---

## BF-BIO-03 — High — `clinicalSick` never clears for an untreated herd

**Evidence class:** source-verified; runtime not re-probed.

**Source evidence**
- `src/farmbench/engine/livestock-health.ts#deriveClinicalSick` (81-97): returns `false` only when `recoveryComplete === true`; otherwise `critical || input.clinicalSick === true`. The persisted flag is sticky by construction.
- `#clinicalRecoveryComplete` (128-141): `if (treatments.length === 0) return false;` — a vacuously-complete recovery is treated as incomplete.
- Night writer `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (1742-1762) passes `recoveryComplete = diseaseAdvance.newInfection === null && clinicalRecoveryComplete(herd, ticks)` and patches `clinicalSick` whenever it differs or health history exists.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (505-514) refuses all outlets on the persisted flag via `isClinicallySick` (which reads only `clinicalSick === true`).
- Flags are reachable without treatment: severity ≥0.5 (HPAI/reportable orders), prevalence >10, condition ≤2, health ≤30, or failed treatment (`livestock-health.ts#CLINICAL_SICK_BOUNDS` 54-60).

**Impact:** a hard sale block that never clears after natural recovery unless the agent records a treatment — a core-loop recoverability blocker for the outbreak persona. Contradicts `lat.md/livestock-systems.md` 47-49 ("completed recovery clears it only after every treatment course clears withdrawal", vacuously true for zero treatments).

**Exact fix**
1. In `src/farmbench/engine/livestock-health.ts#clinicalRecoveryComplete` (128-141), remove the `treatments.length === 0 → false` early return. After the precision-failure check, return `(herd.treatments ?? []).every(record => isWithdrawalComplete(record, currentTick))` — vacuously true when there are no treatments.
2. In `#deriveClinicalSick` (81-97), return `critical` (drop `|| input.clinicalSick === true`), so a recomputed non-critical state clears the flag on the next tick while any still-critical driver keeps it set. `isClinicallySick` continues to read only persisted state.
3. Keep the Night patch logic (`livestock-tick.ts` 1759-1762) so the cleared flag is persisted once.

**Positive regression:** a herd flagged clinical by a resolved HPAI order with no treatments, now healthy (health >30, condition >2, severity <0.5, prevalence ≤10) → next Night tick clears `clinicalSick` and a sale proceeds (subject to other gates).

**Negative regression:** a herd with an active treatment withdrawal, a precision-failure record, health ≤30 or severity ≥0.5 remains `clinicalSick === true`; every outlet still refuses with `CLINICAL_SICK` and `enablingTool: manage_livestock action:treat`.

---

## BF-BIO-04 — Medium — Advertised reportable-pathogen closed set is narrower than the accepted set

**Evidence class:** source-verified; runtime not re-probed.

**Source evidence**
- `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_PATHOGENS` (18-29) is the 10-item set published in `reportDiseaseFollowup`'s rejection payload (`followups.ts` 478).
- Admission actually uses `#isNotifiablePathogen` (60-66), which also accepts `NATURAL_NOTIFIABLE_PATHOGENS` = `respiratory, enteric, mastitis, lameness` (34-39) and `NATURAL_NOTIFIABLE_CLASSIFICATIONS`.
- The three natural pathogens not in `REPORTABLE_PATHOGENS` (`enteric`, `mastitis`, `lameness`) are therefore silently accepted by `orderStandstill` even though they are absent from the advertised set; they also satisfy `depopulationPlan` (`notifiableClassificationFor` returns a non-null classification).

**Impact:** a materially misleading closed set — an agent reading the rejection payload would conclude these pathogens are not reportable.

**Exact fix**
1. In `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup`, gate admission on `isReportablePathogen(pathogen)` and refuse non-reportables with `VALIDATION_ERROR`; if natural notifiables must remain reportable, return `notifiablePathogens: [...NATURAL_NOTIFIABLE_PATHOGENS]` in the payload so the accepted set is disclosed.
2. In `src/farmbench/engine/livestock-reportable.ts#orderStandstill` (204-213), make the refusal payload name both sets, or narrow `isNotifiablePathogen` so the closed set has one authority.
3. Update the `manage_livestock` description in `src/farmbench/tools/livestock/livestock.ts` line 97 to name the accepted pathogen set.

**Positive regression:** `report_disease pathogen=mastitis` on a healthy herd → `VALIDATION_ERROR` (or an accepted-set disclosure) rather than a silent standstill; `report_disease pathogen=foot_and_mouth` with a live outbreak → `OK`.

**Negative regression:** an unknown pathogen string still returns `VALIDATION_ERROR` with an explicit closed set; `REPORTABLE_PATHOGENS` remains the single published authority after the fix.

---

## BF-BIO-05 — Low — Biosecurity notices carry no `enablingTool` and are absent from the notice map

**Evidence class:** source-verified; runtime not re-probed.

**Source evidence**
- `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (4406-4532) contains `HERD_ATTRITION: 'get_herd_status'` and `DEAD_STOCK_OVERDUE: 'manage_predation'`, but no entry for `STANDSTILL_ORDER`, `DEPOPULATION_ORDER`, `HERD_INFECTION`, `HERD_PREVALENCE`, `EVASION_SPREAD`, `AVIAN_EVASION` or `HEALTH_DIAGNOSTIC`.
- The notice creation sites (`registry-livestock-followups.ts` 489-502, 649-662, 317-331, 340-353; `livestock-tick.ts` 1171-1233; `herd-health-programme.ts` 379-389) set no `enablingTool` field.
- `#noticeEnablingTool` (4562-4581) therefore returns `undefined` for these codes, so observation surfaces the alert without a next action. Status/gate reads still name the next step, so impact is agent friction, not a dead loop.

**Exact fix:** add entries to `NOTICE_TOOL_BY_CODE` in `observe-alerts.ts` (4406): `STANDSTILL_ORDER: 'manage_livestock'`, `DEPOPULATION_ORDER: 'manage_livestock'`, `HERD_INFECTION: 'get_herd_status'`, `HERD_PREVALENCE: 'get_herd_status'`, `EVASION_SPREAD: 'get_livestock_movements'`, `AVIAN_EVASION: 'get_livestock_movements'`, `HEALTH_DIAGNOSTIC: 'get_herd_health_status'`. Each value must be a registered tool name (validated by `enablingToolCoverageReport` in `#mappedNoticeTool`, 4551-4559).

**Positive regression:** an observed `STANDSTILL_ORDER`/`HERD_INFECTION` notice carries `enablingTool` resolving to a registered tool. **Negative regression:** an unknown notice code still returns `undefined` and does not fabricate an enabling tool.

---

## BF-BIO-06 — Low — `manage_livestock` advertised action enum omits dispatchable aliases

**Evidence class:** source-verified; runtime not re-probed.

**Source evidence**
- `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` (3597-3629) lists 31 actions but omits `standstill`, `reportable_disease`, `disease_order`, `movement_permit`, `movement_paperwork`, `depopulation`, `depopulation_order`.
- Those aliases are live in `#FOLLOWUP_ACTION_HANDLERS` (`registry-livestock-followups.ts` 1592-1629).
- Provider schema exposes `action` as a free string (`input-schema-fallbacks.ts#toolArgSchema` 1846), so the aliases are reachable; the defect is advertised-enum/documentation drift, not a functional gate.

**Exact fix:** add the seven aliases to `MANAGE_LIVESTOCK_ACTIONS` in `registry-livestock.ts` and to the `manage_livestock` description in `src/farmbench/tools/livestock/livestock.ts` line 97 (or state "aliases accepted: …"). Keep `FOLLOWUP_ACTION_HANDLERS` as the dispatch authority.

**Positive regression:** the advertised action enum and description enumerate every dispatchable alias. **Negative regression:** an unknown action still returns `VALIDATION_ERROR` from `manageLivestock` line 425.

---

## Resolved since prior audit

The prior report file was absent from the target folder at the start of this run; the following statuses come from the prompt's "Current implementation notes (post-remediation)" (**historical**) and were re-derived from current source (**source-verified**):

| Prior ID | Historical claim | Current-source verification | Status |
|---|---|---|---|
| BF-01 | `livestockSaleGate` called before mutation at every livestock sale outlet with `evasionFinePosted` echoed | Seven call sites enumerated in `standstill-and-sale-gates.md` (registry-livestock.ts 2648, markets.ts 1533, animal-care.ts 1283, registry-livestock-sales.ts 419/1392, registry-livestock-depth.ts 285/528); each checks `!gate.allowed` before `removeHeadAndValue`/posting and echoes `evasionFinePosted` | **Resolved** |
| BF-02 | `postEvasionFine` also called by the movement-permit handler, once-keyed by movement id | `registry-livestock-followups.ts#movementFollowup` line 284 calls `postEvasionFine(priced, movementEvasionFromHerd(permit.herd))`; `sale-gate.ts#postEvasionFine` 350-380 keyed by `livestockEvasionFineOnceKey(movementId)` and `extendedSystems.livestockEvasionFines` | **Resolved** |
| BF-03 | `appendHerdMovement` retains `purchaseOnFile.certificateId` after ring eviction; `issueMovementCertificate` persists `evasionMarker` | `livestock-movements.ts#appendHerdMovement` 167-192 re-inserts earliest purchase and preserves `certificateId`; `#issueMovementCertificate` 330-335 stamps `evasionMarker`; `#movementEvasionFromHerd` 484-511 reads marker then note fallback | **Resolved** |
| Prior open (Medium) | Standstill trace-back radius skipped for non-poultry when premises distance unresolved; only avian flocks fail closed | Confirmed and broadened: no handler supplies `distanceToInfectedPremisesMiles`; ASF/PRRS radius never enforced; non-avian herds fail open | **Re-opened as BF-BIO-01 (High)** |

Note: `MOVEMENT_RECORD_CAP` in `src/farmbench/engine/livestock-cohorts.ts` (line 71) remains a legacy constant with no callers; the live cap is `HERD_MOVEMENT_CAP = 256` in `livestock-movements.ts` (line 57). This matches `lat.md/nutrient-herd-detail.md` 43-45 and is not a finding.
