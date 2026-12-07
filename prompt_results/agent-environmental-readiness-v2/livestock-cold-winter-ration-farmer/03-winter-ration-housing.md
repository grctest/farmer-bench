# Stage 3 — Winter ration and housing

Does `winterRationForHousing` plus housing placement mutate state rather than just warn?

## What works

- `winterRationForHousing` returns structured hay/silage/bedding kg per head, frozen-water fraction and ice-breaking hours (`src/farmbench/engine/grazing.ts:547-590`). It is consumed by the night tick to set `feedNeedPerHead` and to top up reserves from inventory (`src/farmbench/engine/livestock-tick.ts:1336-1392`), and by the bedding path (`src/farmbench/engine/livestock.ts:409-470`).
- Winter top-up debits real inventory and posts a ledger cost (`topUpWinterReserve` at `livestock-tick.ts:1353-1363`), so it is not notice-only.
- Housing is a persisted seam; `winterRationForHousing` branches on `range` vs `confined`.

## What is broken or missing

- **Confined housing silently assumes heated water.** `const heated = input.waterHeated ?? input.housing === 'confined'` (`grazing.ts:559`). The tick calls it without `waterHeated` (`livestock-tick.ts:1337-1342`), so any confined herd reports zero frozen water and zero ice-breaking labour even when the agent never installed a heater. The water-heater decision the persona is supposed to make is bypassed by the default.
- Housing placement is expressed through herd seams rather than a dedicated, discoverable "move stock into winter housing" tool in the paths inspected; the agent must already know which seam to set.
- `winterActive` is recomputed inside both `winterRationForHousing` and the tick with the same `isPastureGrowingSeason`, which is correct but duplicated.

## Evidence

- `src/farmbench/engine/grazing.ts:547`, `:559`
- `src/farmbench/engine/livestock-tick.ts:1337`
- `src/farmbench/engine/livestock.ts:409`
