# Stage 4 — Vaccination routing

Gate verdict: **Partially functional with High parity defects**
(source-verified). Three routes to vaccinate/cure price and record the
same act differently; only the programme route stores cold-chain efficacy.

## Evidence matrix

| Route | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `run_herd_diagnostic kind=vaccinate` | herd-health 94.2 | runHealthDiagnostic vaccinate branch | vaccinateHerd(respiratory) if cold roll passes; task complete; care stamp | disease Night consumes coverage | vaccinations[] (pathogen, expiry+1y, efficacy), healthProgramme task | vaccineEfficacy/Effective | 2,500c veterinary | herd-health-programme.ts:316-356,348-354; livestock-disease.ts:361-389 | source-verified | Partial |
| `husbandry_task task=vaccinate pathogen?` | animal-care | care handler vaccinate branch | recordCareTask + vaccinateHerd default efficacy | same | vaccinations[] any-pathogen, care ledger | vaccineEfficacy/Effective (roll only) | 5,000c care spec + wages | tools/registry/animal-care.ts:545-573; engine/care.ts:88-94 | source-verified | Partial (High parity) |
| `manage_livestock action=call_vet` | livestock | `callVetLivestock` | clearHerdDisease, health +10 | quarantine lifted immediately | disease removed; **no care record** | feeCents, clearedDisease | 8,000c×reputation veterinary | engine/livestock/call-vet.ts:22-99 | source-verified | Partial (High) |

## Trace

- **Programme route:** pathogen fixed 'respiratory' (HEALTH_TASKS :30);
  cold-chain roll `uniform(seed,'health.treatment',day, vaccine phase)` vs
  `vaccineEfficacy(nextState)` (:333–347); effective → `vaccinateHerd(...,
  efficacy)` stores bounded efficacy (:383). `vaccinateHerd` enforces
  30-day min interval per pathogen returning herd unchanged (:369–376) —
  but the diagnostic has already charged 2,500c and marks task complete
  with `vaccineEffective` possibly true while **no record was added**
  (silent no-op dose). Combined with allowEarly/reschedule, an agent can
  re-buy no-op doses. Medium.
- **Husbandry route:** pathogen = caller string default 'respiratory'
  (animal-care.ts:546) with **no allowlist** — any string (e.g. 'xyz')
  writes a vaccination record that `vaccinationCoverageFor` will never
  match to a real pathogen pool (HERD_PATHOGENS: respiratory/enteric/
  mastitis/lameness + dairy HPAI, livestock-disease.ts:15–28): paid,
  recorded, useless. Worse: `vaccinateHerd(candidate, pathogen, clock)`
  called **without efficacy arg** (:564–568) → record.efficacy defaults 1
  (:365) even when the cold-chain roll used a degraded efficacy to decide
  effectiveness — coverage computation then credits full 0.25/dose.
  Cost 5,000c (care spec) vs programme 2,500c for the same act. High parity.
- **Call-vet route:** requires vet script (`vetScriptFor(...,'vet_visit')`
  else VET_SCRIPT_REQUIRED + enablingTool issue_vet_script, call-vet.ts:30–36);
  refuses healthy herds (:37–43); fee 8,000c reputation-scaled (:44–52);
  `clearHerdDisease` removes the whole disease object incl. quarantine
  (:71, livestock-disease.ts:392–396) and health +10. **No recordCareTask**
  call anywhere in the file (grep-verified absence) — PHH-11 confirmed:
  care ledger (lastVetDay, neglect penalties, diagnostics) does not see
  vet visits via this route, while husbandry 'vet' care task (15,000c,
  care.ts:121–127) does stamp. Instant quarantine lift also reopens sale
  the same day (sale gate reads disease.quarantined) — treatment
  withdrawal still applies via treatments, but a disease with no
  treatment record clears free of withdrawal. High/Medium.
- **Duplicate protection:** programme `vaccinateHerd` 30d interval ✓;
  husbandry route shares engine fn ✓ (same guard); care-task same-tick
  dedupe (care.ts:534) ✓. Cross-route same-day: programme then husbandry
  — vaccinateHerd's 30d guard blocks second *record* but both charges post
  (programme 2,500 + care 5,000 + wages). Double-charge window: Medium.

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective — coverage consumed at
Night (stage 6) but efficacy/pathogen integrity route-dependent ·
Observable ✓ (fields published) · Settled ✓ per route (once) · Repeatable —
30d guard inside engine, bypassable charges around it.
