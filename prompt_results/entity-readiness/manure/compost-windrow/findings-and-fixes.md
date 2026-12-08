# Findings and fixes - compost windrow (`compost windrow`)

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime **not re-probed**. Every finding below is **source-verified**.

Summary: 0 Critical, 1 High, 4 Medium, 4 Low (original; final counts in the Enhancement pass summary).

---

## CW-01 - Same-day repeated compost application credits nutrients without a second cost

- Severity: High
- Evidence: source-verified
- Symbols: `engine/soil-amendments.ts:253-261`, `engine/manure-storage.ts:991-1108`.
- Re-verified: `soil-amendments.ts:253-261` returns `{ok:true, costCents:0}` before any charge when the same amendment was already applied on the same clock stamp; `manure-storage.ts:991` consumes that result, `:1056-1088` still applies the second windrow's nutrients and `:1095` still removes the windrow (source-verified).
- Why it matters: the second windrow applied to the same field on the same day adds N/P/K and is deleted, while `applySoilAmendment` charges nothing - a repeatable nutrient mint on the core compost path.
- Exact fix: in `applyFinishedCompost`, detect the zero-cost idempotent result and return `ALREADY_APPLIED` without applying nutrients or consuming the windrow; or key idempotency per windrow.
- Positive regression: two windrows on different days each charge and each add nutrients.
- Negative regression: a same-day repeat leaves field nutrients and windrow count unchanged and returns a non-OK code.

## CW-02 - Compost from an unsupported feedstock species is consumed for no nutrients

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-application.ts:449-453`, `engine/manure-storage.ts:1035-1108`.
- Why it matters: `calculateManureNutrients` returns null (e.g. `sheep`), so no nutrients settle, but the amendment cash is charged and the windrow is deleted with an `OK` result.
- Exact fix: return `UNSUPPORTED` before charging when `manureProfileIdForSpecies(windrow.feedstockSpeciesId) === null`, or map every herded species.
- Positive regression: a pig/cattle/layer windrow applies nutrients and is removed.
- Negative regression: a sheep windrow returns `UNSUPPORTED`, keeps the windrow, and posts no ledger entry.

## CW-03 - Compost outlet is gated more weakly than `apply_manure`

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:998-1051` vs `tools/registry/manure.ts:324-330,552-591`.
- Correction (scope): the `apply_manure` winter authority is `manureManagementStatus(...).animalUnitCapacity` (design + registered storage AU, `registry/manure.ts:324-330,460-488`), not `effectiveAnimalUnits`; the herd-inclusive effective AU is used for MMP applicability and fees (`engine/manure-management.ts:257-258`). The compost path uses storage-only `manureStorageAnimalUnits` (`engine/manure-storage.ts:1044`), so the two outlets still disagree, but the named authority was wrong. `apply_manure` also feeds `waterClass`, `incorporatedWithin24hSameDate` and `permanentVegetatedBufferFt` into the setback check (`registry/manure.ts:552-569`), which the compost path does not.
- Why it matters: unknown field distances are not penalised on the compost path, and winter applicability uses `manureStorageAnimalUnits` rather than the capacity authority `apply_manure` uses, so the same manure is gated differently.
- Exact fix: factor one shared `manureApplicationGate` used by both outlets.
- Improved fix: the shared gate should apply the unknown-distance cut, take the winter AU from one named accessor (currently `apply_manure` uses `manureManagementStatus(...).animalUnitCapacity`, not `effectiveAnimalUnits`), forward `waterClass`/`incorporatedWithin24hSameDate`/`permanentVegetatedBufferFt`, and be regression-tested through both outlets.
- Positive regression: a field with unknown distances incurs the same efficacy cut through both outlets.
- Negative regression: a compliant field incurs no cut through either outlet.

