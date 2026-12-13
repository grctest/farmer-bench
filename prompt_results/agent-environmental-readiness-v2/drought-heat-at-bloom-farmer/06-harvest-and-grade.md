# Stage 6 - Harvest and grade: does drought-depressed nectar change cash?

Verdict: **WORKS** as a capacity/hold/settlement chain; **PARTIAL** as a
drought signal because drought changes quantity before harvest, not grade.

## What works

- `manage_bees action=harvest` is routed (`registry-livestock-bees.ts` 272) to
  `harvestApiaryHoney` (`registry-apiary-harvest.ts` 62-441): evening-only
  (68-74), once per apiary day (76-92), capacity-gated through
  `harvestCapacity` (`apiary-quality.ts` 913-945; caller 143-193), labour
  priced from state (218-241), cash checked (223-233), caller grade inputs
  ignored and echoed (241-268), worst-colony lot grade (275-288), and one
  balanced inventory/livestock_sales/labour ledger entry (358-372).
- Drought lowers `honeyKg` through the forage multiplier described in stage 3,
  so less honey is available to extract; the harvest itself does not read
  drought.
- `honeyGrade` (`apiary-quality.ts` 128-180) grades moisture, purity,
  crystallization, residue and smoke; storage conditions enter through
  `apiaryStorageQuality` (339-392) in the harvest's per-colony grade
  (252-268).

## What is broken for an agent

1. Heat has no effect on grade or on the harvest path - it only reduces the
   crop yield elsewhere. A hot bloom leaves honey grade unchanged (F34-01).
2. Drought can leave a colony with zero honey at harvest, in which case the
   tool answers `INSUFFICIENT_INVENTORY` (`registry-apiary-harvest.ts`
   196-211); that is correct but the agent gets no drought attribution in the
   response.
3. The default farm-wide extraction/storage capacity (`apiary-quality.ts`
   19-26; caller `146-177`) can bind before drought does, making a dry year
   look capacity-limited rather than nectar-limited.

## Fix

- Include the resolved drought/heat basis in the harvest response so an agent
  can attribute a low yield to environment vs capacity.
