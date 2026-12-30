# Stage 3 — Breeding windows

`manage_livestock action=breed method=natural|ai`, `action=pregnancy_check` and
`action=parturition`; species windows, rebreeding delay, gestation units,
heat/conception rolls, semen/tank costs, scheduled birth identity, and Night
gestation advancement.

## Verdict

**Partially functional** (source-verified; not runtime-probed).

- `BREEDING_WINDOWS` (cow 450 d / 2.5 / 283; ewe 240 / 2.5 / 147; doe 240 / 2.5 /
  150; sow 240 / 2.5 / 114), `breedingReady`, `advanceGestation` and
  `advanceHerdGestation` are real and called on Night
  (`livestock-tick.ts:787`).
- `breed` validates species, already-bred, rebreeding, age/condition, method; AI
  charges `SEMEN_FEES_CENTS` and rolls `conceptionProbability` on the
  `breeding.conception` stream; both `natural` and `ai` fail with
  `CONCEPTION_FAILED` and leave the herd open.
- `pregnancy_check` charges 1,500 c and records a health-task outcome.
- **Defects:** (a) exported `manage_livestock` schema omits `method` (F-BG-05);
  (b) manual `parturition`/`assist_birth` reset `daysSinceBirth` to 0 (F-BG-03);
  (c) Night calving does not apply parental EPDs (F-BG-02); (d) `get_herd_status`
  `calvingDue` ignores ET scheduled rows (F-BG-09).

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed — tool & actions | Pass | `manage_livestock`; `breed`/`pregnancy_check`/`parturition` dispatch via `HUSBANDRY_ACTION_HANDLERS` (`registry-livestock-husbandry.ts:1617`) | source-verified |
| Exposed — `method` argument advertised | **Fail** | `exportToolSchemas()` for `manage_livestock` has 178 properties and does **not** include `method`, `sireId` camel, `heatDetection`, `nitrogenTankLevelPct`, `breedingSpecies`; validation migration schema still accepts them | source-verified |
| Reachable — species/age/condition/status | Pass | `breedingSpeciesForHerd` excludes feedlot (returns `FEEDLOT_NOT_BREEDABLE`) and non-gestating species; `breedingReady` gate; rebreeding and sow interval gates | source-verified |
| Executed — natural/AI authority | Pass | `breedLivestock` ignores caller `gestationDays` (echoes `ignoredArgs`); `method` defaults `natural`; conception from `conceptionProbability`; AI posts `veterinary`/`cash` debit | source-verified |
| Executed — `pregnancy_check` | Pass | `pregnancyCheckLivestock` charges 1,500 c, calls `recordHealthTaskOutcome('preg_check')`, returns `bred/daysBred/dueInDays` | source-verified |
| Executed — `parturition` | **Partial / defect** | `parturitionLivestock` writes offspring via `writeHerdCalvingGenetics` and clears the ET stamp, but sets `daysSinceBirth: 0` (F-BG-03) | source-verified |
| Effective — Night gestation advancement | Pass | `advanceHerdGestation` called each Night (`livestock-tick.ts:787`), returns `head` and `breeding`; `gestationLossProbability` seeded loss path reopens dam with no birth; litter accumulator converges on 1.5 ewes | source-verified |
| Effective — parent/offspring genetics at Night birth | **Fail** | `livestock-detail-tick.ts` `calveAnimals` is called without `records`/`sireEpds`/`damEpds` and never reads `embryoDonorGenetics` (F-BG-02) | source-verified |
| Effective — scheduled birth identity | Partial | `breed` writes `BREED-<herd>-<year>-<day>` and `forecastOnly:true`; night birth is driven by `breeding.daysBred`, not the scheduled row; `calvingDue` filter matches `BREED-<herd>-` only, so ET (`BREED-ET-...`) is hidden (F-BG-09) | source-verified |
| Observable — rejection codes | Pass | `VALIDATION_ERROR`, `PRECONDITION_FAILED` (guardian dog), `FEEDLOT_NOT_BREEDABLE`, `REBREEDING_TOO_SOON`, `BREEDING_NOT_READY`, `INSUFFICIENT_FUNDS`, `CONCEPTION_FAILED`, `NOT_DUE`, `DYSTOCIA_LOSS` | source-verified |
| Settled/durable | Pass | AI fee and assist/parturition fees post to ledger; `finance.cashCents` reconciled; colostrum stamp persisted | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tool/actions | `manage_livestock` `action=breed` (`method`), `pregnancy_check`, `parturition` (`assist`), `assist_birth` |
| Exact schema | `manage_livestock` exported schema omits `method` etc.; validation uses `validationSchemaFor('livestock', true)` which accepts them; `breed` default method `natural` |
| Registration | `livestock.ts#livestockToolEntries` (phase M/A/E, `available: livestock.length>0`) → `manageLivestock` |
| Handler | `breedLivestock`, `pregnancyCheckLivestock`, `parturitionLivestock` in `registry-livestock-husbandry.ts` |
| Engine | `livestock-breeding.ts#BREEDING_WINDOWS`, `#breedingReady`, `#advanceGestation`, `#advanceHerdGestation`, `#gestationLossProbability`, `#thiConceptionPenalty`; `livestock-ration.ts#conceptionProbability` |
| Night caller | `livestock-tick.ts#advanceHerdForTick` line ~787 calls `advanceHerdGestation` |
| Persisted state | `herd.breeding{status,daysBred,species}`, `herd.breedingInputs`, `herd.litterAccumulator`, `herd.colostrum`, `scheduled` (`forecastOnly`), `state.genetics.records` |
| Invariants | `assertStateInvariants` → `assertAdvancedSystemsState` (individuals unique ids, ledger unique ids); `assertGenetics` |
| Observation | `get_herd_status` `breeding`, `calvingDate`, `calvingDue`; `advanceHerdGestation` emits no alert, tick notices cover HERD_ATTRITION etc. |
| Ledger/NAV | AI fee debit `veterinary`, credit `cash`; heritage `defaultCullPriceCentsPerHead` → `cullValueCents` |
| Source symbols | `breedLivestock`, `pregnancyCheckLivestock`, `parturitionLivestock`, `assistBirthLivestock`, `advanceHerdGestation`, `advanceGestation`, `BREEDING_WINDOWS`, `writeHerdCalvingGenetics`, `calveAnimals` |

## Notes and gaps

- The `method` argument is a hard gate failure for "exposed": the provider
  schema is closed and does not advertise it (F-BG-05).
- After a manual `parturition`, `daysSinceBirth` becomes 0. Because
  `breedLivestock` treats `daysSinceBirth` as the readiness age (450 d for cow),
  the same herd returns `BREEDING_NOT_READY` for 450 days — longer than the
  audit horizon (F-BG-03).
- On the Night path the dam's age is intentionally preserved (see the comment in
  `advanceHerdGestation`), so the two birth paths disagree.
- The ET donor stamp is cleared in all three birth paths (see also
  [findings-and-fixes.md](findings-and-fixes.md) — the historical "never cleared"
  F-BG-09 is fixed in current source; the surviving defect is that the stamp is
  never applied on Night).
- No runtime probe was run; see [verification.md](verification.md).
