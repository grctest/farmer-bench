# Findings and fixes

## CW-1 (High) — `mortalityCheck` is a compatibility stub with no caller (prior C-01)

- **Where:** `src/farmbench/engine/livestock.ts#mortalityCheck` (181); live paths `src/farmbench/engine/livestock-reserves.ts#dailyMortality` (194) and `src/farmbench/engine/livestock-nutrition.ts#colostrumMortalityInputs` (406).
- **Why:** the stub is exported but only mentioned in a comment (`livestock-tick.ts:3`); no tick calls it.
- **Effect:** an auditor or agent reading the exported API can mistake the stub for the mortality engine; the real mortality inputs (feed, water, condition, thermal, crowding, disease, colostrum) live elsewhere.
- **Fix:** delete the stub (and its export) or re-export the live helper under the old name; add a test that the live tick path uses `dailyMortality`.
- **Positive regression:** removing the stub leaves all mortality tests green through `dailyMortality`.
- **Negative regression:** a herd with zero colostrum cover still loses newborn head at the live path.

## CW-2 (Medium) — Pregnancy loss is unobservable

- **Where:** `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (294-310).
- **Why:** on a seeded loss the function returns only `breeding: {status: 'open', daysBred: 0}`.
- **Effect:** the herd looks the same as one that was never bred; no notice, movement row or counter records the loss, so the agent cannot diagnose a poor calf crop.
- **Fix:** return a loss flag and append a `pregnancy_loss` movement/notice with the seed-visible cause.
- **Positive regression:** a thin, diseased dam produces a visible loss notice and counter.
- **Negative regression:** a successful calving still adds head and resets the dam.

## CW-3 (Low) — Parturition forecast rows matched by species

- **Where:** `src/farmbench/engine/livestock.ts` (scheduled sweep at 722-736).
- **Why:** a due `parturition` row is kept while `livestock.find(candidate => candidate.speciesId === item.productId)` is bred, ignoring the herd id embedded in `item.id` (`BREED-<herdId>-...`).
- **Effect:** with two cow herds, one calving can clear the other's forecast or keep a stale row.
- **Fix:** parse the herd id from `item.id` (or store `herdId` on the item) and compare that herd.
- **Positive regression:** two herds, one calves → only its row clears.
- **Negative regression:** a still-bred herd keeps its row.
