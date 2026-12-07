# Findings and fixes

Ranked Critical / High / Medium / Low.

---

## C-01 (Low) — `mortalityCheck` is an uncalled compatibility shim

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/livestock.ts#mortalityCheck`
  (line 181); comment at `livestock-tick.ts:3`.
- **Why:** grep finds no caller. The live mortality engine is `dailyMortality`
  (`livestock-reserves.ts:196`) called from `livestock-tick-helpers.ts:424`,
  with neonatal inputs from `colostrumMortalityInputs`
  (`livestock-tick-helpers.ts:306`, `livestock-tick.ts:1256`). The shim is dead
  code, not a dead capability. (The dated lead ranked this High; the capability
  is live, so the honest rank is Low.)
- **Exact fix:** delete `mortalityCheck`, or mark it `@deprecated` and add a
  code comment pointing at `dailyMortality`.
- **Positive regression:** grep for `mortalityCheck(` finds no call site.
- **Negative regression:** neonatal mortality for a herd with zero colostrum
  cover is strictly higher than with full cover through
  `colostrumMortalityInputs`.

---

## C-02 (Low) — Calving due-day is forecast-only

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/foundation.ts:679-691`,
  `src/farmbench/engine/observe-views.ts:2540-2546`,
  `src/farmbench/engine/livestock-breeding.ts#advanceGestation`.
- **Why:** `calvingDue.dueDay` is now published (partially closed), but the
  scheduled `parturition` item is stamped `forecastOnly`; the actual birth is
  triggered by `daysBred >= gestationDays`, not by the scheduled item. Both use
  `BREEDING_WINDOWS`, so they agree, but the item is advisory.
- **Exact fix:** either document `forecastOnly` in the tool description, or
  consume the scheduled parturition item when firing the birth so one clock is
  authoritative.
- **Positive regression:** a bred cow's `calvingDue.dueDay` equals
  `breedDay + BREEDING_WINDOWS.cow.gestationDays`.
- **Negative regression:** a caller-supplied `gestationDays` does not change
  `dueDay`.

---

## C-05 (Low) — Breed schema accepts arguments the handler ignores

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:245-252`.
- **Why:** `gestationDays` and `sireBirthWeightKg` are accepted from the caller
  but echoed in `ignoredBreedingArgs` and never used; gestation comes from
  `BREEDING_WINDOWS`. This is safer than trusting the caller but is silent
  friction: the argument appears to work.
- **Exact fix:** remove them from the accepted schema, or keep them and always
  return `ignoredArgs` in the success payload.
- **Positive regression:** `manage_livestock {action:'breed', gestationDays: 10}`
  returns `ignoredArgs: ['gestationDays']` and the birth still occurs at the
  species window.
- **Negative regression:** `sireBirthWeightKg` supplied through the tick
  (`livestock-tick.ts:721`) still feeds `dystociaRisk`.

---

## Counts

Critical 0 · High 0 · Medium 0 · Low 3.
