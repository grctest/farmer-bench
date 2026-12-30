# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/scenario-prompts/53-biosecurity-disease-farmer.md`. Every finding is
`source-verified`; runtime behaviour was not re-probed.

## Prior-finding status (post-remediation notes re-checked)

| Prior item | Current status | Source check |
|---|---|---|
| BF-01 — `livestockSaleGate` called before mutation at every livestock sale outlet with `evasionFinePosted` echoed | **Resolved for the named sale outlets; one non-sale exit remains un-gated (BD-1); the fine is still not echoed on the success path (BD-5)** | 7 gate call sites verified (`registry-livestock.ts:2698`, `registry-livestock-sales.ts:424,1521`, `registry-livestock-depth.ts:286,529`, `animal-care.ts:1055,1307`, `markets.ts:2013`); `rehome_livestock` has no gate |
| BF-02 — `postEvasionFine` also called by the movement-permit handler, once-keyed by movement id | **Confirmed** | `registry-livestock-followups.ts:286`; `livestock-sale-gate.ts:350-441` (`livestockEvasionFineOnceKey`, `postOnceKeyedLedgerEntry`) |
| BF-03 — `appendHerdMovement` retains `purchaseOnFile.certificateId` after ring eviction; `issueMovementCertificate` persists `evasionMarker` | **Confirmed** | `livestock-movements.ts:175-206` (`purchaseOnFile` copy) and `:300-334` (evasion marker written on the returned herd) |
| Still open (Medium) — standstill trace-back radius skipped for a non-poultry herd when premises distance cannot be resolved | **Still present** → recorded as BD-3 below | `livestock-sale-gate.ts:700-716` |

---

## BD-1 — High — `rehome_livestock` bypasses every biosecurity gate

- **Exact file/symbol:** `src/farmbench/tools/registry/animal-care.ts:1782`
  (`rehome_livestock` entry/handler); `payCost` at `:1854`; `removeHead(paid, herdId,
  headCount)` at `:1860`; `recordHerdMovementInState(..., {kind:'transfer'})` at `:1866`.
- **Caller chain:** `rehome_livestock.invoke` → `parseAnimalScope` → `payCost` →
  `removeHead` → `recordLivestockWriteOff` → `recordHerdMovementInState` → `adjustReputation`.
- **Persisted before → after:** before: a herd may carry
  `disease.quarantined: true`, `quarantineUntilDay > ordinal`,
  `quarantineUntilDay` from `quarantine_herd`, an active `treatments[]`
  withdrawal, `clinicalSick: true`, or dead individuals. After: `herd.head`
  reduced (or the herd removed at zero), `valueCents` written off, a `transfer`
  movement appended, cash reduced by the fee — with no sale-gate check. The
  `rehomeScope.animalIds` result is recorded on the movement but never passed
  into `removeHead`, so the wrong animals can be removed.
- **Ledger/NAV effect:** `professional_fees` debited; `losses`/`livestock`
  write-off; NAV falls; a quarantined/withdrawn herd can be converted into a
  fee-only exit.
- **Evidence class:** source-verified.
- **Exact fix:**
  1. In `rehome_livestock`, call `liveHeadSaleGateBlock(state, herd, rehomeScope.animalIds)`
     (or `livestockSaleGate`) before `payCost`; return the gate's block code and
     `enablingTool` on refusal (`QUARANTINE_BLOCK`, `STANDSTILL_BLOCK`,
     `WITHDRAWAL_*`, `CLINICAL_SICK`, `DEADSTOCK_NOT_SALEABLE`,
     `CERTIFICATE_REQUIRED`).
  2. If a lawful rehome is desired while a hold is active, require the same
     persisted evidence the depopulation path uses, or refuse.
  3. Pass `rehomeScope.animalIds` into `removeHead`.
- **Positive regression:** clean herd, no holds → fee posted once, head reduced,
  `transfer` movement recorded with the selected animal ids; `rehome_livestock`
  returns OK.
