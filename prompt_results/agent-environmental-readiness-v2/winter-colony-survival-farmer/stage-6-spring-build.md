# Stage 6 — Spring build (winter-colony-survival farmer)

**Purpose.** Do surviving colonies drive honey flow and pollination contracts in spring?

## What works

Survivors remain in `state.apiary` with `springSurvivors` set (`bees.ts:1418-1422`); their `colony.population`/`healthPct` feed `nectarFlow` (`:1105-1118`) and `effectiveHives`/contract colony selection (`registry-apiary-contracts.ts:169-175,406-414`; `registry-apiary-harvest.ts:75-82`). Requeened/recovering colonies rebuild population toward a cap (`bees.ts:1192-1206`), and splits are gated by `splitGate` (`apiary-gates.ts:87-124`). Winter feed deficits are cleared at the nectar-season start Night (`bees-winter-storage.ts:57-70`), so spring flow can restart. `source-verified`; `lat.md/livestock.md#Shared apiary gates`.

## What is broken / missing

No open finding. Spring build follows survivor strength.

## How to fix

No fix required.
