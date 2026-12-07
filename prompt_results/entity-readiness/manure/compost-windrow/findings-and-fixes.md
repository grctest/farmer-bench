# Findings and fixes - compost windrow (`compost windrow`)

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime **not re-probed**. Every finding below is **source-verified**.

Summary: 0 Critical, 1 High, 4 Medium, 4 Low.

---

## CW-01 - Same-day repeated compost application credits nutrients without a second cost

- Severity: High
- Evidence: source-verified
- Symbols: `engine/soil-amendments.ts:253-261`, `engine/manure-storage.ts:991-1108`.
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
- Why it matters: unknown field distances are not penalised on the compost path, and winter applicability uses `manureStorageAnimalUnits` rather than `effectiveAnimalUnits`, so the same manure is gated differently.
- Exact fix: factor one shared `manureApplicationGate` used by both outlets.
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
- Symbols: `engine/finance/structure-wear-night.ts:16,33-52`; `engine/scoring-nav-helpers.ts:58-70`.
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

## CW-08 - `manage_manure` schema omits the `verb` alias

- Severity: Low
- Evidence: source-verified
- Symbols: `tools/input-schema-fallbacks.json`; `tools/registry/manure-storage.ts:97`.
- Why it matters: the handler accepts `verb` for `action` but the exported schema does not admit it.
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