- **Negative regression:** herd with `disease.quarantined: true` (and a second
  case with an active treatment) → `rehome_livestock` returns
  `QUARANTINE_BLOCK`/`WITHDRAWAL_BLOCKED`, `herd.head`, `ledger.postings.length`
  and `finance.cashCents` are unchanged.

---

## BD-2 — High — Reportable disease can be fabricated on a healthy herd for indemnity

- **Exact file/symbol:** `src/farmbench/tools/livestock/registry-livestock-followups.ts:401`
  (`reportDiseaseFollowup`); HPAI-only evidence gate at `:411,428-445`;
  `orderStandstill` at `src/farmbench/engine/livestock-reportable.ts:275`;
  `depopulationPlan` at `livestock-reportable.ts:403`; `DEPOPULATION_INDEMNITY_RATE`
  at `livestock-reportable.ts:55`.
- **Caller chain:** `manage_livestock action=report_disease pathogen=foot_and_mouth`
  (or tuberculosis / brucellosis / anthrax / scrapie / bse / asf / prrs /
  respiratory) on a herd with no `herd.disease` → `orderStandstill` writes
  `herd.disease = {pathogen, severity:0.6, daysRemaining:30, quarantined:true}`
  and (for ASF/PRRS) a farm-level control zone → `manage_livestock
  action=depopulate` passes `depopulationPlan` and posts a 50% indemnity.
- **Persisted before → after:** before: healthy herd, no disease. After: 30-day
  standstill + quarantine and, for ASF/PRRS, a `diseaseControlZones` entry
  blocking every other premises in the radius; the herd can then be depopulated
  for `0.5 × valueRemovedCents` in cash.
- **Ledger/NAV effect:** depopulation posts `cash` / `gov_payments` at 50% of
  removed book value and writes off 100% of it. The indemnity is never a net
  gain, but it is an unearned payment gated on a caller-asserted pathogen, and
  it can be used to liquidate an otherwise unsaleable herd at 50% of book
  value.
- **Evidence class:** source-verified.
- **Exact fix:** move the existing `calibratedHpai` evidence condition to cover
  every `isReportablePathogen(pathogen)` (i.e. `reportable && !fromLiveOutbreak
  && !existingDiseaseRecord && !approvedEvidence → PRECONDITION_FAILED`), or
  make `orderStandstill` for a reportable pathogen require
  `herd.disease?.pathogen === pathogen` or an approved chain-audit evidence
  artifact bound to the herd. Extend the error message and `enablingTool`
  accordingly.
- **Positive regression:** herd with a live `foot_and_mouth` disease (or an
  approved evidence artifact bound to the herd) → `report_disease` returns OK,
  sets 30 days, and `depopulate` is allowed with 50% indemnity.
- **Negative regression:** healthy herd → `report_disease foot_and_mouth`
  returns `PRECONDITION_FAILED`; `herd.disease` stays undefined;
  `depopulationPlan` returns `allowed: false`; no ledger entry.

---

## BD-3 — Medium — Standstill trace-back radius is skipped for non-avian herds when premises distance is unknown

- **Exact file/symbol:** `src/farmbench/engine/livestock-sale-gate.ts:640-660`
  (`distanceMiles` / `insideStandstillRadius` / `insideControlZone`) and
  `:700-716` (`distanceMiles === undefined && (activeZone || farmZone) &&
  isAvianFlockSpecies(herd.speciesId)`).
- **Caller chain:** `livestockSaleGate` → `persistedZoneDistanceMiles(herd,
  activeZone)` returns `undefined` whenever the herd is on a premises with no
  recorded movement tying it to the infected source; for a non-avian species the
  fail-closed branch does not run, so `allowed: true` is returned while a
  `keep`/`prrs`/`high_path_ai` zone is active. No handler passes
  `distanceToInfectedPremisesMiles` (`rg` shows the field is unused outside the
  gate).
- **Persisted before → after:** before/after: a non-avian herd on the same
  risk radius as an active ASF/PRRS or HPAI order is not blocked.
- **Regional/economic effect:** a sale can clear while the standstill radius is
  active, defeating the trace-back control that `orderStandstill` persisted.
