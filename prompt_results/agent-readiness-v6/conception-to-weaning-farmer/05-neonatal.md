# Stage 5 - Neonatal

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** The two-day colostrum window, reserve consumption, missed-calf accounting and neonatal mortality inputs are live and observable. A calf lost at birth still counts as a newborn, which pollutes the coverage ratio.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `give_colostrum` / `manage_livestock action=colostrum` | foundation dispatch + livestock group | `giveColostrum` | consumes reserve | - | colostrum seam | fed/missed result | - | `tools/registry/foundation.ts#give_colostrum`; `livestock-nutrition.ts:434+` | source-verified |
| Exposed | minerals | livestock group | `mineralBalancingDose` | mineral reserve | - | herd | copper view | cost | `livestock-nutrition.ts:285+` | source-verified |
| Exposed | copper risk | livestock group | `assessCopperPoisoning` | withdrawal | - | herd | status | - | `livestock-nutrition.ts:531+` | source-verified |
| Effective | window | `COLOSTRUM_WINDOW_DAYS` 2 | `colostrumStatus` | none | - | birth stamp | window open/closed | - | `livestock-nutrition.ts:38, 351-373` | source-verified |
| Effective | mortality inputs | - | `colostrumMortalityInputs` | neonatalCover/newbornShare | `dailyMortality` at Night | - | - | head loss | `livestock-nutrition.ts:375-390`; `livestock-reserves.ts:196+`; `livestock-tick-helpers.ts:424` | source-verified |
| Effective | cold/wet exposure | - | `thermalReserveForHerd` | mortality/health | Night | reserves | notices | head loss | `livestock-tick.ts:804-820` | source-verified |
| Effective | missed calves | - | `giveColostrum` | `calvesMissed` | Night | seam | alert | - | `livestock-nutrition.ts:446+` | source-verified |
| Dead | mortality shim | - | `mortalityCheck` | none | no caller | - | - | - | `livestock.ts:181-190` | source-verified |

## Trace

- A birth stamps `lastBirthYearIndex/day`, adds `litres / COLOSTRUM_LITRES_PER_CALF` newborns and a colostrum reserve (`livestock-nutrition.ts:410-431`).
- `colostrumStatus` opens the window for ages 0..2 days, counting newborns floored and negative ages closed (`livestock-nutrition.ts:351-373`).
- `giveColostrum` refuses outside the window, caps fed calves to newborns, consumes `litresPerCalf` from the reserve, and returns fed/missed/used counts (`livestock-nutrition.ts:434-500`).
- `colostrumMortalityInputs` returns `neonatalCover = fed/newborns` and `newbornShare = newborns/head`, which `dailyMortality` prices on the Night path (`livestock-reserves.ts:196-260`; `livestock-tick-helpers.ts:424`).
- Minerals and copper assessment mutate reserves and withdrawal through the same herd state (`livestock-nutrition.ts:285+, 531+`).

## Findings

- **CW-01 (Medium, cross-reference).** A dead calf is counted as a newborn with a full reserve, so coverage can be satisfied for a calf that does not exist (`livestock-nutrition.ts:421-429`; `registry-livestock-husbandry.ts:869-887`).
- **CW-05 (Medium).** Prior C-01 persists: `mortalityCheck` (`livestock.ts:181-190`) has no caller; it is a compatibility shim, and the live neonatal mortality runs through `dailyMortality` at `livestock-tick-helpers.ts:424`. The loop is not broken, but the exported helper is misleading.
