# Findings and fixes — compost windrow

Source-only audit on 2026-12-29; no runtime probe. Ranked by severity (Critical / High / Medium / Low). Every finding names an exact file/symbol fix and positive + negative regression scenarios.

## Summary

| ID | Severity | Title | Status |
|---|---|---|---|
| CW-01 | High | Sheep/guardian-dog feedstock windrows are permanently un-applicable and un-retirable | Implemented and verified |
| CW-02 | High | `manage_manure action=dispose` on a facility with a windrow is rejected by the state invariant | Implemented and verified |
| CW-03 | Medium | Second same-day compost application skips the amendment charge while applying feedstock nutrients | Implemented and verified |
| CW-04 | Medium | Compost turn/cure has no deadline, date or penalty | Implemented and verified |
| CW-05 | Medium | Compost winter gate uses storage-only animal units, not the MMP authority | Implemented and verified |
| CW-06 | Medium | Home-made compost is priced at the purchased-compost 4,200 c/acre rate regardless of mass | Implemented and verified |
| CW-07 | Medium | Turn labour is double-counted (owner hours + cash wage) and only settles at cure | Implemented and verified |
| CW-08 | Medium | MMP initial filing has no deadline and no year-0 annual fee | Implemented and verified |
| CW-09 | Medium | No spread work order and no spreader-capacity gate on compost application | Implemented and verified |
| CW-12 | Medium | `get_mmp_status.facilities` omits registered storage facilities | Implemented and verified |
| CW-10 | Low | `manage_manure` schema does not admit the handler's `windrow_id` alias | Implemented and verified |
| CW-11 | Low | `manage_manure action=status` omits finished mass, age and cure target | Implemented and verified |
| CW-13 | Low | Compost mass is credited both as raw feedstock N/P/K and as the amendment N credit | Implemented and verified |
| CW-14 | Low | No regression covers the sheep trap, dispose-after-windrow or same-day double apply | Implemented and verified |

## CW-01 [High] — Sheep and guardian-dog feedstock windrows can never be applied or retired

`dominantManureSpecies` (`src/farmbench/engine/manure-storage.ts:511`) returns the raw herd `speciesId`. `manureProfileIdForSpecies` (`src/farmbench/engine/manure-application.ts:525-528`) maps only `swine, feedlot, beef_cow_calf, dairy_cow, layer, broiler`. `applyFinishedCompost` (`manure-storage.ts:992-997`) returns `UNSUPPORTED` **before** removing the windrow, and no other tool ever filters `manureStorage.windrows`. Because `assertManureStorageState` (`src/farmbench/engine/state/invariants-extra.ts:1565-1578`) requires every windrow's `facilityId` to reference a live facility, the facility can never be disposed either. The stranded windrow consumes one of `MAX_COMPOST_WINDROWS = 12` for the rest of the run (not reset at year rollover).

**Fix:** add `sheep` and `guardian_dog` to `MANURE_PROFILE_BY_SPECIES` (with a published, sourced band), or reject the windrow at build time in `buildCompostPile` when `manureProfileIdForSpecies(dominantManureSpecies(state)) === null`, returning a specific code (`UNSUPPORTED_SPECIES`) without mutating state; and add a declared discard path (`manage_manure action=dispose_windrow`) so no windrow can ever be permanently stranded.

- **Positive regression:** build a windrow on a sheep-only herd → either the profile resolves and apply succeeds, or `buildCompostPile` returns `UNSUPPORTED_SPECIES` and `windrows.length` stays 0; in both cases `assertStateInvariants` passes and `manage_manure action=dispose` on the empty facility succeeds.
- **Negative regression:** assert a windrow built from a supported species still resolves the correct profile, and that an unknown species cannot bypass the guard via a forged `feedstockSpeciesId` (the field is state-derived).

## CW-02 [High] — Disposing a facility with a windrow is rejected by the invariant