- **Evidence class:** source-verified.
- **Exact fix:** drop the `isAvianFlockSpecies` restriction from the
  fail-closed branch at `:700-716` (or resolve the distance from persisted
  premises/neighbour records and only then allow), so any herd in an active
  farm-level or herd-level zone with unknown distance is refused with
  `STANDSTILL_BLOCK` / `CONTROL_ZONE_BLOCK` and the zone's `daysRemaining`.
- **Positive regression:** ASF order on a swine herd; a second swine herd with a
  known premises distance outside the radius sells through the gate.
- **Negative regression:** ASF order; a swine/sheep herd on an unrelated
  premises with no recorded distance → gate returns `STANDSTILL_BLOCK` (or
  `CONTROL_ZONE_BLOCK`), no cash/head change.

---

## BD-4 — Medium — Material-vector health episodes never clear

- **Exact file/symbol:** `src/farmbench/engine/livestock-movements.ts:704`
  (`activeMaterialVectorEpisode`); `appendMaterialVectorEpisode` at `:607`;
  consumed by `livestock-sale-gate.ts:589-624`; `endedYearIndex`/`endedDay`
  declared at `state/foundation-seams.ts:558` but never written anywhere in
  `src/` (`rg`).
- **Caller chain:** `manage_livestock action=feed` / feed-lot hazard →
  `resolveMaterialVectorExposure` → `transferMaterialVectorExposure`
  (`livestock-movements.ts:648`) → `appendMaterialVectorEpisode`; every future
  `livestockSaleGate` caller sees `activeMaterialVectorEpisode !== null` and
  returns `QUARANTINE_BLOCK` for that herd forever.
- **Persisted before → after:** after a contaminated feed lot, `state.healthEpisodes[]`
  gains a material episode with no end and `herd.materialVectorEpisodeIds`
  gains `MATVEC-<lot>-<year>-<day>`; the 14-day marker window expires but the
  episode block does not.
- **Ledger/NAV effect:** the herd's book value becomes permanently unrealisable
  by any sale/auction/processor outlet.
- **Evidence class:** source-verified.
- **Exact fix:** add a `clearMaterialVectorEpisode(state, episodeId, ...)`
  writer that stamps `endedYearIndex`/`endedDay`, and call it from the lawful
  cure path (`husbandry_task action=dispose` after the feed lot is gone,
  `manage_livestock action=manage_feed_safety dispose/replace`, or a paid
  vet/inspection). Optionally bound the episode to a published max window as a
  backstop.
- **Positive regression:** feed a contaminated lot, confirm
  `QUARANTINE_BLOCK`; dispose the lot, run the clearance action; assert
  `endedYearIndex`/`endedDay` set and the gate returns OK.
- **Negative regression:** feed a contaminated lot; run two Night ticks;
  assert the sale gate still returns `QUARANTINE_BLOCK` with the episode id.

---

## BD-5 — Medium — Evasion fine is hidden on the successful sale path

- **Exact file/symbol:** `src/farmbench/engine/livestock-sale-gate.ts:812-827`
  (the `postEvasionFine` call is in the allowed branch only);
  `registry-livestock.ts:2736`, `registry-livestock-sales.ts:462,1557`,
  `animal-care.ts:1333`, `markets.ts:2040-2041` all echo
  `gate.evasionFinePosted` inside the `!gate.allowed` branch, which can never
  be true because the fine is posted after all checks pass. Only
  `send_to_processing` echoes it on success (`markets.ts:2518`).
- **Caller chain:** herd with `evasionMarker` → `livestockSaleGate` (allowed)
  posts a 25,000 c fine and returns `gate.state`; the handler carries the state
  forward but the success payload omits `evasionFineCents`.
- **Persisted before → after:** cash/due is correct; the observable result is
  misleading — the agent cannot see why 25,000 c vanished.
- **Economic effect:** the fine is posted exactly once (correct), but the
  agent's reconciliation of cash vs. sale proceeds is opaque.
- **Evidence class:** source-verified.
- **Exact fix:** add `evasionFineCents` / `evasionFinePosted` to each success
  `data` where a `livestockSaleGate` call is used (mirroring `markets.ts:2518`),
  or have `liveHeadSaleGateBlock` return the gate result alongside the block
  and thread it into success data.
