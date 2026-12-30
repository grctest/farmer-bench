# 01 — Orientation

## Scope

Discover base acres, APH, planted history, filed acres, election/report/payment deadlines, stacking state, and enabling tools using `get_fsa_payment`, `get_field_status`, `get_observation`, and `get_upcoming_obligations`. Verify deadlines appear before they pass and that leased ground is represented consistently.

## Evidence matrix

| Concern | Public tool / action | Schema (keys admitted) | Registration & availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Base acres / APH | `get_fsa_payment` (`programId:'arc_plc'`, `crop`) | generated via `finance` fallback: `programId`, `program`, `crop`, `crop_id`, `commodity`, `spotCheck`, `yearIndex`, `year` | one entry, `finance`, phase `*`, read-only, provider-visible, no domain prerequisite | `financeToolEntries` order 37 | none (read) | n/a | reads `state.programs.baseAcres[crop]`, `state.programs.aph[crop]`, `filedAcreageFor`, `fsaPlantedAcresForCrop` | returns `baseAcres`, `plantedAcres`, `plantedSource`, `filedAcres`, `aceageSpotCheck`, `eligibilityReasons`, `documentsComplete` | none | `src/farmbench/engine/fsa.ts#fsaPaymentReadout`; `src/farmbench/tools/registry/finance.ts#financeToolEntries` | `source-verified` |
| Program roster readout | `get_programs` | hand-written `observe` read (no args) | one entry, `observe`, phase `*`, read-only | `observeToolEntries` order 30 | none | n/a | reads `programsState.applications`, `funds` | `programs[]` FSA block only for crops already elected; `deadlines`, `signupWindow`, `enablingTools` | none | `src/farmbench/tools/registry/observe.ts` (`get_programs`, line 1406) | `source-verified` |
| FSA deadlines | `get_upcoming_obligations` | `horizonDays`/`horizon_days`, `dry_run` | one entry, `finance`, phase `*`, read-only | `financeToolEntries` order ~26.x | none | n/a | derives from clock + constants | `deadlines` includes `fsa_election`, `fsa_acreage_report`, `fsa_payment`; also `deadlineBasis: 30`, `electionDeadlineDay`, `programSignupWindow` | none | `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines` (line 260) | `source-verified` |
| Observation deadlines | `get_observation` | provider read | one entry, `observe`, phase `*` | `observeToolEntries` order 30-ish | none | n/a | `deadlineObservation` | FSA deadline rows appear **only after** an `arc_plc:` election exists; shows `fsa:election` (dynamic) and `fsa:election_basis` (30) | none | `src/farmbench/engine/observe-alerts.ts#deadlineObservation` (lines 1216–1245) | `source-verified` |
| Planted history | `get_field_status` | `fieldId`/`field_id` | one entry, `observability`, phase `*`, read-only | `registry/observability.ts` order 7.x | none | n/a | reads `field.cropStand`, `field.fieldHistory` | per-field stand/history | none | `src/farmbench/tools/registry/observability.ts` (`get_field_status`, line 504) | `source-verified` |
| Leased ground | scenario + `file_acreage_report` cap | n/a | n/a | `file_acreage_report` uses `farmAcreageForAid` over `state.fields` | n/a | n/a | opening field is on a leased parcel (`scenario.ts` lease id, 40 acres) | `get_field_status`/`get_observation` expose the leased field | none | `src/farmbench/engine/disaster-aid.ts#farmAcreageForAid`; `src/farmbench/engine/scenario.ts` line 550+ | `source-verified` |

## Verdict for this stage

**Partially functional.** The per-crop readout and obligation deadline wall work and disclose enabling tools (`apply_grant`, `file_acreage_report`, `close_program_documents`, `get_fsa_payment`). Two gaps:

1. **Base-acre / APH discoverability before an election (F-08, Medium).** `get_observation` publishes no `programs` block at all (no `baseAcres`/`aph` / filed acres); `get_programs` only lists FSA rows for crops that already have an `arc_plc:` election. Before the first election the only way to learn which crops carry base acres is to call `get_fsa_payment` once per candidate crop and read `baseAcres`. `get_upcoming_obligations` does disclose the three FSA deadlines, so deadlines are visible before they pass, but they carry the day-30 basis beside the dynamic window (F-02).
2. **A-01 deadline authority contradiction (F-02, High).** `get_upcoming_obligations` returns `deadlineBasis: FSA_DEADLINE_BASIS_DAY` (=30) beside `electionDeadlineDay` and `programSignupWindow` (259–345); `deadlineObservation` emits both `fsa:election` (dynamic) and `fsa:election_basis` (30) for the same obligation; `fsaEligibility` still tests against `FSA_ENROLMENT_DEADLINE_DAY` (=30).

## Trace notes

- `get_fsa_payment` is registered exactly once at `src/farmbench/tools/registry/finance.ts:1914` (order 37, domain `finance`, action `get_fsa`, phase `*`); no duplicate or placeholder registration.
- `get_upcoming_obligations` is registered once at `src/farmbench/tools/registry/finance.ts:1192`; its `upcomingNamedDeadlines` always adds the three FSA rows (lines 272–278).
- `get_field_status` (line 504) and `get_observation` (line 328) are read-only `observe`/`observability` entries.
- Opening scenario (`scenario.ts:788`): base acres corn 20, soybean 16, winter_wheat 4; APH corn 180, soybean 55, winter_wheat 65; one 40-acre leased field (`parcelId` = lease id). `farmAcreageForAid` sums `field.acres` + `field.pastureAcres` over held fields, so lease-only acres are counted consistently.
- `get_observation` has no FSA alert unless `state.programsState.applications` already contains an `arc_plc:` key (`observe-alerts.ts:1228`).
- Evidence class: `source-verified`; runtime path not re-probed.