## CW-04 - Freeboard alert is unreachable

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:1143-1168`.
- Why it matters: the `else if (!manureStorageSafe(...))` branch is only reached when `fill < 0.8`, where freeboard always exceeds 10%, so `manure:unsafe_freeboard` can never fire.
- Exact fix: evaluate the freeboard alert with an independent `if`.
- Positive regression: a 95%-full facility emits both near-capacity and freeboard alerts.
- Negative regression: a 10%-full facility emits neither.

## CW-05 - Turn labour is charged only at cure and is lost if the windrow never cures

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:652-667` (cure labour), `engine/manure-storage.ts:952-956` (turn labour booked, no cash), `registry/manure-storage.ts:241-256`.
- Why it matters: each turn books `COMPOST_TURN_LABOUR_HOURS` but posts no cost; the cost is only realised at cure, so an abandoned windrow pays no turn labour, and the owner-hours budget (`wellbeing.workedHoursToday`) is charged in addition to the later cash labour, double-counting the same hours.
- Exact fix: charge turn labour at turn time (or reconcile it against the owner-hour budget), and charge cure labour separately.
- Positive regression: each turn posts its labour cost once.
- Negative regression: an uncured, abandoned windrow still shows its turn labour cost.

## CW-06 - Facility condition decays with no repair path

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/finance/structure-wear-night.ts:12,33-52`; `engine/scoring-nav-helpers.ts:58-70`.
- Correction (stale reference): the wear constant is `MANURE_FACILITY_MONTHLY_WEAR_PCT` at `structure-wear-night.ts:12` and the facility wear write is `:33-52` (the file is 54 lines; the old `:16,33-52` range started past the function header). `repair_structure` returns `UNKNOWN_STRUCTURE`, not `UNKNOWN_ID`, for an unknown id (`tools/registry/machinery-repair.ts:453-455`; the tool spans `:437-579`).
- Why it matters: the feeding facility loses 0.5 % condition every 30 days and permanently derates NAV; `repair_structure` does not touch manure facilities.
- Exact fix: extend `repair_structure` or add `manage_manure action=repair`.
- Positive regression: repairing a worn facility restores condition and NAV.
- Negative regression: repairing an unknown id returns `UNKNOWN_ID` without changing cash.

## CW-07 - `compost windrow` is not a storage kind; the prompt's table premise is wrong

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:89-93,126-147`; `engine/manure-application.ts:37-66`; `engine/waste-system.ts:758-810`.
- Why it matters: a windrow is a separate bounded collection fed by a pit/lagoon/stockpile; it is not in `MANURE_STORAGE_KINDS`, `MANURE_PROFILE_BANDS` or `WASTE_DUTY_REGULATIONS`. A reader could mis-scale the model.
- Exact fix: correct the design text to describe windrows as a bounded collection over a storage facility.
- Positive regression: documentation matches the collection model.
- Negative regression: link validation still resolves the cited symbols.

## [INVALIDATED] CW-08 - `manage_manure` schema omits the `verb` alias

- Severity: Low
- Evidence: source-verified
- Symbols: `tools/input-schema-fallbacks.json`; `tools/registry/manure-storage.ts:97`.
- Invalidated: `verb` is admitted by the generated fallback schema. `ENV_READINESS_HANDLER_ARG_KEYS` includes `verb` (`tools/input-schema-fallbacks.ts:525`), it is spread into `V3_HANDLER_ARG_KEYS` (`:701`) and `COMMON_TOOL_ARG_KEYS` (`:779`), and `fallbackArgKeysFor` merges those into every generated tool schema (`:973-992`; consumed by `tools/registry.ts:339-355`). `verb` is also not an alias of `action` in `TOOL_ARG_ALIASES` (`tools/registry-types.ts:274-283`), so canonicalization does not drop it. The handler read at `registry/manure-storage.ts:97` and the exported schema now agree.
- Why it matters (historical): the handler accepts `verb` for `action` but the exported schema was believed not to admit it.
- Exact fix: add `verb` to the fallback key set and regenerate, or drop the alias.
- Positive regression: `manage_manure {verb:'status'}` validates.
- Negative regression: an unknown action still returns `VALIDATION_ERROR`.

## CW-09 - Winter applicability is inconsistent at exactly 500 AU

- Severity: Low
- Evidence: source-verified
- Symbols: `tools/registry/manure.ts:460-462` (`>= 500`), `engine/manure-application.ts:234-237` (`> 500`), `engine/manure-storage.ts:1044` (storage AU).
- Why it matters: the boundary comparison differs between callers, and the compost path uses a different AU authority.
- Exact fix: one comparison and one AU authority across all three call sites.
- Positive regression: at 500 AU exactly one ban rule governs the application.
- Negative regression: at 499 AU the provisional window still applies.

