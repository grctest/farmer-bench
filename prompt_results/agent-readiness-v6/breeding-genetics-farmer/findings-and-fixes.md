# Findings and fixes — breeding genetics (47)

## BG-A (High) — daysSinceBirth used as breeding age

Evidence: husbandry.ts:318 `readinessAge = herd.daysSinceBirth ?? minAge`;
advanced-reproduction.ts:100 same; reset at calving
livestock-breeding.ts:310; increment livestock-tick.ts:987.
Fix: engine/livestock-breeding.ts + both callers — use persisted animal age
(`herd.ageDays` / cohort ageDays) with assumed-mature fallback; keep
daysSinceBirth solely for rebreedingStatus voluntary-wait logic.
Regression (+): mature herd (ageDays 600) calves day 284, rebred day 330
(voluntary wait satisfied) → OK breed.
Regression (−): genuinely young herd (ageDays 200, daysSinceBirth 900)
→ BREEDING_NOT_READY under-age, not silently ready.

## BG-B (High) — Inbreeding ceiling and sire validity absent at breed time

Evidence: breedLivestock (husbandry.ts:219–639) contains no
pedigreeInbreedingPct/selectMatings call; unknown sire → EPD 0 fallback
(genetics.ts:174–187); ceiling only in advisory selectMatings (:330).
Fix: in husbandry.ts#breedLivestock, when sireId non-empty: resolve sire
record (ledger or catalog); unknown/off-species → UNKNOWN_ID/
VALIDATION_ERROR; compute pedigreeInbreedingPct(records, sireId, herdId dam
record) and reject `INBREEDING_CEILING` when ≥ DEFAULT_MAX_INBREEDING_PCT
(6.25) unless explicit override arg with published fee.
Regression (+): unrelated catalog sire → breed OK, sire record banked once.
Regression (−): sire sharing both parents (pedigree ≥6.25) → rejected, no
fee charged, herd still open; forged sireId 'ghost' → rejected, not
default-weight fallback.

## BG-C (High) — Embryo donor genetics never consumed; stamp sums EPDs

Evidence: donorGeneticsStamp sums (advanced-reproduction.ts:319–323);
writeHerdCalvingGenetics (cohorts.ts:1381) sole consumer has no caller
(grep); live paths advanceHerdGestation/calveAnimals ignore stamp.
Fix: (1) donorGeneticsStamp → average across donor records (or take dam
record); (2) wire consumption: in livestock-detail-tick.ts calving branch
pass herd.embryoDonorGenetics.epds as damEpds and records into
calveAnimals, and in herd mode apply stamp in appendDeltaGenetics rows;
delete or call writeHerdCalvingGenetics.
Regression (+): ET success donor milk EPD 1200 → offspring record carries
donor EPDs (averaged), sale-gate/auction premium reflects them.
Regression (−): natural breed (no stamp) → offspring EPDs from sire/dam
records only, stamp absent.

## BG-D (High) — Timed AI cannot select sire/semen

Evidence: schedule_sync_protocol tool args herdId+protocolId only
(advanced-reproduction.ts tool :27–39); Night conception uses 'standard'/
'synchronized' defaults (genetics.ts:886–924; engine :253–257 args {}).
Fix: accept optional sireId/semenSku at schedule time, persist on
SyncProtocolRecord, pass through advanceReproductionNight insemination
input; validate sire like BG-B.
Regression (+): schedule with catalog sire → Night bred herd's
breedingInputs.sireId = that sire; premium sire EPD affects projection.
Regression (−): schedule with unknown sire → rejection at booking, no fee.

## BG-E (Medium) — Detail-tick calving loses parent EPDs (records not passed)

Evidence: livestock-detail-tick.ts:416–428 calveAnimals opts omit records/
sireEpds/damEpds while livestock-cohorts.ts:1316–1324 resolves from them.
Fix: pass `records: input.genetics?.records` (thread through
HerdDetailTickInput) into calveAnimals; same for herd-mode delta rows
(epds from resolved sire).
Regression (+): breed with recorded sire (weaning EPD +20kg) in individual
mode → newborn birth_weight EPD reflects mid-parent.
Regression (−): no sire → EPD noise only, no crash (records undefined safe).

## BG-F (Medium) — ET same-day retry deterministically re-fails; no attempt cap

Evidence: draw keyed by (day, donor:recipient) (engine:369–377); no cap in
transferEmbryo (:334–448).
Fix: include recipient transfer count in draw index, and cap attempts per
recipient per day (e.g. 1/day code ET_ATTEMPT_LIMIT with enablingTool).
Regression (+): failed ET day1, retry day2 → new draw, may succeed.
Regression (−): second ET same pair same day → refused before charge.

## BG-G (Medium) — Genetics premium single-outlet; dual cull bases

Evidence: geneticsBookValueAdjustment only in depth auction
(depth.ts:160,319); sellLivestock uses defaultCullPriceCentsPerHead
(registry-livestock.ts:2596) with weight defaults 600kg etc.
(compared bases in stage 5).
Fix: apply the same adjustment seam at sell + processor pricing
(shared helper in livestock-sale-gate.ts#procedureAdjustedSaleCents style),
or document auction-only premium in tool descriptions with enabling hint.
Regression (+): superior herd sell → proceeds include premium within cap.
Regression (−): inbred herd (discount) → sell proceeds discounted, never
below zero.

## BG-H (Medium) — Ledger eviction deletes active founders; duplicate sire appends

Evidence: appendGeneticsRecord shift-oldest (cohorts.ts:976–985);
breedLivestock appends sire every breed (husbandry.ts:613–620);
get_genetics exposes no eviction signal.
Fix: dedupe by id in appendGeneticsRecord (replace/skip if id exists with
same herdId); eviction prefer dead→sold→culled→oldest *offspring*, never
active sire/dam with descendants; publish `archivedCount` in state.
Regression (+): breed same sire 5× → one sire record; pedigree still walks.
Regression (−): fill 401 active records → oldest offspring evicted logged,
active founders retained, invariant passes.

## BG-I (Low) — Drift bundle

- selectMatings `>=` ceiling vs "above" message (genetics.ts:330–331);
  own-vs-mating inbreeding precedence (:322–326) — reorder to
  inbreedingForPair first.
- ledgerBreedingCandidates fabricated age 730/condition 3
  (genetics.ts:595–600) — use record age or mark unknown and exclude from
  age/condition gates explicitly.
- ET forecast row dueYearIndex wrong when clamped (engine:426–437) — use
  ordinal math like breed (husbandry.ts:551–565).
- Sync succeeded=true while natural breed pre-empted (engine:271–295) —
  add `preempted` flag / succeeded=false with reason.
- get_genetics caller cullRate/mortalityRate drives replacementDue
  (depth.ts:827–837) — label advisory or drop caller rates.
- NB animal ids lack year (cohorts.ts:1337–1340) — include yearIndex.
Regression (+/−): sibling mating at exactly 6.25 → rejected with "at or
above ceiling" wording; undated dam record → recommendation carries
`ageUnknown:true` instead of silent 730d.
