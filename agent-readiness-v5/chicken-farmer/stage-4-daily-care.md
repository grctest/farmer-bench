# Stage 4 — Daily care

## Intent

`lat.md/livestock.md#Herds`, `lat.md/livestock-systems.md#Species-specific-husbandry`, `lat.md/livestock-systems.md#Predation-and-barn-hygiene`, and `lat.md/nutrient-herd-detail.md#Reserves-and-mortality` describe real feed/water/collection, litter and brooder chores, bedding, welfare, and predation effects.

## Surface trace

- `manage_livestock` feed/water/collect handlers are in `src/farmbench/tools/livestock/registry-livestock.ts:288-1207`.
- `husbandry_task` is registered at `src/farmbench/tools/registry/animal-care.ts:212-515`.
- Species chores are implemented in `src/farmbench/engine/species-husbandry.ts:156-403` and registered at `src/farmbench/tools/registry/species-husbandry.ts:16-84`.
- Predation controls and Night events are implemented in `src/farmbench/engine/predation.ts:197-559` and registered at `src/farmbench/tools/registry/predation.ts:22-145`.
- Night bedding draw is in `src/farmbench/engine/livestock.ts:363-453`.

## What works — runtime-probed and source-verified

- Inventory-fed layers received real feed and water reserves; daily egg collection created inventory lots and sales posted cash.
- Care ledgers recorded feed/water actions and exposed due reasons.
- Species registration, litter management, and egg-count chores posted their published costs and changed state.
- Predation registration, controls, hygiene, and Night loss paths are wired.
- Bedding is consumed from inventory; a shortage raises a notice and poultry health penalty.
- The normal `manage_livestock collect` allowlist still prevents relabelling eggs as spent hens.

## Broken or misleading

### CF-22 — `collect_eggs` mints product units

`performSpeciesChore` computes `dozens = round(head * 0.08)` and adds `dozens * 12` to `productUnits` (`species-husbandry.ts:196-207`). It does not require a laying batch, photoperiod, feed, molt recovery, or even layer species; any registered poultry herd passes the species-kind gate (`:169-172`).

**Runtime-probed.** Ten broilers with zero eggs gained 12 egg units from one `collect_eggs` chore. In the layer year, the chore added 17,460 eggs beyond normal production and cost 254,800¢, improving profit by 209,218¢ despite its fee. This is a money-mint path and a direct violation of the production model.

### CF-23 — `husbandry_task feed` creates feed for free

`creditCareReserves` adds a full day of feed and feed value without drawing inventory or posting a ledger entry (`src/farmbench/engine/care.ts:374-417`). `husbandry_task` calls it for feed/water (`tools/registry/animal-care.ts:270-281`).

**Runtime-probed.** One feed task on 60 layers raised NAV by 198¢, cash did not change, and the inventory ledger balance did not change. This bypasses `order_input` and `manage_livestock feed`.

### CF-29 — exact-ration care can falsely starve the flock

`updateLivestock` uses strict floating-point comparisons for starvation (`src/farmbench/engine/livestock.ts:239-240`). The care task credits exactly 6.6 kg/day for 60 layers; four 1.65 kg tick consumptions leave a tiny negative residue, so the Night tick treats the herd as short.

**Runtime-probed.** With `husbandry_task feed/water`, health fell from 100 to 96.46 on the first day and the flock declined from 60 to zero over the year. With a 7 kg inventory feed, health stayed at 100 and the flock stabilized at 57 after early background losses.

### CF-31 — species Night dynamics and brooder checks are not live

`advanceSpeciesChoresNight` decays litter, expires brooder temperature, applies health penalties, and emits missed-chore notices (`species-husbandry.ts:329-403`), but `runNightDomainPasses` never calls it (`labor-system.ts:541-564`).

**Runtime-probed.** Litter condition set to 80 remained 80 after 15 dispatcher-driven days. The W4 test calls the helper directly, so it does not catch the missing integration.

The species chore writes `speciesDetail.brooderTempC` (`species-husbandry.ts:182-188`), while live `herdDiscipline` reads `herd.brooderTempC` (`src/farmbench/engine/livestock-husbandry.ts:285-296`). The two seams are disconnected.

## Exact fixes

1. Remove production credit from `collect_eggs`; make it a care stamp plus a call to the real collection path, gated on laying layers and withdrawal state.
2. Remove free reserve creation from generic husbandry care, or require a real inventory lot and balanced ledger posting.
3. Add an epsilon to feed/water sufficiency and starvation checks and normalize reserve quantities after consumption.
4. Call `advanceSpeciesChoresNight` from `runNightDomainPasses`; unify the brooder-temperature seam; add a dispatcher-level 15-day regression.

## Verdict

**Exposed: yes. Reachable: yes. Functional: partial.** Core inventory care works, but the alternate care/chore paths can mint assets, kill a correctly cared-for flock, or bypass the live Night model.
