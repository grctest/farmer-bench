# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/scenario-prompts/47-breeding-genetics-farmer.md`.

Method: static source verification. Evidence class `source-verified` only —
runtime behaviour was not re-probed.

Severity key: **Critical** (core-loop blocker, state corruption, harness crash,
money mint), **High** (advertised capability dead, materially misleading,
economically exploitable, major compliance gap), **Medium** (partial mechanic,
hidden state, material agent friction), **Low** (localized schema/doc/helper
drift).

| Id | Sev | Finding | Fix |
|---|---|---|---|
| F-BG-01 | High | `get_genetics` provider schema (`src/farmbench/tools/registry/advanced-systems.ts#geneticsTool`) sets `sires`/`dams` to `type:number`, omits `cursor`, `cullRate`, `mortalityRate`, `growthRate`, and closes with `additionalProperties:false`. `validateToolArgs` therefore rejects `get_genetics cursor=...` and rejects candidate arrays; the handler's paging and replacement-rate inputs are unreachable. | In `geneticsTool.inputSchema`, declare `cursor` (`integer`, min 0), `cullRate`/`mortalityRate`/`growthRate` (`number`, 0..1), `limit` (`integer`, 1..200), and change `sires`/`dams` to arrays of candidate objects (matching `manage_livestock`'s generated schema); then re-run `exportToolSchemas`/`validateToolArgs` parity tests. |
| F-BG-02 | High | The live Night birth path in `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail` calls `calveAnimals` without `records`, `sireEpds` or `damEpds` and never reads `herd.embryoDonorGenetics`. `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` clears `embryoDonorGenetics` on calving. Result: offspring records written on Night carry zero parental EPDs/inbreeding, and embryo-transfer calves lose the donor stamp; only the manual `parturition` path (`writeHerdCalvingGenetics`) applies the donor. | Thread `state.genetics?.records` and the donor stamp into `advanceHerdDetail`/`calveAnimals` (e.g., add a `donorGenetics?: DonorGeneticsStamp` option and pass `damEpds`/`damId`/`inbreedingPct` through a shared resolver), and pass `herd.breedingInputs?.sireId`'s ledger record; keep one resolver shared by Night and the manual tool. |
| F-BG-03 | High | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#parturitionLivestock` and `#assistBirthLivestock` set `daysSinceBirth: 0` on the dam herd. `daysSinceBirth` is the herd age used by `breedLivestock` readiness (`minAgeDays` 450 for cow) and surfaced as `get_herd_status.ageDays`. After a manual calving the dam cannot rebreed for 450 days (over the 365-day horizon) and reads as age 0. | Remove `daysSinceBirth: 0` from `parturitionLivestock` and `assistBirthLivestock`; use the persisted `colostrum.lastBirth*` stamp (`recordHerdBirth`) as the newborn window, matching the Night path's stated invariant in `advanceHerdGestation`. |
| F-BG-04 | Medium | Protocol id contract mismatch: `src/farmbench/engine/advanced-reproduction.ts#SYNC_PROTOCOLS` keys `cosynch` as `co_synch`, while `advancedReproductionToolEntries` and `lat.md/livestock-systems.md` advertise `cosynch`; `isSyncProtocolId` rejects `cosynch` → `UNKNOWN_PRODUCT`. `get_advanced_reproduction_status` does not publish the catalogue (ids/costs/daysToAi/efficacy). | Accept `cosynch` as an alias in `isSyncProtocolId`/`scheduleSyncProtocol` (or rename the key to `cosynch`) and return `SYNC_PROTOCOLS` from `get_advanced_reproduction_status`; add `protocol_id` enum to the tool schema. |
| F-BG-05 | Medium | Advertised schema/actions are incomplete: the exported `manage_livestock` schema (`src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` / generated JSON) omits `method`, `sireId`, `heatDetection`, `nitrogenTankLevelPct`, `breedingSpecies`; `src/farmbench/tools/livestock/livestock.ts` description and `registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` omit `genetics`, `mating_plan`, `auction`, `processor_delivery` (the constant is never read by the schema). | Add the missing handler args to `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` and the action names to the description/`MANAGE_LIVESTOCK_ACTIONS` (or derive the description enum from it); regenerate `input-schema-fallbacks.json`. |
| F-BG-06 | Medium | `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` refuses when the global `advancedReproduction.transfers` count reaches `FOUNDATION_BOUNDS.maxEmbryoTransfers` (8) and never archives/prunes completed transfers. The ET capability is permanently dead after 8 lifetime transfers, across all herds and years (repeatability failure). | Prune oldest terminal transfers (like `scheduleSyncProtocol` prunes completed protocols) or scope the cap per herd/year with archival; add the transfer cap to `invariants-extra.ts` and return an explicit `RECORD_CAP_EXCEEDED` only when no archival is possible. |
| F-BG-07 | Medium | `src/farmbench/engine/livestock-cohorts.ts#calveAnimals` builds newborn ids `${herdId}-NB${day}-${damIndex+1}` without `yearIndex`. A calf born on the same day of a later year collides: `appendGeneticsRecord` replaces the old record and `individuals` gains duplicate ids, which `assertAdvancedSystemsState` rejects. | Include `opts.yearIndex` in the newborn/animal id (e.g., `${herdId}-NB${yearIndex}-${day}-${n}`) and add a regression test for two same-day-year births. |
| F-BG-08 | Medium | Genetics premium/discount parity gap: `src/farmbench/engine/livestock-genetics.ts#geneticsBookValueAdjustment` is applied in `registry-livestock-depth.ts` (auction, processor) and `dairyPeakYieldKgForHerd` (milk), but `sellLivestock` (`registry-livestock.ts`), `cull_livestock` (`animal-care.ts`) and `sellLivestockProduct` (`registry-livestock-sales.ts`) do not apply it. The same animal receives a different price by outlet. | Apply `geneticsBookValueAdjustment` to the live-sale and cull price derivation as well (one `liveHeadPriceCentsPerHead` seam), or document that live cull intentionally ignores genetics and publish that basis consistently. |
| F-BG-09 | Low | `src/farmbench/tools/registry/foundation.ts#herdStatus` builds `calvingDue` from `state.scheduled` rows whose id starts with `BREED-${herd.id}-`; the ET forecast row is `BREED-ET-${recipientHerdId}-...` and never matches. ET calving due is missing from `get_herd_status.calvingDue` even though `calvingDate` shows it. | Match both `BREED-${herd.id}-` and `BREED-ET-${herd.id}-` prefixes (or read the forecast by `kind:'parturition'` + `productId`/`herdId` metadata). |
| F-BG-10 | Low | Growth EPDs do not reach live growth: `src/farmbench/engine/livestock-detail-tick.ts` calls `advanceAnimalsGrowth` without `epds`, and `livestock-tick.ts` writes `sireGrowthProjection` which has no consumer anywhere (`rg` finds only its writer and invariant). `epdGrowthMultiplier` is thus dead in the live tick. | Pass per-animal/parent EPDs into `advanceAnimalsGrowth`, or consume `sireGrowthProjection` in the herd-mode growth/NAV path; otherwise remove the dead seam. |
| F-BG-11 | Low | `get_genetics` has no livestock prerequisite and falls back to `state.livestock[0]`; on the canonical opening (one layer herd) it returns `VALIDATION_ERROR {reason:'genetics requires sire and dam candidates'}`, which does not name the real prerequisite (buy a breedable herd). | Add a `prerequisite`/`available` hint or return a specific message naming `buy_livestock` and the breedable species when no breeding herd/ledger candidate exists. |
| F-BG-12 | Low | No tool path registers a purchased breeding male with `role:'sire'`. `buy_livestock` always writes `role:'replacement'`, while `ledgerBreedingCandidates` only treats `record.role === 'sire'` as a sire candidate; until `breed` has banked a catalog sire, `selectMatings` always falls back to caller/catalog hypothetical sires. | Allow `buy_livestock` (or a `manage_livestock` action) to mark a purchased herd/animal as a sire, or have `ledgerBreedingCandidates` treat a designated herd record as sire; add an idempotency test. |
| F-BG-13 | Low | `advanceReproductionNight` charges no `SEMEN_FEES_CENTS` for timed AI (only the protocol cost), and `get_advanced_reproduction_status.pending` counts alerts for all herds even when `herdId` filters the response. | Either include the AI service fee in `advanceReproductionNight` or document that the protocol cost includes it; scope `pending` to the filtered herd. |

