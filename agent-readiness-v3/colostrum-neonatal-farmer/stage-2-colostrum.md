# Stage 2 — Colostrum

## Intended behavior

`lat.md/livestock-systems#Nutrition and growth` names `giveColostrum` and `COLOSTRUM_WINDOW_DAYS` as the neonatal care primitive: a newborn must be fed inside a short window at a real cost, and the feeding must change survival. `lat.md/tool-domains#Schema fallbacks` requires the tool arguments (timing, dose, species) to be expressible by a native tool-caller.

## What works now

- Exposed and reachable. `manage_livestock` dispatches `colostrum`, `give_colostrum`, and `feed_colostrum` to `colostrumFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:713-767,1045-1047`), which calls `giveColostrum` (`src/farmbench/engine/livestock-nutrition.ts:327-391`). Timing (`litres`, `calves`, `litresPerCalf`) and herd id are accepted.
- The reserve is populated at birth (FX-01). `recordHerdBirth` is called with `Math.max(1, birthGain) * COLOSTRUM_LITRES_PER_CALF` in `src/farmbench/engine/livestock-tick.ts:994-998`; probe showed `reserveL: 4` after a two-lamb drop. This closes the v2 "colostrum dead end" (v2 cow-farmer F3).
- Real state mutation. A probe call `{ calves: 4, litresPerCalf: 2 }` on a 4 L reserve returned `fedCalves: 2, missedCalves: 2, litresUsed: 4` and wrote `reserveL: 0, calvesFed: 2, calvesMissed: 2, lastFedDay: 2` to the herd.
- Window gating works. `colostrumStatus` computes `windowOpen` as `ageDays <= COLOSTRUM_WINDOW_DAYS` (`src/farmbench/engine/livestock-nutrition.ts:290-308`); the same call four days later returned `VALIDATION_ERROR` / `no birth inside the colostrum window` with `ageDays: 4`.

## What is broken or missing now

- **No survival effect (CN-01, Critical).** `calvesFed` and `calvesMissed` are written only in `giveColostrum` and read only in `colostrumStatus`/`get_herd_status`. A repository-wide search finds no mortality, health, welfare, growth, or scoring consumer. `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts:176-237`) has inputs for feed, water, condition, health, thermal stress, crowding, disease, and coarse age only; `mortalityCheck` (`src/farmbench/engine/livestock.ts:141-150`) passes none of them from colostrum. Probe: two seed-1 runs with the same 40-ewe bred herd, one fed colostrum and one not, ended with identical head counts after 60 days. The birth window is bookkeeping, not survival.
- **No cost (CN-07, Medium).** `colostrumFollowup` posts no ledger entry and consumes no purchased SKU; it only calls `recordChainAudit` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:747-756`). Colostrum is free, unlike minerals (inventory consumed) and copper (vet bill). The prompt's "its cost" question has no in-world answer.
- **Newborn count is inferable only from reserve (CN-08, Medium).** The `calves` argument is caller-supplied; the agent must reverse-engineer the drop size from `reserveL / litresPerCalf`. In the probe, asking for 40 calves on a 4 L reserve produced `calvesMissed: 38` even though only two lambs were born — a misleading "missed" count.
- **Assisted births break the chain (CN-03, High).** `assistBirthLivestock` calls `recordHerdBirth(birthed, state.clock)` with no `reserveL` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:708-724`), so an assisted calving produces `reserveL: 0` and a subsequent `give_colostrum` can only report "no colostrum reserve available". The v2 fix at the Night path was not mirrored here.
- **Stillbirths bank unused colostrum (CN-12, Low).** `livestock-tick.ts:994-998` books reserve from `birthGain` even when `dystociaAtCalving` reports `calfLost` and head is reverted at `:977`.

## Exact fixes

1. Add a `colostrumFed`/`neonatalCover` input to `src/farmbench/engine/livestock-reserves.ts#dailyMortality` (reduce neonate base rate when fed inside the window, increase when `calvesMissed > 0`), thread it from `src/farmbench/engine/livestock-tick.ts` where `herd.colostrum` is available, and pass it through `src/farmbench/engine/livestock.ts#mortalityCheck`. This is the change that makes CN-01 real.
2. In `src/farmbench/tools/livestock/registry-livestock-followups.ts#colostrumFollowup`, post a balanced per-litre ledger entry (or consume a purchased `colostrum-replacer` inventory lot) and report `costCents` in the result.
3. In `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#assistBirthLivestock`, pass a reserve: `recordHerdBirth(birthed, state.clock, COLOSTRUM_LITRES_PER_CALF)` (and zero it in `livestock-tick.ts:997` when `dystocia?.calfLost === true`).
4. Add `newborns` to `ColostrumStatus`/`recordHerdBirth` and clamp `missedCalves` to `newborns - fedCalves` so the readout cannot claim 38 missed lambs from a two-lamb drop.
