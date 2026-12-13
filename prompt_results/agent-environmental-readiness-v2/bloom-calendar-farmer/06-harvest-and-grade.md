# Stage 6 - Harvest and grade: extraction, grade, settlement

Verdict: **WORKS** for capacity, hold and settlement; **PARTIAL** for the
bloom-to-grade chain because the grade inputs are latched rather than live.

## What works

- `manage_bees action=harvest` dispatches to `harvestApiaryHoney`
  (`registry-livestock-bees.ts` 272; `registry-apiary-harvest.ts` 62-441).
- Phase and frequency gates: only `evening` (`registry-apiary-harvest.ts`
  68-74), and one harvest per apiary day (`76-92`), with a next-available day.
- Capacity is real: extraction and storage ceilings come from
  `harvestCapacity` (`apiary-quality.ts` 913-945) over the booked seam
  capacities plus one farm default for unbooked colonies
  (`registry-apiary-harvest.ts` 143-179); a zero-capacity attempt is refused
  and a partial harvest leaves the rest in the supers (`180-193`, `427`).
- Grade is state-derived, not caller-declared: `honeyGrade` from persisted
  moisture/purity/crystallization/residue/smoke (`registry-apiary-harvest.ts`
  252-268), lot grade is the worst colony grade (`275-284`), and caller
  moisture/purity/taint/crew/wage keys are echoed as `ignoredArgs`
  (`241-251`).
- Labour is priced from worker wages or the loaded owner rate
  (`apiary-quality.ts` 208-240), cash is checked (`registry-apiary-harvest.ts`
  218-233), and the harvest posts a balanced inventory/livestock_sales/labour
  ledger entry with a chain-audit row (`358-404`).
- Withdrawal holds and residue violations block harvest/trade through
  `honeyTradeBlocked`/`apiarySaleBlocked` (`registry-apiary-harvest.ts`
  36-59; `apiary.ts` 28-37).
- Buyer standing is recomputed from persisted contract/residue history
  (`registry-apiary-harvest.ts` 311-342; `apiary-quality.ts` 497-549).

## What is broken for an agent

1. Grade inputs are latched from the first tick (F33-07), so a colony that
   starts in dearth keeps 80% purity even through a later bloom; the bloom
   calendar cannot improve the harvest grade after day one.
2. The unbooked default capacity is a single farm-wide 200 kg extraction /
   500 kg storage shared by all unbooked colonies, not per colony
   (`registry-apiary-harvest.ts` 146-177). The doc
   (`lat.md/livestock.md` 51) calls this "share the farm defaults", so it is
   intended, but an agent with many unbooked colonies hits the cap early and
   must book `stand_upkeep` capacity.
3. Honey in rented-out colonies is excluded from harvest
   (`registry-apiary-harvest.ts` 93-100); the contract window reserves the
   colony, and the agent has no way to extract its honey until the contract
   settles.

## Fix

- Carry a per-day bloom-derived purity into storage settlement instead of the
  first-tick latch (F33-07).