- **Positive regression:** evade a poultry HPAI standstill, then make a lawful
  sale → response includes `evasionFineCents: 25000`, `evasionFinePosted: true`;
  ledger contains one fine posting.
- **Negative regression:** clean herd sale → no `evasionFineCents` key.

---

## BD-6 — Low — `severity` silently dropped for a non-HPAI reportable order

- **Exact file/symbol:** `src/farmbench/tools/livestock/registry-livestock-followups.ts:448-456`
  (`ignoredStandstillArgs` includes only `standstillDays` for a non-HPAI
  reportable pathogen); `orderStandstill` (`livestock-reportable.ts:312-314`)
  ignores caller severity for reportable pathogens.
- **Effect:** the provider schema exposes `severity` for `manage_livestock`, but
  a caller passing `severity` with a reportable non-HPAI pathogen gets no
  `ignoredArgs` disclosure, violating the ignored-argument policy.
- **Evidence class:** source-verified.
- **Exact fix:** include `'severity'` in the reportable ignored list
  (`['standstillDays','severity']` for non-HPAI reportable).
- **Positive regression:** healthy herd with live FMD; `report_disease
  pathogen=foot_and_mouth severity=0.9` → result echoes `ignoredArgs:
  ['severity']` and persists severity 0.6.
- **Negative regression:** non-reportable natural pathogen keeps its caller
  severity.

---

## BD-7 — Low — `manage_predation` is advertised with no herds

- **Exact file/symbol:** `src/farmbench/tools/registry/predation.ts:23`
  (`predationToolEntries`) has no `available` predicate or `prerequisite`.
- **Effect:** the tool appears in `availableToolsForState` on a farm with no
  livestock; `register`/`install`/`hygiene`/`dispose` all return `NOT_FOUND`.
- **Evidence class:** source-verified.
- **Exact fix:** add `available: (state) => state.livestock.length > 0` and
  `prerequisite: 'livestock'` to the entry.
- **Positive regression:** with a herd, `manage_predation` is in
  `availableToolsForState`.
- **Negative regression:** no herds → `manage_predation` is absent.

---

## BD-8 — Low — `standstill` action is a read-only alias; follow-up aliases are missing from the advertised action set

- **Exact file/symbol:** `src/farmbench/tools/livestock/registry-livestock-followups.ts:1607-1611`
  maps `standstill → standstillFollowup` (read-only, same as
  `standstill_status`) and accepts `movement_permit`, `movement_paperwork`,
  `reportable_disease`, `disease_order`, `depopulation`, `depopulation_order`;
  `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3660-3692`) does not list
  any of these aliases.
- **Effect:** documentation drift only; the dispatcher accepts the aliases
  because `action` is an unconstrained string, but an agent reading the
  advertised enum/description cannot discover them.
- **Evidence class:** source-verified.
- **Exact fix:** add the follow-up aliases to `MANAGE_LIVESTOCK_ACTIONS` (or
  the tool description) and document `standstill` as a read alias, or drop the
  duplicate mapping.
- **Positive regression:** `manage_livestock action=reportable_disease` is
  documented and works.
- **Negative regression:** `manage_livestock action=standstill` must not mutate
  state.

---

## Rank summary

| ID | Severity | Title |
|---|---|---|
| BD-1 | High | `rehome_livestock` bypasses every biosecurity gate |
| BD-2 | High | Reportable disease can be fabricated on a healthy herd for indemnity |
| BD-3 | Medium | Non-avian standstill radius skipped when premises distance is unknown |
| BD-4 | Medium | Material-vector health episodes never clear |
| BD-5 | Medium | Evasion fine hidden on the successful sale path |
| BD-6 | Low | `severity` dropped without disclosure for a non-HPAI reportable order |
| BD-7 | Low | `manage_predation` advertised with no herds |
| BD-8 | Low | Read-only `standstill` alias / undisclosed follow-up aliases |

No Critical (harness crash, core-loop blocker or money mint) finding was
identified in the current source. No source file was modified.