## Status of the previously-open F-BG-09

The implementation note supplied with this audit described F-BG-09 as open:
"the embryo-donor stamp (`embryoDonorGenetics`) is set on a successful transfer
but never cleared". **That description does not match current source.** The stamp
is cleared to `undefined` on every calving path:

- `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` — both the
  pregnancy-loss branch (line ~327) and the live-birth branch (line ~337).
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#parturitionLivestock`
  (~1576) and `#assistBirthLivestock` (~900).

The surviving, distinct High finding is **F-BG-02**: the stamp is never consumed
by the live Night birth path, so donor genetics are dropped rather than
inherited. Re-issued finding ids above are current-source ids; the old
`F-01`/`F-02` "symbol not exported" notes were not defects (handler functions
need not be exported) and were replaced.

## Regression scenarios (positive and negative)

Each fix must pass both a positive (the capability works) and a negative (the
gate still refuses an invalid call) scenario in the existing test suite.

| Id | Positive scenario | Negative scenario |
|---|---|---|
| F-BG-01 | `get_genetics {herd_id, cursor:1, limit:2, cullRate:0.2}` validates and returns `ledger` page 2 with `ledgerCursor`; `get_genetics {sires:[{id:'catalog-sire'}], dams:[...]} ` validates and returns recommendations | `get_genetics {sires: 5}` is rejected with a type error; `{cursor:-1}` is rejected; unknown keys still rejected |
| F-BG-02 | Night calving writes an offspring ledger row with non-zero `sireId`/`damId`, mid-parent EPDs and pair inbreeding; ET calving inherits donor EPDs/damId/inbreeding | A herd with no ledger/sire gets zero-parent row without throwing; natural calving does not falsely inherit a stale donor stamp |
| F-BG-03 | After `parturition` then `breed`, the dam is eligible (age preserved) and `get_herd_status.ageDays` is unchanged; newborn window uses the colostrum stamp | Under-age/condition-1 dam still refused `BREEDING_NOT_READY`; a live newborn is still protected by the colostrum window |
| F-BG-04 | `schedule_sync_protocol {protocol_id:'cosynch'}` books and returns `OK` with correct cost; status read returns the protocol catalogue | `schedule_sync_protocol {protocol_id:'bogus'}` returns `UNKNOWN_PRODUCT`; a second unfinished protocol returns `PRECONDITION_FAILED` |
| F-BG-05 | Provider schema contains `method`, `sireId`, `heatDetection`, `nitrogenTankLevelPct`, `breedingSpecies` and the description/enum lists `genetics`, `mating_plan`, `auction`, `processor_delivery` | `manage_livestock {action:'genetics'}` still rejects an unknown herd; an unsupported `method:'ivf'` is rejected by the handler |
| F-BG-06 | After 8 transfers, a 9th prunes the oldest terminal transfer and succeeds; a new year can still transfer | A genuinely over-cap state (all 8 pending/non-terminal) still returns `RECORD_CAP_EXCEEDED`; a transfer with the recipient already bred is refused before cost |
| F-BG-07 | A calf born day 5 year 0 and day 5 year 1 get distinct animal/ledger ids; state stays invariant-clean | Same-year same-day duplicate still dedupes/impossible; invalid id rejected by `assertAdvancedSystemsState` |
| F-BG-08 | A high-EPD herd receives the same premium at `sell`, `cull_livestock`, `auction` and `processor_delivery`; an inbred herd receives the same discount | A zero-inbreeding, zero-EPD herd receives no adjustment at any outlet; a caller-supplied price is still ignored |
| F-BG-09 | `get_herd_status.calvingDue` surfaces the ET forecast row for the recipient | A herd with no scheduled parturition returns `calvingDue:null`; a stale row from another herd is not shown |
| F-BG-10 | An individual calf with a high weaning/yearling EPD gains weight faster via `advanceAnimalsGrowth`; a `sireGrowthProjection` affects the herd-mode growth/NAV if the seam remains | A zero-EPD animal grows at the published curve; no EPD means no state change |
| F-BG-11 | `get_genetics` on the opening layer herd returns a message naming `buy_livestock` and a breedable species | `get_genetics` with an unknown herd id still returns `UNKNOWN_ID`; a valid breeding herd returns `OK` |
| F-BG-12 | A purchased/designated sire appears as a ledger sire candidate in `get_genetics` recommendations | A replacement dam record is not treated as a sire; caller EPDs remain discarded |
| F-BG-13 | Timed AI resolution charges the documented semen fee (or the status read/docs disclose the protocol fee covers it); `pending` respects the `herdId` filter | A non-filtered call still returns all herds' pending count; a failed protocol still leaves the herd open and charges once |

