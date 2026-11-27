# Stage 3 — Bedding and dry zones

**Verdict: Partially ready.** The bedding husbandry task writes a real care stamp that cuts cold-wet risk, and winter straw consumption is real; the dry-window inconsistency and lack of a quantity tool remain.

## What works

- `husbandry_task task=bedding` writes `herd.care.lastBeddingDay/YearIndex` (`lat.md/livestock-systems#Welfare and husbandry`); `herdDiscipline` reads that stamp as `beddingDry` and multiplies the cold-wet exposure by 0.4 when dry (`livestock-husbandry.ts:353-371`, `livestock-ration.ts:963-968`).
- Winter straw demand is consumed from inventory for every herd with a 1.5× peak (`livestock.ts:363-433`), so dry-bedding supply has a real cost and can run short.
- Observation exposes `beddingDry` and the newborn alert names shelter + dry bedding as the response (`observe-views.ts:1391-1413`, `observe-alerts.ts:949-956`).

## What is broken / missing for an agent

- Window mismatch: `<= 7` days in settlement (`livestock-husbandry.ts:362-364`) vs `<= 2` days in observation/alerts (`observe-views.ts:1391-1393`, `observe-alerts.ts:933-935`). An agent can be told bedding is dry when the Night pass will treat it as damp (or vice versa).
- There is no `allocate_bedding kg` action: the agent can only record a bedding task or buy `straw-bedding`, with no direct link between kilograms bought and `beddingDry` (the stamp is date-based).
- Bedding-short health penalties apply only to poultry (`livestock-tick.ts:288-292`), so a newborn ruminant's dryness depends on the chore stamp, not on actual straw on hand.

## How to fix

- Introduce one `BEDDING_DRY_DAYS` constant used in all three files; make `beddingDry` also require positive bedding inventory; add a bedding-allocation action with quantity.

## Citations

`lat.md/livestock-systems#Welfare and husbandry`; `lat.md/environmental-systems#Environmental readiness integration`; `src/farmbench/engine/livestock-husbandry.ts:353-371`; `src/farmbench/engine/livestock-ration.ts:963-968`; `src/farmbench/engine/livestock.ts:363-433`; `src/farmbench/engine/observe-views.ts:1391-1393`; `src/farmbench/engine/observe-alerts.ts:933-935`; `src/farmbench/engine/livestock-tick.ts:288-292`.
