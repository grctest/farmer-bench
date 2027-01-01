# Findings and fixes — feedlot cattle

Re-derived from the current tree on 2026-12-28. Evidence class is
`source-verified` for every finding below; no runtime probe was run.

## FL-01 — `beef_feedlot` alias advertised but unresolved (High)

- **Where:** `src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES`
  (map at line 127) is missing `beef_feedlot → feedlot`, while
  `src/farmbench/tools/livestock/livestock.ts:150` advertises the alias and
  `tests/unit/entity-readiness/animals-feedlot-cattle.test.ts:142` expects it.
  `buyLivestock` calls `canonicalSpeciesId` → `normalizeLivestockSpeciesId` and
  returns `UNKNOWN_SPECIES` for `beef_feedlot`.
- **Fix:** add `beef_feedlot: 'feedlot'` to `SPECIES_ID_ALIASES`; add an alias
  test to the animal-catalog section.
- **Positive regression:** `canonicalSpeciesId('beef_feedlot') === 'feedlot'`
  and `buyLivestock(starter, { species: 'beef_feedlot', head: 60 }, {catalog})`
  returns `OK` with `speciesId === 'feedlot'`.
- **Negative regression:** `buyLivestock(starter, { species: 'beef_dairy', head: 60 }, {catalog})`
  returns `UNKNOWN_SPECIES`, state unchanged and no ledger postings added.

## FL-02 — Carcass outlets disagree on weight basis and readiness gate (High)

- **Where:**
  - `src/farmbench/tools/registry/markets.ts` `send_to_processing` uses
    `livestockProductLotAmounts` with `dressingShareFor('feedlot') = 0.62`
    (carcass lb), and enforces `cullClassForHerd(...) === 'not_ready'` for
    feedlot.
  - `src/farmbench/tools/livestock/registry-livestock-depth.ts` `processor_delivery`
    (line 513) pays `auctionBookValueCentsPerHead × gradeMultiplier`, where
    `auctionBookValueCentsPerHead` (line 142) uses **live** pounds × a hard-coded
    `0.74` dressing share; it also skips the feedlot `NOT_READY` check.
  - At 650 kg the two bases differ by ~19% for the same animal and grade
    (≈888.5 vs ≈1060 lb-equivalent).
- **Fix:** unify carcass settlement in one shared helper (carcass lb via
  `carcassWeightLb` / `MEAT_DRESSING_SHARE`) and route both
  `send_to_processing` and `processor_delivery` through it; add the
  `cullClassForHerd` readiness gate to `processor_delivery` for `feedlot`.
- **Positive regression:** for a 650 kg, complete-ration, healthy feedlot herd
  both outlets return the same per-head payout (± rounding) at the same grade.
- **Negative regression:** a 400 kg feedlot herd is refused `NOT_READY` on both
  outlets with no cash or head change.

## FL-03 — Age-based phase bands never reach `finisher` (High)

- **Where:** `src/farmbench/engine/livestock-ration.ts#cattlePhaseForAgeDays`
  (starter ≤90, grower ≤365, finisher >365) is called with
  `herd.daysSinceBirth` in `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`
  (line 348) and `registry-livestock.ts` (line 840). A purchased feedlot starts
  at age 180 (`WEAN_MIN_AGE_DAYS.feedlot`), so a 180-day finish ends at age
  360 and is `grower` throughout. Any caller who follows the documented
  starter→grower→finisher sequence gets `cattlePhaseGainFactor` 0.8 at the
  starter and finisher ends. A caller who omits `phase` bypasses the penalty
  (`feedLot.phase === undefined → 1`).
- **Fix:** define feedlot phase bands from days on feed (e.g. `daysOnFeed =
  daysSinceBirth - feedlotPurchaseAge`) so starter/grower/finisher occupy the
  180-day finish, and make `herdDiscipline` use the persisted expected phase
  even when the caller omits a phase.
- **Positive regression:** a newly purchased feedlot reaches `grower` and then
  `finisher` within 180 days; a `phase: 'starter'` declaration matches for the
  first band and `cattlePhaseGainFactor === 1`.
- **Negative regression:** declaring `starter` mid-finish yields a 0.8 gain
  multiplier on the Night tick; omitting the phase does not bypass it.

## FL-04 — No pre-purchase facility/pen disclosure; `facilityId` mislabelled (Medium)

- **Where:** `src/farmbench/tools/livestock/livestock.ts:150` describes
  `facilityId` as an "Optional swine facility id", and no tool/observation
  enumerates `catalog.animals.manure_facilities`
  (`facility_beef_confinement_barn` 600-head CFO,
  `facility_beef_open_lot` 1,000-head non-CFO). `HERD_CAPACITY_CAPS.feedlot = 60`
  makes the facilities' design capacity unreachable for feedlot; only the
  CFO/MMP classification differs.
