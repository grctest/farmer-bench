# Stage 5 — Neonatal

**Verdict: fully functional.** The two-day colostrum window, litre/calf units, reserve consumption, missed-calf accounting and the mortality input are wired and observable.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `give_colostrum` (`foundation.ts:181`) and `manage_livestock` colostrum/feed actions | source-verified |
| Reachable | pass | requires an open window (birth within `COLOSTRUM_WINDOW_DAYS` = 2) and reserve litres | source-verified |
| Executed | pass | `giveColostrum` (`livestock-nutrition.ts:465`) consumes reserve, increments fed/missed | source-verified |
| Effective | pass | `colostrumMortalityInputs` (406) feeds `dailyMortality` as `neonatalCover`/`newbornShare`; missed calves raise mortality | source-verified |
| Observable | pass | `colostrumStatus` (382) reports window, reserve, fed/missed/newborns, age; alerts for calving and care | source-verified |
| Settled/durable | pass | reserve is persisted and decremented in 0.1 L steps; withdrawal ticks for minerals/copper | source-verified |

## Trace

- Engine: `colostrumStatus` (382), `colostrumMortalityInputs` (406), `giveColostrum` (465), `mineralBalancingDose` (316), `assessCopperPoisoning` (558), `dailyMortality` (`livestock-reserves.ts:194`).
- Tool handlers: `registry-livestock-followups.ts#manageLivestockFollowups`, `foundation.ts` colostrum action.
- Persisted state: `herd.colostrum {reserveL, calvesFed, calvesMissed, newborns, lastBirthYearIndex/Day}`.
- Observation: herd alerts, care wizard, `reserves` readout.
- Ledger/NAV: colostrum and mineral purchases are inventory/cash; mortality removes head value.
- Symbols: `COLOSTRUM_WINDOW_DAYS`, `COLOSTRUM_LITRES_PER_CALF`.

## Notes

A birth stamped in the future (rollback) closes the window (negative age), which is the safe direction. Copper poisoning assessment and mineral dosing share the withdrawal path, so over-dosing is priced rather than silent.