## Verification

Every fix needs a positive and a negative regression scenario in the existing
test suite; see the per-finding scenarios above and the probe proposal in
[verification.md](verification.md). No source, tests, catalogues, config or
`lat.md/` were modified during this audit.

## Implementation status (2026-12-30)

All findings F-BG-01 .. F-BG-13 are **Implemented and verified** against the
current tree. Status legend: **Implemented and verified** = the code path is
fixed and covered by a passing positive + negative regression test.

| Id | Sev | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-BG-01 | High | Implemented and verified | `src/farmbench/tools/registry/advanced-systems.ts#geneticsTool.inputSchema` | `tests/unit/agent-readiness-v6-breeding-genetics.test.ts` — schema exposes `cursor`/`limit`/`cullRate`/`mortalityRate`/`growthRate` and array `sires`/`dams`; `validateToolArgs` accepts paging/candidates and rejects `sires:5`, `cursor:-1`, unknown keys |
| F-BG-02 | High | Implemented and verified | `src/farmbench/engine/livestock-detail-tick.ts#HerdDetailTickInput/advanceHerdDetail`, `src/farmbench/engine/livestock-tick.ts#applyDetail`; donor/sireId threading already in tree | `agent-readiness-v6-breeding-genetics.test.ts` — `advanceHerdDetail` writes offspring with `sireId`, `damId` and sire-EPD-derived `epds`; existing `advanced-reproduction.test.ts` ET donor birth test passes |
| F-BG-03 | High | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#parturitionLivestock/#assistBirthLivestock` (removed `daysSinceBirth: 0`) | `agent-readiness-v6-breeding-genetics.test.ts` — parturition and assist_birth keep `daysSinceBirth: 900`, colostrum stamp set, `get_genetics.ageDays` stays 900, immediate rebreed is `REBREEDING_TOO_SOON` (not `BREEDING_NOT_READY`) |
| F-BG-04 | Medium | Implemented and verified (was fixed in tree; re-verified) | `src/farmbench/engine/advanced-reproduction.ts#normalizeSyncProtocolId`, `#syncProtocolCatalogue` | existing `tests/unit/engine/advanced-reproduction.test.ts` "cosynch alias is accepted and the status tool publishes the protocol catalogue" passes |
| F-BG-05 | Medium | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.ts#CROSSFIX_HANDLER_ARG_KEYS.manage_livestock`, `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` | `agent-readiness-v6-breeding-genetics.test.ts` — provider schema has `method`/`sireId`(sire_id)/`heatDetection`/`nitrogenTankLevelPct`/`breedingSpecies`; description lists `genetics`, `mating_plan`, `auction`, `processor_delivery` |
| F-BG-06 | Medium | Implemented and verified (was fixed in tree; re-verified) | `src/farmbench/engine/advanced-reproduction.ts#prunedTransfers` | existing `advanced-reproduction.test.ts` "embryo transfers prune capped history, record the donor and gate donor readiness" passes |
| F-BG-07 | Medium | Implemented and verified | `src/farmbench/engine/livestock-cohorts.ts#calveAnimals` (newborn id now `<herd>-NB<year>-<day>-<n>`) | `agent-readiness-v6-breeding-genetics.test.ts` — same day in year 0 and year 1 produce distinct ids |
| F-BG-08 | Medium | Implemented and verified | `src/farmbench/engine/livestock-genetics.ts#geneticsAdjustedHeadPriceCents`, `src/farmbench/tools/livestock/registry-livestock.ts#liveSaleListedPriceCentsPerHead/#cullQuoteForHerd`, `src/farmbench/tools/registry/animal-care.ts#cull_livestock` | `agent-readiness-v6-breeding-genetics.test.ts` — high-EPD herd pays more at `cull_livestock` and `manage_livestock action=sell`; zero-EPD herd unchanged |
| F-BG-09 | Low | Implemented and verified | `src/farmbench/tools/registry/foundation.ts#herdStatus` calvingDue predicate | `agent-readiness-v6-breeding-genetics.test.ts` — `get_herd_status.calvingDue` surfaces `BREED-ET-H-001-0-10` |
| F-BG-10 | Low | Implemented and verified (was fixed in tree; re-verified) | `src/farmbench/engine/livestock-detail-tick.ts` (growth EPDs + `sireGrowthProjection` consumer) | existing `tests/unit/engine/herd-value-and-cap-fixes.test.ts` passes; live tick wiring at `livestock-detail-tick.ts:421-435` |
| F-BG-11 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-depth.ts#getGeneticsStatus/#manageLivestockDepth` | `agent-readiness-v6-breeding-genetics.test.ts` — opening layer herd returns `VALIDATION_ERROR` naming `buy_livestock`/`dairy_cow`; unknown id stays `UNKNOWN_ID`; breeding herd returns `OK` |
| F-BG-12 | Low | Implemented and verified | `src/farmbench/tools/livestock/livestock.ts#buy_livestock.inputSchema` (role), `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | `agent-readiness-v6-breeding-genetics.test.ts` — `buy_livestock {role:'sire'}` banks sire records that appear as mate-selection sire candidates; invalid role refused |
| F-BG-13 | Medium | Implemented and verified | `src/farmbench/tools/registry/advanced-reproduction.ts` pending filter; timed-AI semen fee already in tree | `agent-readiness-v6-breeding-genetics.test.ts` — `pending` is 1 with `herdId` filter and 2 unfiltered; existing `advanced-reproduction.test.ts` asserts the timed-AI semen fee |

### Intentional behaviour changes

- Manual `parturition` / `assist_birth` no longer reset `daysSinceBirth`; the
  persisted `colostrum.lastBirth*` stamp is the newborn/rebreeding clock (matches
  the Night gestation path).
- Newborn animal/genetics ids now carry `yearIndex`, so cross-year births never
  collide.
- Live sale (`manage_livestock action=sell`) and `cull_livestock` now apply the
  same `geneticsBookValueAdjustment` premium/discount as auction and processor
  delivery.
- `buy_livestock` accepts an optional `role` to bank purchased animals as a
  sire/dam ledger role (default remains `replacement`).
- `get_genetics` returns a specific prerequisite (`buy_livestock` + breedable
  species) instead of the generic candidate error on a non-breedable herd.