- **Fix:** correct the description to cattle/swine (or split by species);
  publish the relevant facility catalog (id, species_id, design_head_capacity,
  is_cfo) through `get_herd_guide` / the observation before purchase, alongside
  the current THI forecast.
- **Positive regression:** a pre-purchase observation includes both feedlot
  facilities with capacity and CFO classification; `buy_livestock` accepts
  either id.
- **Negative regression:** an unknown facility id returns `UNKNOWN_ID` with no
  state change.

## FL-05 — Pen-condition gain factor dormant without the predation seam (Medium)

- **Where:** `src/farmbench/engine/livestock-husbandry.ts#penConditionGainFactor`
  (line 1920) reads `herd.predation?.beddingConditionPct ?? 90`, which maps to
  `clean` (factor 1). `advancePredationNight` (only after
  `manage_predation action=register`) is the only writer that decays
  `beddingConditionPct`. A feedlot that never registers predation never sees a
  muddy/frozen pen.
- **Fix:** seed a pen-condition baseline on feedlot purchase or derive the band
  from care-ledger staleness (`bedding` / `pen_cleaning` last days) when no
  predation seam exists; or apply nightly bedding decay to housed ruminants
  regardless of the predation opt-in.
- **Positive regression:** an unregistered feedlot pen with stale bedding
  reports `penConditionBand: 'muddy'` and a gain factor of 0.85 at Night.
- **Negative regression:** a freshly cleaned pen reports `clean` and factor
  1.0; the penalty never fires in the same tick as a cleaning.

## FL-06 — `manage_livestock` description omits reachable actions (Low)

- **Where:** `src/farmbench/tools/livestock/livestock.ts:131` lists actions
  but omits `call_vet` and `processor_delivery` (both present in
  `MANAGE_LIVESTOCK_ACTIONS` at `registry-livestock.ts:3660` and dispatched).
  `call_vet` additionally needs a prior `issue_vet_script`.
- **Fix:** generate the description action list from `MANAGE_LIVESTOCK_ACTIONS`
  (or add the missing names and the vet-script prerequisite).
- **Positive regression:** schema description contains `call_vet` and
  `processor_delivery`.
- **Negative regression:** unknown action still returns `VALIDATION_ERROR`.

## FL-07 — Non-beef default grade in `processorDeliveryAcceptance` (Low)

- **Where:** `src/farmbench/engine/livestock-processing.ts`
  `processorDeliveryAcceptance` returns `grade: input.carcassGrade ?? 'A'`
  (line ~1089). `'A'` is not part of the beef ladder
  (prime/choice/select/standard). All live callers supply a state-derived grade,
  so this is a non-caller-facing default only.
- **Fix:** make `carcassGrade` required on `DeliveryAcceptanceInput` (or default
  to `'standard'`).
- **Positive regression:** a feedlot delivery result carries the derived beef
  grade and no `'A'` label.
- **Negative regression:** constructing acceptance without a grade cannot emit
  a non-beef label.

## FL-08 — No head ↔ living-individual invariant (Low)

- **Where:** `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`
  and `src/farmbench/engine/state/invariants-advanced-systems.ts` validate each
  individual row's fields but never assert the active count equals `herd.head`.
  The dead-individual sale block exists only in
  `livestock-cohorts.ts#saleGateForHerd`.
- **Fix:** add an invariant: when `herd.individuals` exists, the count of rows
  with `status === 'active'` (or absent) equals `herd.head`; dead/sold rows must
  not be counted.
- **Positive regression:** a herd with N active individuals and `head === N`
  passes `assertStateInvariants`.
- **Negative regression:** a herd with `head` greater than the active rows fails
  with a named `TypeError` before the next tick.

## FL-09 — Prompt/anchor drift: `callVetLivestock` module path (Low)

- **Where:** the audit prompt cites
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#callVetLivestock`,
  but the function is defined and exported in
  `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock`; the registry
  file imports it (line 12) and wires it into `HUSBANDRY_ACTION_HANDLERS`
  (line 1628). `lat.md/livestock-systems.md` cites the engine path correctly.
- **Fix:** update the prompt/source anchors and any internal references to the
  engine path; optionally re-export from the registry module for stability.
- **Positive regression:** `grep` for `export function callVetLivestock` hits
  `engine/livestock/call-vet.ts`; the handler map still references it.
- **Negative regression:** a compiled import of `callVetLivestock` from the
  registry path fails (no such export), proving the drift is caught.

## Notes

- Prior report contents were replaced: this run re-derives every finding from
  the current tree.
- Runtime probes were not performed; `stage-12` records the missing evidence.

## Implementation status

Every finding below is now implemented and verified in the current tree
(2026-12-30). Verification commands and results are recorded in
[verification.md](verification.md); the regression suite lives in
`tests/unit/entity-readiness/animals-feedlot-cattle.test.ts`.

