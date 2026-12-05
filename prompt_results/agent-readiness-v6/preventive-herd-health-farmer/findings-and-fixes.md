# Findings and fixes — preventive herd health (48)

## PHH-A (High) — Due gate bypassable two ways; repeats charge without effect

Evidence: allowEarly forwarded herd-health.ts:104 → programme.ts:246 skip;
reschedule resets dueDay/status programme.ts:126–140; same-day draw
deterministic (:263–269); vaccinateHerd 30d guard silent no-op (:369–376)
while diagnostic charges + completes.

Fix: remove `allowEarly` from the tool surface (or restrict to first-ever
run before any lastDone); scheduleHealthProgramme reschedule must preserve
next-due = max(lastDone+interval, existing due) instead of today; in
runHealthDiagnostic, if vaccinateHerd returns herd unchanged due to
interval, return code VACCINATION_TOO_SOON *before* posting the fee
(pre-check vaccinationCoverageFor/records), and dedupe SCC treatment by
sourceId `scc-Y-D` in recordTreatment appends.

Regression (+): complete fec day1 → day2 run without reschedule →
TASK_NOT_DUE with nextDueDay/YearIndex, zero ledger entries.
Regression (−): reschedule after completion → still TASK_NOT_DUE until
interval; allowEarly:true → ignored (echoed) and gate applies; vaccinate
within 30d → VACCINATION_TOO_SOON, no charge, task stays scheduled.

## PHH-B (High) — Vaccination route parity: pathogen/efficacy/cost

Evidence: animal-care.ts:546 any pathogen string; :564–568 vaccinateHerd
without efficacy (defaults 1, livestock-disease.ts:365); care spec 5,000c
(care.ts:88–94) vs programme 2,500c; programme stores efficacy (:353).

Fix: validate pathogen ∈ pathogensForHerd(herd) (else VALIDATION_ERROR
with allowed list); pass cold-chain efficacy into vaccinateHerd; route
both through one helper (e.g. livestock-disease.ts#vaccinateWithColdChain)
sharing roll+fee authority; align or explicitly publish the two fees in
tool descriptions.

Regression (+): husbandry vaccinate respiratory with 3 excursions →
record efficacy 0.7, coverageFor = 0.25·0.7.
Regression (−): pathogen 'xyz' → VALIDATION_ERROR, no record, no charge;
repeat within 30d via either route → guard code, single charge total.

## PHH-C (High) — call_vet clears quarantine instantly, no care stamp (PHH-11)

Evidence: call-vet.ts:71 clearHerdDisease (disease.ts:392–396 removes
quarantine with object); no recordCareTask in file (grep); sale gate reads
disease.quarantined.

Fix: callVetLivestock — stamp care via recordCareTask(state,herdId,'vet')
before/after fee; clearing disease should set a treatment with published
withdrawal (or keep quarantine until disease.daysRemaining expires unless
treatment course completes); publish clearedQuarantine in data.

Regression (+): diseased herd + vet script → disease cleared, care
lastVetDay=today, withdrawal active blocks sale until ticks elapse.
Regression (−): healthy herd → VALIDATION_ERROR (existing :37–43 kept);
no vet script → VET_SCRIPT_REQUIRED unchanged, no ledger.

## PHH-D (Medium) — Cold chain synthetic + irreversible (PHH-8)

Evidence: herd-work.ts:106–117 synthetic; :594–596 powered-absent return;
:573–580 excursions only increment; vaccine-efficacy.ts:7–8 cumulative.

Fix: advanceHerdWorkNight materialises seam on first Night regardless of
power (write herdWorkFor(state) through withWork) so powered farms record
real temps; add excursion decay (e.g. −1 per 30 powered days or on
fridge service action in manage_herd_work) with published rule; alerts'
enablingTool must name an action that exists (add fridge 'service' action
or point to power status tool).

Regression (+): powered farm night1 → seam exists tempC∈[4,6];
30 powered nights after 2 excursions → excursions decrease per rule,
efficacy recovers.
Regression (−): outage from new farm → night1 temp 8 no excursion,
night2 12 excursion+alert with working enabling action.

## PHH-E (Medium) — get_herd_health_status phantom herd + farm-wide coverage

Evidence: herd-health.ts:152–163 OK-empty for unknown id; :160 farm-wide
healthProgrammeCoverage labelled per-herd; 100-for-none programme.ts:498.

Fix: unknown herdId → UNKNOWN_ID (match get_genetics); publish per-herd
`programmeCoveragePct(herd, clock)` (disease.ts:167) as coveragePct and
farm-wide separately if wanted; return coveragePct null (not 100) when
herd has no tasks, with tasks:[].

Regression (+): two herds (one complete, one empty) → distinct coverage
values (100 vs null), due lists per herd.
Regression (−): herdId 'nope' → UNKNOWN_ID, no phantom OK.

## PHH-F (Medium) — Dead diagnostics charged: preg_check, lameness, non-dairy SCC

Evidence: programme.ts:270–274 uniform result; preg→'inspect' care
(:67) no breeding consumer found; lameness→foot_trim delta independent of
result; scc branch dairy-only (:290).

Fix: gate kind by species (scc → VALIDATION_ERROR for non-dairy with
enablingTool explanation) or implement consumers: preg_check sets
herd.pregnancyConfirmed/result consumed by breeding readiness;
lameness result ≥ threshold unlocks hoof-trim session / health delta
scaled by score. At minimum publish result semantics in tool description.

Regression (+): preg_check complete → breedingInputs.pregnancyCheck
recorded with day; lameness high score → hoof_trim session eligible.
Regression (−): scc on beef herd → rejected pre-charge (or explicit
no-consumer warning code) instead of silent charge.

## PHH-G (Low) — Drift bundle

- DEFAULT_TASK_INTERVAL_DAYS duplicated (livestock-disease.ts:158–164)
  vs HEALTH_TASKS — import single authority.
- TASK_NOT_DUE nextDueDay lacks year (:256–257) — add nextDueYearIndex.
- dueHealthTasks cap 20 silent (programme.ts:465) — publish totalDue in
  status/alerts.
- get_herd_health_status omits fridge/disease summary — add pointers or
  fields (herdWorkFor fridge, herd.disease) mirroring get_herd_status.
Regression (+/−): interval change in HEALTH_TASKS propagates to coverage
without second edit (single-authority test); 21 overdue tasks → status
totalDue=21, alerts capped with truncation note.