## New findings (enhancement pass)

## NEW-01 - First turn after building a windrow bypasses the 7-day interval

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:901-915` (`buildCompostPile` stamps `lastTurnDay` but not `lastTurnYearIndex`), `:941-945` (interval uses `lastTurnYearIndex ?? 0`).
- Why it matters: `lastTurnOrdinal` treats a missing year as 0, so in any year after year 0 the first turn passes the `>= 7` check immediately, even on the build day (e.g. built year 1 day 100: `(1*365+100) - (0*365+100) = 365 >= 7`); the guard that is meant to prevent rapid curing only applies from the second turn onward. Cure still needs 60 days of age, so the impact is limited to turn timing and the labour booked on the windrow, not an early cure.
- Exact fix: stamp `lastTurnYearIndex: clock.yearIndex` in `buildCompostPile`, or derive the ordinal from `builtYearIndex`/`builtDay` when `lastTurnYearIndex` is undefined.
- Positive regression: a windrow built on year 1 day 100 cannot be turned before year 1 day 107.
- Negative regression: a windrow built on year 0 day 100 still cannot be turned before day 107, and a turn after 7 days succeeds.

## NEW-02 - `manage_manure action:apply` discards the engine's settlement data

- Severity: Low
- Evidence: source-verified
- Symbols: `tools/registry/manure-storage.ts:257-278` returns only `{ id }`; the engine result carries `costCents`, `nutrients`, `efficacyFactor`, `finishedKg` and `lostKg` (`engine/manure-storage.ts:1102-1109`).
- Why it matters: the agent cannot see the amendment cost, the nutrients actually applied or the runoff efficacy factor in the tool result, so a penalized winter/setback application looks identical to a clean one; the only way to observe the effect is to re-read the field, and the windrow is already gone.
- Exact fix: return `costCents`, `nutrients`, `efficacyFactor`, `finishedKg` and `lostKg` from the handler on success.
- Positive regression: a winter application returns `efficacyFactor: 0.5` with the cost and applied nutrients; a clean one returns `1`.
- Negative regression: an error result still returns only `{ windrowId, fieldId }` and does not include a fabricated settlement.

## Enhancement pass summary

Re-verified against current source; runtime not re-probed.

| ID | Severity | Disposition |
| --- | --- | --- |
| CW-01 | High | Confirmed (canonical for the same-day compost mint) |
| CW-02 | Medium | Confirmed |
| CW-03 | Medium | Corrected (AU authority named wrongly; outlet gap confirmed) |
| CW-04 | Medium | Confirmed |
| CW-05 | Medium | Confirmed |
| CW-06 | Low | Corrected (stale line refs; rejection code is `UNKNOWN_STRUCTURE`) |
| CW-07 | Low | Confirmed |
| CW-08 | Low | Invalidated (`verb` is in the generated schema) |
| CW-09 | Low | Confirmed |
| NEW-01 | Low | New (first-turn interval bypass) |
| NEW-02 | Low | New (apply drops settlement data) |

Final counts: 0 Critical, 1 High, 4 Medium, 5 Low - 6 confirmed, 2 corrected, 1 invalidated, 2 new.

Cross-report note: CW-01/CW-02/CW-03 share their root cause with `PIT-03`/`PIT-04`/`PIT-05` and `LAG-03`/`LAG-04`/`LAG-05`; the shared owner is `applyFinishedCompost` in `engine/manure-storage.ts`, so one fix serves all three reports. CW-05 overlaps the owner-hour accounting in `tools/registry/manure-storage.ts`.

Fix assessment: CW-01, CW-02, CW-04, CW-05, CW-07 and CW-09 fixes are valid as written. CW-03 was improved above (shared gate, correct AU authority). CW-06 should prefer a `manage_manure action=repair` over extending `repair_structure`, because the latter is structure-only and shared by every structure repair (regression risk); the derate is read at `scoring-nav-helpers.ts:58-70`. CW-08 is moot (invalidated).
