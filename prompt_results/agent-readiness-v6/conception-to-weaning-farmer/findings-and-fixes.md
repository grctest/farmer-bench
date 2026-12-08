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
- **Re-verified:** `mortalityCheck` still has no caller
  (`livestock.ts:181`; only the superseded-stub comment at `livestock-tick.ts:3`);
  live mortality is `dailyMortality` (`livestock-reserves.ts:196`) called at
  `livestock-tick-helpers.ts:424` with colostrum inputs at `:305-309` and
  `livestock-tick.ts:1256-1265` (source-verified).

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
- **Re-verified:** `calvingDue` at `foundation.ts:679-694` and
  `observe-views.ts:2540-2549`; the birth trigger is `advanceGestation`
  (`livestock-breeding.ts:79-86`, `daysBred + 1 >= gestationDays`), and the
  forecast row is cleared at `livestock.ts:726-738` (source-verified).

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
- **Re-verified:** the breed handler ignores caller `gestationDays` /
  `sireBirthWeightKg` (`registry-livestock-husbandry.ts:245-252`), echoes them at `:654-656`, and
  uses the catalog/published sire weight (`:384-398`); the tick's dam-side
  fallback writes `sireBirthWeightKg` at `livestock-tick.ts:712-724`
  (source-verified).

## New findings (enhancement pass)

### NEW-01 (Medium) - `assist_birth` delivers one calf and ignores the litter curve

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#assistBirthLivestock`
  (`:859-878`); automatic path `src/farmbench/engine/livestock-tick.ts:1793-1829`;
  litter resolution `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`
  (`:314-343`).
- **Why:** the assisted path hard-codes one newborn: `head + 1`,
  `newbornHead: 1`, `COLOSTRUM_LITRES_PER_CALF` and no `litterAccumulator`
  update (`registry-livestock-husbandry.ts:860-878`). The automatic Night path
  uses the species litter draw and carries the fractional remainder
  (`livestock-breeding.ts:314-343`, `livestock-tick.ts:1823-1829`). For ewes
  (~1.5) and sows (~10) the paid, safer assisted route therefore produces fewer
  offspring than doing nothing - a perverse incentive - and the two birth paths
  disagree on head. The assist path also banks one colostrum ration even when
  `calfLost` is true (`:877`), while the automatic path banks zero
  (`livestock-tick.ts:1826-1828`).
- **Exact fix:** extract one `resolveBirthLitter(herd)` helper returning
  `{ head, remainder }` from the curve + accumulator and use it in both
  `advanceHerdGestation` and `assistBirthLivestock` for `head`, `newbornHead`,
  the colostrum bank (zero when the calf is lost) and the birth movement row.
- **Positive regression:** assisting a ewe at term across two cycles yields the
  same accumulated head as two automatic calvings (1.5-average curve).
- **Negative regression:** a lost calf adds no head **and** banks no colostrum;
  the litter accumulator is consumed exactly once.

## Enhancement pass summary

| Finding | Disposition | Fix assessment |
| --- | --- | --- |
| C-01 | Confirmed (Low; capability is live, so the original High lead is correctly downgraded) | Valid as written |
| C-02 | Confirmed (Low) | Valid as written |
| C-05 | Confirmed (Low) | Valid as written; central `ignoredArgs` policy is the cross-report resolution |
| NEW-01 | New (Medium) | Valid as written |

Counts: 0 Critical, 0 High, 1 Medium, 3 Low (original 0/0/0/3).

---

## Counts

Critical 0 · High 0 · Medium 0 · Low 3 (original; after the enhancement pass:
Critical 0 · High 0 · Medium 1 · Low 3).