| Id | Severity | Status | Files and symbols changed | Test / probe evidence |
|---|---|---|---|---|
| FL-01 | High | Implemented and verified | `src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES` (`beef_feedlot: 'feedlot'`) | `FL-01 species alias` tests: alias resolution and `buyLivestock` OK; unknown alias unchanged |
| FL-02 | High | Implemented and verified | `src/farmbench/engine/livestock-processing.ts#carcassLotCents` (new shared helper); `src/farmbench/tools/registry/markets.ts` (`send_to_processing` now calls `carcassLotCents`); `src/farmbench/tools/livestock/registry-livestock-depth.ts` (`processor_delivery` calls `carcassLotCents` for per-lb meat products, adds the `cullClassForHerd` NOT_READY gate for feedlot, publishes `basePayoutCents`) | `FL-02 carcass outlet parity` tests: same per-head carcass basis on both outlets (± rounding), 400 kg pen refused `NOT_READY` with no cash or head change |
| FL-03 | High | Implemented and verified | `src/farmbench/engine/livestock-ration.ts#FEEDLOT_PLACEMENT_AGE_DAYS`, `FEEDLOT_PHASES`, `feedlotPhaseForDaysOnFeed`, `cattlePhaseForHerd`, `cattleDeclaredPhase`; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`; `src/farmbench/tools/livestock/registry-livestock.ts` (`feedLivestock` persists the placement phase when omitted) | `FL-03 nightly phase discipline` tests: days-on-feed bands reach grower/finisher inside 180 days, starter mid-finish pays 0.8, omitting the phase does not bypass the night check |
| FL-04 | Medium | Implemented and verified | `src/farmbench/tools/livestock/livestock.ts` (`buy_livestock` `facilityId` description; `get_livestock_guide` publishes `facilities` with capacity and `isCfo`, the catalog THI forecast and feedlot prerequisites); `src/farmbench/tools/registry/housing.ts` (`get_herd_guide` also publishes the catalog `facilities`) | `FL-04 pre-purchase facility disclosure` tests: both feedlot facilities published with 600/1000 capacity and CFO flags; both facility ids accepted by `buy_livestock`; `get_herd_guide` publishes the facility catalog; description names cattle facilities |
| FL-05 | Medium | Implemented and verified | `src/farmbench/engine/livestock-husbandry.ts#penBeddingConditionPct` (manure-derived feedlot pen condition when no predation seam is registered), `penConditionGainFactor` | `FL-05 pen condition without the predation seam` tests: stale pen is `muddy` with factor 0.85; mucked-out pen is `clean` with 1.0 |
| FL-06 | Low | Implemented and verified | `src/farmbench/tools/livestock/livestock.ts` (`manage_livestock` description now derives the registered action list from `ALL_MANAGE_LIVESTOCK_ACTIONS` and documents the `issue_vet_script` prerequisite) | `FL-06 manage_livestock description` tests: description contains `call_vet`, `processor_delivery`, `issue_vet_script`; unknown action still `VALIDATION_ERROR` |
| FL-07 | Low | Implemented and verified | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` defaults `grade` to `'standard'` | `FL-07 delivery acceptance default grade` tests: feedlot delivery carries the derived `prime` grade; grade-less acceptance emits `standard`, not `A` |
| FL-08 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` asserts living (active/absent-status) individual rows equal `herd.head` (sentinel tables excluded) | `FL-08 head and individual invariant` tests: matching table passes; head greater than living rows throws `TypeError` |
| FL-09 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` re-exports `callVetLivestock` from `engine/livestock/call-vet.ts`; `prompts/plan-prompt/animals-04-feedlot-cattle.md` anchor corrected | `FL-09 callVetLivestock anchor` test: re-export is the engine symbol |

### Intentional behaviour changes

- `manage_livestock action=processor_delivery` now refuses a feedlot pen that
  `cullClassForHerd` marks `not_ready`, matching `send_to_processing`.
- For per-pound meat products (feedlot `graded-carcass`, swine `pork`, broiler
  `meat-chicken`), `processor_delivery` settles on the carcass-lb basis
  (`MEAT_DRESSING_SHARE`) instead of live pounds × 0.74; feedlot payouts move
  to the same basis as `send_to_processing` and `process_livestock`.
- Feedlot feed phases are measured in days on feed (starter 0–60, grower
  61–120, finisher 121+); omitting the phase defaults the pen to the placement
  starter band instead of bypassing the nightly phase check.
- `processorDeliveryAcceptance` defaults an omitted `carcassGrade` to
  `'standard'` (a beef grade) instead of `'A'`.
- `assertStateInvariants` now throws when `herd.head` disagrees with the
  living rows of a non-sentinel `herd.individuals` table.

### Artifacts not regenerated

Golden/reference artifacts were not regenerated (per instructions). Any
golden/year-reference hash covering feedlot phase gain or
`processor_delivery` payout for feedlot/broiler herds may be stale because
those payouts and phase multipliers intentionally changed; re-baseline them
with the normal `golden:update`/`reference:year` workflow outside this audit.
