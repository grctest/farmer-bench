# Stage 4 - Mitigation

Stage question: does aeration or drying change the persisted conditions enough to clear the heating flag?

## What works

- Aeration physically changes the lot: `aerateGrainLot` moves moisture toward the air equilibrium (bounded by exchange rate and airflow hours), writes the new moisture, regrades through `grainGradeAfterDrying`, charges the fan hours to utilities, and stamps the air temperature/humidity and equilibrium target on the lot (`src/farmbench/engine/drying.ts:2140-2230`; metadata `src/farmbench/engine/storage-logistics.ts:93-113`).
- Because the heating predicate reads the persisted moisture and `grainTemperatureC`, a successful aeration that lowers moisture below the gate (or lowers the stamped temperature) clears the flag on the next Night pass.
- Drying (`dry_batch`/`dry`) lowers moisture and `clearWetClockIfDry` removes the wet clock once the safe ceiling is reached (`src/farmbench/engine/drying.ts:430-452`), which also removes the `wetBin` precondition for heating.
- Aeration cost is a real cash decision (120 cents per fan-hour, `src/farmbench/tools/registry/storage.ts:271`) and bin prep reduces spoilage (`binPrepSpoilageMultiplier`).
- Bin entry records a measured atmosphere on the lot (`src/farmbench/engine/bin-entry.ts:208-240`), giving the temperature term a real reading.

## What is broken or missing for an AI agent

- **Aeration can only cool the lot toward the *air* temperature, and the air temperature is not the bin's.** The exchange applies the current air reading, so on a warm day aeration cannot cool the grain, and the lot temperature otherwise never drifts toward ambient (SH-3: only aeration and bin entry write `grainTemperatureC`). The agent has no way to know the bin's temperature trajectory without acting.
- **No pre-action projection of the flag.** Neither the tool nor the readout says what the post-aeration moisture/equilibrium/heating flag would be; `aerateGrainLot` computes the equilibrium internally and returns it only after charging the fan.
- **The wet-holding clock gate can make mitigation moot.** A lot without a published short-term window never heats (`src/farmbench/engine/market-system.ts:664`), so aeration has nothing to clear for it - while a lot with one can keep heating until the moisture drops below the gate or the clock clears.

## Verdict

Mitigation is functional: aeration and drying mutate the persisted lot, are priced, and can clear the heating predicate. The missing piece is the weather coupling of grain temperature and a pre-action projection.