`manage_manure action=dispose` (`src/farmbench/tools/registry/manure-storage.ts:347-360`) removes only the facility from `facilities`. Any existing windrow keeps a dangling `facilityId`; `assertManureStorageState` throws `compost windrow is invalid`, and the dispatcher converts that into `VALIDATION_ERROR` with `reason: INVARIANT_VIOLATION` (`src/farmbench/runner/dispatcher.ts:1660-1676`). The state is preserved (non-destructive) but the facility cannot be retired until every windrow is applied — unreachable when CW-01 already stranded one.

**Fix:** pre-check in the `dispose` branch: if any `windrow.facilityId === facilityId`, return `PRECONDITION_FAILED` with `enablingTool: 'manage_manure'`, `enablingArgs: { action: 'apply', windrowId }` (and, if CW-01's discard path exists, it too). Do not rely on the invariant to catch it.

- **Positive regression:** register a facility, build one windrow, dispose → returns `PRECONDITION_FAILED` naming the windrow and the apply tool; state unchanged and invariant-clean.
- **Negative regression:** after applying the windrow, dispose succeeds and the facility is absent from `facilities` and from `manureFacilityNavValueCents`.

## CW-03 [Medium] — Second same-day compost application skips the amendment charge but still applies nutrients

`applySoilAmendment` (`src/farmbench/engine/soil-amendments.ts:236-246`) treats a same-field/same-day/same-amendment repeat as success with `data.costCents = 0` and no new record. `applyFinishedCompost` (`manure-storage.ts:1000-1125`) ignores the zero-cost acknowledgement and still runs `calculateManureNutrients` and `applyNutrients`, so the second windrow's N/P/K land on the field without the 4,200 c/acre charge.

**Fix:** in `applyFinishedCompost`, detect the idempotent acknowledgement (e.g. `applied.data.costCents === 0` with no new record) and treat it as a distinct state: either refuse with `PRECONDITION_FAILED` (`already applied to this field today`) before consuming the windrow, or apply the charge per windrow mass via a mass-scaled price. Do not consume a windrow for a zero-cost no-op.

- **Positive regression:** two cured windrows applied to the same field on the same day → each returns `OK` and the total `fertilizer` debit equals two amendment charges; soil N equals the sum of both windrows' contributions (or the second is refused and kept in state).
- **Negative regression:** a repeated apply of the *same removed* windrow returns `NOT_FOUND` and does not touch soil or ledger.

## CW-04 [Medium] — Compost turn/cure has no deadline, date or penalty

`manureAlerts` (`manure-storage.ts:1234-1252`) emits `manure:turn_due:<id>` after 7 days with `severity: 'low'` and no `deadline`; `advanceManureStorageNight` has no late-turn charge; `sweepMmpDeadlines` never touches windrows. A stalled windrow is simply never cured, at no cost (and, because cure labour only settles at cure, its turn-labour cash is also avoided — see CW-07).

**Fix:** add a `deadlineYearIndex`/`deadlineDay` (or `deadline` ordinal) to the turn-due alert computed from `lastTurnDay + 7`, and in `advanceManureStorageNight` charge a small `fines` penalty once per missed turn window (keyed by `manureAlert`-style id) with a `MANURE_TURN_LATE` notice and `noticeEnablingTool` → `manage_manure`.

- **Positive regression:** windrow built day 1 with no turn → on day 8 the alert carries a date and an `enablingTool: manage_manure`; on day 9 the fine is posted exactly once.
- **Negative regression:** a windrow turned every 7 days pays no `fines` entry and no `MANURE_TURN_LATE` notice.

## CW-05 [Medium] — Compost winter gate uses storage-only animal units

`applyFinishedCompost` passes `animalUnitCapacity: manureStorageAnimalUnits(state)` (`manure-storage.ts:1080`), which sums only `extendedSystems.manureStorage.facilities` design capacity. `apply_manure` passes `manureManagementStatus(state, catalog).animalUnitCapacity` (`src/farmbench/tools/registry/manure.ts:271-275`), which also includes catalog facilities and housings. The same liquid feedstock at the same weather can therefore be banned in one path and not in the other (and both fall back to the provisional calendar ban when `< 500` AU).

**Fix:** introduce one shared helper (e.g. `manureApplicationAnimalUnitCapacity(state, catalog)`) and call it from both `applyFinishedCompost` and `applyManure`; thread the catalog into `applyFinishedCompost` through the existing `ToolInvocationContext` (`context?.catalog?.animals`).

- **Positive regression:** a state with a ≥600 AU herd plus a small registered facility, liquid feedstock, mid-winter → both `apply_manure` and `applyFinishedCompost` return the same `winterAssessment.prohibited` and `efficacyFactor`.
- **Negative regression:** a <500 AU state on the same date → neither path claims the calibrated ban, and both take the provisional calendar rule.

## CW-06 [Medium] — Home-made compost is priced at the purchased-compost rate regardless of mass

`applySoilAmendment` charges `field.acres × catalogPriceCentsPerAcre` with no mass basis (`soil-amendments.ts:262-275`), and `applyFinishedCompost` passes no quantity. On a 40-acre field that is 168,000 c for a 1-kg windrow and the same 168,000 c for a 10,000-kg windrow. This makes the compost loop economically negative at the opening scale (see stage 9).

**Fix:** add an optional mass basis to `applySoilAmendment` (e.g. `options.appliedKg`) and scale the compost charge by the applied mass (or by a per-ton rate derived from the catalog), and pass `windrow.finishedKg` from `applyFinishedCompost`.

- **Positive regression:** applying 100 kg vs 5,000 kg to the same field produces different `fertilizer` debits in proportion to the mass, and the amendment record stores the applied mass.
- **Negative regression:** the standalone `apply_soil_amendment` (purchased, no mass option) path keeps the current per-acre pricing and its existing test.

## CW-07 [Medium] — Turn labour is double-counted and only settles at cure

`chargeManureOwnerHours` (`src/farmbench/tools/registry/manure-storage.ts:101-116`) adds 1.5 h per `pile`/`turn` to `wellbeing.workedHoursToday` (gated by `OWNER_OPERATOR_BANDS.maxHoursPerDay = 12`). `advanceManureStorageNight` (`manure-storage.ts:648-664`) then charges cash `labor = (cumulative turn hours + COMPOST_CURE_LABOUR_HOURS) × COMPOST_LABOUR_CENTS_PER_HOUR` when the windrow finally cures. The same hours are counted against owner availability *and* paid as a cash wage, and turn hours never become cash if the windrow is never cured. `turnCompost` also allows turns beyond `COMPOST_TURNS_REQUIRED`, inflating the deferred charge.

**Fix:** charge the turn labour once, at the tool (a ledger/labour posting) and keep only `COMPOST_CURE_LABOUR_HOURS` at cure; or keep the owner-hour gate and charge cash only for the 2 h cure. Cap `turnCompost` at `COMPOST_TURNS_REQUIRED` (`turnCount >= COMPOST_TURNS_REQUIRED` → `PREREQUISITE`).

- **Positive regression:** build + 3 turns → exactly 4.5 h charged once (owner budget or cash, not both); cure adds exactly 2 h. A fourth turn is refused with `PREREQUISITE`.
- **Negative regression:** an uncured windrow that is abandoned has not been charged twice; the ledger `labor` account balance equals the sum of cured windrows' cure labour only.

## CW-08 [Medium] — MMP initial filing has no deadline and no year-0 annual fee

`sweepMmpDeadlines` (`src/farmbench/engine/compliance.ts:686-697`) returns immediately unless `plan.initialFiledAt` exists, so a compost facility with ≥500 AU of design capacity (≥12,500 kg via `MANURE_STORAGE_AU_PER_KG_CAPACITY = 0.04`, `manure-management.ts:35-43`) can stay unfiled for a whole season at zero cost. `mmpCadenceWindow` (`manure-management.ts:98-142`) begins due years at `filedAt.yearIndex + 1`, so no annual fee can fall due in year 0.

**Fix:** give the initial filing a deadline (first generation day + grace) and a late sweep, charging `MMP_LATE_PENALTY_PCT`/cap like the annual path; allow an annual update in the filing year once the anniversary has passed by deriving the first due year from the anniversary date, not `+1`.

- **Positive regression:** a 15,000 kg store + 1-year-old state with no plan → after the grace date, `sweepMmpDeadlines` posts a `fines` debit once and a notice with `file_report`.
- **Negative regression:** a `standard` opening (below 500 AU) is unaffected — no fee, no penalty, same run hash.

## CW-09 [Medium] — Compost application has no spread work order or spreader-capacity gate

`applyFinishedCompost` (`manure-storage.ts:979-1145`) mutates the field synchronously; it never consults `capacityResources`, creates a scheduler work order, or checks a spreader implement. This is consistent with `apply_manure`'s own `laborMachineryAndSpreadingCost: 'not_modeled'` (`tools/registry/manure.ts:710`) but means the "spreader capacity" failure mode does not exist.

**Fix:** either (a) route both application paths through a `spread_manure` work order that binds a spreader via `capacityResources`, or (b) at minimum check for an available spreader/implement in the handler and return `INSUFFICIENT_CAPACITY` with an enabling tool when none is present, and publish the missing model explicitly in the tool description.

- **Positive regression:** a state with no spreader → `management apply` returns `INSUFFICIENT_CAPACITY` naming `buy_machine`/`hire_contractor`, and the windrow is not consumed.
- **Negative regression:** a state with a qualified spreader succeeds and the field soil changes (existing behaviour).

## CW-12 [Medium] — `get_mmp_status.facilities` omits registered storage facilities

`manureManagementStatus` (`src/farmbench/engine/manure-management.ts:204-300`) folds `manureStorageAnimalUnits(state)` into `animalUnitCapacity` but derives `facilities` only from `compliance.manureFacilities` and `housings`. The compost facility that triggers the MMP threshold is invisible in the status row.

**Fix:** append the registered storage facilities to `facilities` (id, kind, capacityKg, contributingAu) or add a sibling `storageFacilities` array; keep `animalUnitCapacity` unchanged.

- **Positive regression:** registering a 15,000 kg pit makes it appear in `get_mmp_status.facilities` with its AU, and `mmpRequired` remains true.
- **Negative regression:** a catalog-only state keeps the current `facilities` shape and hash unchanged.

## CW-10 [Low] — `manage_manure` schema and handler alias drift

The handler reads `windrow_id` (`src/farmbench/tools/registry/manure-storage.ts:333`) but `normalizeToolArgKeys` has no `windrow_id` alias and the closed schema rejects it (`additionalProperties: false`); `capacity_kg`/`feedstock_kg` are likewise not aliased. A text-only caller using snake_case gets `VALIDATION_ERROR` despite the handler supporting the key.

**Fix:** add `windrow_id → windrowId` (and `capacity_kg`, `feedstock_kg`) to `TOOL_ARG_ALIASES` in `src/farmbench/tools/registry-types.ts`, or drop the dead handler alias and document camelCase only.

- **Positive regression:** `manage_manure { action: 'turn', windrow_id: id }` validates and turns.
- **Negative regression:** an unknown key still fails closed (`VALIDATION_ERROR`) and `cache_kg` is not silently accepted.

## CW-11 [Low] — `status` omits finished mass, age and cure target

`manage_manure action=status` maps windrows to `{ id, feedstockKg, turnCount, temperatureC, cured }` (`registry/manure-storage.ts:266-275`); the richer `finishedKg`, `lostKg`, `ageDays`, `cureTargetDays`, `curedOnDay` exist only on `get_observation.manureReadiness.windrows` (`observe.ts:5392-5414`).

**Fix:** share one `projectWindrow` helper between `manureReadinessObservation` and the status handler.

- **Positive regression:** `status` returns `finishedKg`, `ageDays`, `cureTargetDays`, and `curedOnDay` once cured, matching `get_observation`.
- **Negative regression:** no new key is invented beyond the persisted record; an uncured windrow reports `curedOnDay: null` rather than a fabricated day.

## CW-13 [Low] — Compost mass is credited both as raw feedstock N/P/K and as the amendment N credit

`applyFinishedCompost` applies `calculateManureNutrients(...)` to `field.soil` (`manure-storage.ts:1091-1123`) and `applySoilAmendment` records a `compost` amendment whose `amendmentNitrogenCredit` returns 18 kg/ha for 365 days (`soil-amendments.ts:509-520`). The same finished mass produces two nutrient credits.

**Fix:** pick one basis — either skip the raw nutrient application and let the mass-scaled amendment profile carry the credit, or exclude the amendment's 18 kg/ha N credit when the record was created by `applyFinishedCompost` (e.g. a `derivedFromWindrow: true` flag on the record).

- **Positive regression:** after one windrow application, the field's total credited N equals one basis (the amendment credit OR the raw N), not their sum.
- **Negative regression:** a purchased `apply_soil_amendment` still grants the 18 kg/ha credit.

## CW-14 [Low] — Regression coverage gaps

The committed suite covers the happy path (`tests/unit/engine/manure-storage.test.ts`) and the setback/feedstock comparison (`tests/unit/manure-fixes-gates.test.ts`), but not the sheep/guardian-dog trap, dispose-after-windrow, same-day double apply, or the winter AU parity.

**Fix:** add unit tests alongside the existing suite, one per finding above, running under `bun test`.

- **Positive regression:** each of CW-01, CW-02, CW-03, CW-05, CW-06 and CW-07 has a named test that fails on today's code.
- **Negative regression:** the existing happy-path compost test still passes unchanged.

---

## Implementation status (2027-01-02)

Every finding below was re-checked against the current source (the tree changed after the 2026-12-29 audit: mass-scaled compost pricing, the zero-N-credit override, species-normalised facilities and the MMP initial-filing sweep were already live). New regression coverage lives in [tests/unit/engine/compost-windrow-readiness.test.ts](../../../../tests/unit/engine/compost-windrow-readiness.test.ts) (13 named tests, all passing).

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| CW-01 | High | Implemented and verified | `engine/manure-application.ts` (`MANURE_PROFILE_BY_SPECIES` gains `swine_finish`, `swine_nursery`, `swine_sow`, `beef_feedlot`, `sheep`, `guardian_dog`, `dog`); `engine/manure-storage.ts` (`buildCompostPile` refuses an unresolvable species with `UNSUPPORTED_SPECIES`; new `discardCompostWindrow`); `tools/registry/manure-storage.ts` (`dispose_windrow` action + schema); `tools/tool-codes.ts` (new `UNSUPPORTED_SPECIES` code); `tests/unit/engine/manure-application.test.ts` (stale "sheep is unsupported" assertion updated to a genuinely unknown species) | `compost-windrow-readiness.test.ts`: "CW-01 sheep feedstock resolves to a profile and applies", "CW-01 unknown feedstock is refused at build and a windrow can be discarded" — pass |
| CW-02 | High | Implemented and verified | `tools/registry/manure-storage.ts` `dispose` pre-checks attached windrows and returns `PRECONDITION_FAILED` with `enablingTool: manage_manure`, `enablingArgs: { action: 'apply', windrowId }` plus a `dispose_windrow` discard route; state unchanged | "CW-02 disposing a facility with a windrow is refused as a precondition" — pass |
| CW-03 | Medium | Implemented and verified | `engine/manure-storage.ts` `applyFinishedCompost` detects `applySoilAmendment`'s idempotent acknowledgement and returns `PRECONDITION_FAILED` before consuming the windrow, applying nutrients or posting a ledger entry | "CW-03 a second same-day compost application is refused without consuming the windrow" — pass |
| CW-04 | Medium | Implemented and verified | `engine/manure-storage.ts` (`COMPOST_TURN_INTERVAL_DAYS`, `COMPOST_TURN_LATE_FINE_CENTS`, `CompostWindrowRecord.lateTurnPenaltyTurnCount`; `manureAlerts` turn-due alert now carries `deadlineDay` + `data`; `advanceManureStorageNight` posts one `fines` debit and one `MANURE_TURN_LATE` notice per missed turn window); `engine/observe-alerts.ts` (notice enabling-tool map + medium severity); `catalog/engine-settlement-legacy.json` (constant registered) | "CW-04 a missed turn carries a dated deadline and posts one fine per window" — pass |
| CW-05 | Medium | Implemented and verified | `engine/manure-management.ts` new `manureApplicationAnimalUnitCapacity(state, catalog)`; `engine/manure-storage.ts` `applyFinishedCompost` accepts the catalog and uses the shared helper; `tools/registry/manure.ts` `apply_manure` (and `manage_manure status`) use the same helper | "CW-05 compost and raw manure share one animal-unit authority" — pass |
| CW-06 | Medium | Implemented and verified (already mass-scaled in source; record now stores mass) | Verified `applyFinishedCompost` charges `finishedKg × COMPOST_APPLICATION_CENTS_PER_KG` via `applySoilAmendment` `costCentsOverride`; added `appliedKg` option/field in `engine/soil-amendments.ts` and `engine/state/field-state.ts` so the amendment record stores the applied mass | "CW-06 compost cost scales with applied mass and records it" — pass |
| CW-07 | Medium | Implemented and verified | `engine/manure-storage.ts` `turnCompost` refuses a turn beyond `COMPOST_TURNS_REQUIRED` with `PREREQUISITE`; `advanceManureStorageNight` charges cash only `COMPOST_CURE_LABOUR_HOURS × COMPOST_LABOUR_CENTS_PER_HOUR` at cure (turn hours stay recorded in `labourHours` and are already charged against owner hours at the tool); `tests/manure-compliance.test.ts` updated to the corrected cure-labour contract | "CW-07 turns cap at three and the cure cash charge is cure labour only" — pass; `tests/manure-compliance.test.ts` — 5 pass |
| CW-08 | Medium | Implemented and verified | Verified live `sweepUnfiledMmpInitial` in `engine/compliance.ts` (initial-filing deadline day 90, one bounded fine + `MMP_INITIAL_FILING_OVERDUE` notice) and `mmpCadenceWindow`'s first annual update in the crop year after filing (year 0 is covered by the initial filing fee; year 1 is the first annual anniversary, confirmed by the F-01 test) | "CW-08 an unfiled initial MMP posts one late penalty after the deadline" — pass |
| CW-09 | Medium | Implemented and verified | `tools/registry/manure-storage.ts` new `hasFertilizeSpreader` gate on `apply` returning `INSUFFICIENT_CAPACITY` naming `buy_machine` / `hire_contractor` before the windrow is consumed; description updated; `tools/tool-codes.ts` adds `INSUFFICIENT_CAPACITY`; existing dispatcher tests updated to own a spreader | "CW-09 spreading compost requires an owned fertilize-capable spreader" — pass |
| CW-10 | Low | Implemented and verified | Automatic snake-case alias generation (`tools/registry-types.ts` `TOOL_ARG_ALIASES`) already produces `windrow_id → windrowId`, `capacity_kg → capacityKg`, `feedstock_kg → feedstockKg` from the schema fallback keys (no new alias needed) | "CW-10 snake_case windrow_id is aliased to windrowId" — pass |
| CW-11 | Low | Implemented and verified | `tools/registry/manure-storage.ts` `status` windrow projection now publishes `finishedKg`, `lostKg`, `ageDays`, `cureTargetDays`, `curedOnDay: null` until cured, `facilityId`, `curedOnYearIndex` | "CW-11 status exposes finished mass, age and cure target" — pass |
| CW-12 | Medium | Implemented and verified | `engine/manure-management.ts` `manureManagementStatus` appends registered storage facilities to `facilities` (`storageKind`, `capacityKg`, `contributingAu`) without double-counting them in `animalUnitCapacity` | "CW-12 get_mmp_status facilities list registered storage with its AU" — pass |
| CW-13 | Low | Implemented and verified (already present in source) | Verified `applyFinishedCompost` passes `nitrogenCreditKgHa: 0` and the amendment record carries it; regression asserts the record's zero credit and the mass's single N application | "CW-06 compost cost scales with applied mass and records it" (asserts `nitrogenCreditKgHa: 0`) — pass |
| CW-14 | Low | Implemented and verified | Added `tests/unit/engine/compost-windrow-readiness.test.ts` with one named regression per finding above | 13 pass / 0 fail |

### Verification commands run

- `bun test tests/unit/engine/compost-windrow-readiness.test.ts` → 13 pass / 0 fail
- `bun test tests/unit/engine/manure-storage.test.ts` → 13 pass / 0 fail
- `bun test tests/unit/manure-fixes-gates.test.ts` → 3 pass / 2 fail — the 2 failures (`caller variance and setback flags are ignored and echoed`, `a recorded variance lifts the winter efficacy cut`) are caused by an unrelated concurrent uncommitted change in `src/farmbench/engine/state/invariants-livestock.ts` ("herd H-DAIRY exceeds species housing cap (100 > 40)"); reproduced independently against an unmodified `apply_manure` fixture and not touched by this report.
- `bun test tests/unit/tools/manure-schema-and-invariant.test.ts` → 8 pass / 0 fail
- `bun test tests/unit/v6-manure-nutrient-plan-farmer.test.ts` → 15 pass / 0 fail
- `bun test tests/manure-compliance.test.ts` → 5 pass / 0 fail
- `bun test tests/unit/final-pest-manure-waste.test.ts` → 4 pass / 0 fail
- `bun test tests/unit/engine/manure-application.test.ts` → 4 pass / 0 fail
- `bun test tests/unit/tools/result-code-inventory.test.ts` → 1 pass / 1 fail: the failure lists 34 unregistered emitted codes from other concurrent workers' uncommitted edits; both codes added by this report (`INSUFFICIENT_CAPACITY`, `UNSUPPORTED_SPECIES`) are registered and absent from the failure diff.
- `bunx biome check <touched files>` → no errors on this report's files (remaining `noShadow` diagnostics are pre-existing)
- `bunx tsc --noEmit` over a scoped tsconfig of the touched files → pass (exit 0)

### Intentional behaviour changes

- A `manage_manure action=turn` past the third turn now returns `PREREQUISITE`; cure cash labour is cure-only.
- A second same-day `manage_manure action=apply` on the same field now returns `PRECONDITION_FAILED` instead of a free nutrient-only application.
- `manage_manure action=apply` now requires an owned, serviceable `fertilize`-capable spreader (`INSUFFICIENT_CAPACITY` with `buy_machine` + `hire_contractor`).
- A windrow whose feedstock species has no manure profile is refused at `pile` time (`UNSUPPORTED_SPECIES`); `dispose_windrow` is the declared retirement route.
- A missed turn window posts one bounded `fines` debit and a `MANURE_TURN_LATE` notice.
- `get_mmp_status.facilities` now includes registered manure-storage rows.

