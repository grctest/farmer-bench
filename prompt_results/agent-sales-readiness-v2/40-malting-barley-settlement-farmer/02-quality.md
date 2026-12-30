# Quality

## Scope

Does `maltingBarleyQuality` compute the spec from real crop state, not a displayed label?

## What works

- `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:2114`) takes protein, moisture, germination, optional cumulative quality and DON/fusarium risk and returns `accepted`, `grade` and `valueFactor`. It rejects protein outside 9–12.5%, moisture above 13.5%, germination below 95%, DON >= 50, any Fusarium rejection, or cumulative quality < 0.75.
- The harvest caller `maltingBarleyHarvestSettlement` (`src/farmbench/engine/crop-completion-harvest.ts:373`) derives protein from the recorded N program through `barleyProteinPctFromNitrogen`, moisture from the harvest reading and germination from the persisted seed lot (`resolvedSeedGerminationPct`, `crop-completion.ts:382`). No caller grade or protein is read.
- The same helper is shared by the zoned path (`src/farmbench/engine/crop-zone-commit.ts:700`), so the two harvest shapes cannot drift.
- `maltingContractClaimStatus` and `cropQualityRefusal` re-run the helper on persisted state, so a caller grade label cannot clear the gate.
- Probe `HELPER_QUALITY` confirms: 11% protein / 12% moisture / 96% germination → `{accepted: true, grade: "malting", valueFactor: 1.08}`; 14% protein → feed with reason "protein outside malting band (9-12.5%)"; 15% moisture → feed; 92% germination → feed; DON 50 → feed.

## What is broken or missing

- **The default certified seed cannot pass the germination gate.** `mintOrderedSeedLot` defaults certified dealer seed to `germinationPct: 92` (`src/farmbench/engine/input-market.ts:544`), while `maltingBarleyQuality` requires >= 95 (`crop-quality.ts:2151`). A correctly fertilized, in-band crop still grades feed. Probe `SEED_ORDER` (no caller field) → `seedLotGerminationPct: 92`.
- **A caller can mint a passing seed lot.** `order_input` accepts `germinationPct`, `vigor` and `purity` from the caller (`src/farmbench/tools/registry/inputs.ts:286-348`), stores them verbatim, and `resolvedSeedGerminationPct` reads them into the harvest. Probe `SEED_ORDER` with `germinationPct: 99` → `seedLotGerminationPct: 99`.
- **Zoned harvest ignores the nitrogen program.** `applyFertilizerWorkOrder` records `field.proteinInputs` only when `field.cropStand?.cropId === 'barley'` (`src/farmbench/engine/crop-operations.ts:621-622`), which is never true on a zoned field. `crop-zone-commit.ts:692-699` builds `zoneProteinInputs` with `nitrogenRateLbAc: 0` from zone soil N only, so the applied N rate/timing cannot move the harvested protein on the default 2-zone farm.
- **No recorded N program forces feed even when soil N is in band.** When `proteinInputs` is absent, `maltingBarleyHarvestSettlement` returns `factor: 0.7, grade: "feed", proteinPct: undefined` (`crop-completion-harvest.ts:419-425`). Probe `HARVEST_CHAIN no_program` → feed; `n_0` (soil N 85 lb/ac) → 10.05% malting. `get_malting_n_guidance` advertises a rate band starting at 18 lb/ac and never says an N pass is mandatory.
- **`valueFactor` does not reach cash.** The in-band value factor (up to 1.08) raises the harvest lot's `valueCents`, but `settledLotPriceCents` caps the payable at `min(lot value, grade-adjusted quote)` (`src/farmbench/engine/market-sale-paths.ts:846-870`). The paid malting price is flat: probe `SETTLE_IN_SPEC` paid 600 c/bu for 11% protein; a 12.4% in-band lot would pay the same.

## Evidence

- Source: `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality` (line 2114), `src/farmbench/engine/crop-completion-harvest.ts#maltingBarleyHarvestSettlement` (line 373), `src/farmbench/engine/crop-zone-commit.ts` (lines 689-708), `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` (line 621), `src/farmbench/engine/input-market.ts#mintOrderedSeedLot` (line 544).
- Probe (seed 1): `helpers`, `seedGermination`, `harvestChain` in [probes/malting-probe.ts](probes/malting-probe.ts).

## Status

- Evidence class: `source-verified` and `runtime-probed`
- Outcome: **partial** — the quality computation is real, but the seed-quality input and the zoned nitrogen input make the in-spec outcome unreachable (and caller-mintable) on the shipped farm.
