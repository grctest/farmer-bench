# Stage 4 — Calving

Public tool: `manage_livestock action=assist_birth {method:jack|vet|section}`;
unassisted Night calving with dystocia roll.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Night caller | Persisted state | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `assistBirthLivestock` (`registry-livestock-husbandry.ts:751-914`) | final-7-day window: `daysBred < gestationDays−7 ⇒ VALIDATION_ERROR` no-birth-due (`:761-780`) | `dystociaRisk({species, sireBirthWeightKg?(persisted), damWeightKg?(persisted)})` (`:790-798`); operator skill from assigned worker via `routineOperatorSkill`, clamped 0–1, caller `skill` ignored+echoed (`:799-804,909`) | — | head+1 (or death row if lost), `newbornHead:1`, breeding open, dairy lactation reset, `recordHerdBirth(..., COLOSTRUM_LITRES_PER_CALF)` (`:854-873`) | `DYSTOCIA_LOSS` code on lost jack pull; birth/death movement rows head=1 (`:874-890`) | fee by method from `ASSIST_FEES_CENTS` via veterinary→cash, cash re-derived (`:805-853`); insufficient ⇒ `INSUFFICIENT_FUNDS` pre-mutation | SV — pass |
| Effective | method ladder: `section` calf always lives, dam −5 health; `jack` non-routine: seeded draw `< jackLossProbability×(2−skill)` ⇒ calf lost, dam −8; `< assistedProbability` ⇒ dam −3; `vet` safe | — | draw on `assist_birth` coordinate (`:823-844`) | — | healthPct persisted | severity/note returned | fee posts even on loss (handler posts before movement branch) | SV — pass |
| Effective | unassisted uses same persisted inputs | — | Night: `damSideDystociaRisk(herd)` when no sire weight persisted, else persisted sire weight (`livestock-tick.ts:955-971`); `dystociaAtCalving(...)` rolls; night notice `DYSTOCIA` (`:972-984`) | tick calfLost excludes birthGain from head (`:1769-1770`) and appends death movement (`:1806-1814`) | head/health/newborn seams | notice + status risk (`foundation.ts:358`) | no fee (unassisted) | `engine/livestock-husbandry.ts#dystociaAtCalving:635` (`calfLost` `:625,668`); `engine/care.ts#damSideDystociaRisk:794` | SV — pass |
| Observable | alerts before window closes | `calvingDue` ≤14d alerts (`observe-alerts.ts:1762-1774`); assist window is final 7d, so alert precedes window opening by ≥7d of warning (arithmetic) | `get_herd_status` dam-side risk field | Night tick | — | enabling tool `get_herd_status`/`manage_livestock` | — | SV — pass |

## Trace

Assisted and unassisted paths read the **same** persisted sire/dam inputs
(breed-time `breedingInputs.sireBirthWeightKg`, catalog-derived; dam
`avgWeightKg`), with the dam-side fallback when no sire weight was persisted
— so a bought-bred herd does not skip the roll. Manual `parturition` action
is a third, explicitly-gated path (`NOT_DUE` until `daysBred ≥ gestation`,
then `advanceGestation`, litter from reproduction curve,
`registry-livestock-husbandry.ts:1440-1550`) and agrees with the Night clock.

**Stage verdict: Fully functional (source-verified).** Runtime not re-probed.
