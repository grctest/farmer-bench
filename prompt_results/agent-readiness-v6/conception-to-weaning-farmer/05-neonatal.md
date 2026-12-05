# Stage 5 — Neonatal

Public tools: `give_colostrum` / `manage_livestock action=colostrum|
give_colostrum|feed_colostrum` (`registry-livestock-followups.ts:862`),
minerals/shelter actions on the same surface.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Night caller | Persisted state | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `giveColostrum(herd,{litres?,calves?,litresPerCalf?},clock)` (`livestock-nutrition.ts:431-499`) | window: `colostrumStatus` open iff birth age ≤ `COLOSTRUM_WINDOW_DAYS=2` (`:351-370`); closed ⇒ `allowed:false`, 'no birth inside window', no mutation | calves clamped to `newborns` when known; litresPerCalf floor 0.1, default 2L; capacity = floor(min(reserve,requested)/perCalf); `missedCalves = calves − fed` persisted | Night mortality reads cover (below) | `colostrum {reserveL, calvesFed, calvesMissed, lastFed*}` | reason strings distinguish fed/partial/none | no cash (reserve consumed) | SV — pass |
| Executed | birth seeding of reserve/newborns | — | assisted: `recordHerdBirth(...,2L)` ⇒ +1 newborn (`husbandry:855-873`); Night: `recordHerdBirth(..., max(1,birthGain)×2L)` (`livestock-tick.ts:1798-1804`); `recordHerdBirth` adds `round(litres/2)` newborns only on a new birth day (`livestock-nutrition.ts:407-428`) | same-day second birth does not double-count newborns | reserve/newborn seams | — | — | SV — pass |
| Effective | Night neonatal mortality into herd state | — | `colostrumMortalityInputs` ⇒ `{neonatalCover: fed/newborns, newbornShare: newborns/head}` (`livestock-nutrition.ts:372-387`); callers: dam-disease neonatal leg (`livestock-tick.ts:1241-1255`) and tick-helpers sufficiency path (`livestock-tick-helpers.ts:308`) | `dailyMortality` settles integer head loss (`livestock-reserves.ts:196`; caller `livestock-tick-helpers.ts:426`) | head decremented via tick settlement; death movements appended (`livestock-tick.ts:1786-1795`) | `colostrumStatus` in herd status/alerts (`observe-alerts.ts:2755`) | herd value falls with head | SV — pass on live path |
| Effective | minerals/copper | followup handlers | `mineralBalancingDose`, `assessCopperPoisoning` (`livestock-nutrition.ts:528+`): sheep×cattle-mineral only, dose/head, severity, deaths share, withdrawal days, vet cost; attribution cap 100 head disclosed (`COPPER_DOSING_PER_HEAD_CAP:111`) | tick applies health/death stamps | dose stamps bounded (`MAX_COPPER_DOSE_STAMPS=16`) | sale gate reports cap (Stage 6) | vet cost in assessment (posted by handler path) | SV — pass |
| Dead shim | `mortalityCheck` | exported from `livestock.ts:176` | delegates to `dailyMortality` but **grep over `src/**` = definition + comment only** (`livestock-tick.ts:3` self-labels it superseded) | none | none | none | none | **C-01 High** (misdirection, not live failure) |

## Trace

Units integrity: litres (reserve, 2L/calf) → calves (integer clamp) → head
(integer mortality) are kept distinct in `giveColostrum`; missed calves are
counted, not silently fed. Stale coverage resets at year rollover
(`resetColostrumForYear:390-404`). The live mortality engine is
`dailyMortality` + colostrum-cover inputs in the tick; citing
`mortalityCheck` as the neonatal engine (as older docs/prompts do) is wrong.

**Stage verdict: Fully functional on the live path (source-verified);
C-01 dead shim ranked High for misdirection.** Runtime not re-probed.
