# Stage 3 — Weight-class advice

> Does `weightClassAdvice` return a genuine sell/wait signal per weight class
> rather than a constant?

**Answer: yes, it is a genuine threshold function — but it is advisory-only,
calibrated below the engine's own market weights, and available for only two
species families.**

## What the design docs claim

- `lat.md/events-markets.md#Market report rhythm`: "`WEIGHT_CLASSES` sets cattle
  450/620/800 kg and hog 90/120/145 kg light/target/heavy thresholds.
  `weightClassAdvice` recommends `wait` below light weight, `finish` below
  target, and `sell` at or above target."
- Same doc: `action: 'weight'` with `herdId` "uses persisted average live weight
  and species rather than caller weight, and points sell advice to
  `send_to_processing`."

## What the code actually does

`src/farmbench/engine/market-rhythm.ts#weightClassAdvice` (lines 294–309) reads
`WEIGHT_CLASSES` (lines 39–42: cattle light 450 / target 620 / heavy 800, hog 90 /
120 / 145) and returns:

- `weight < lightKg` → `{ cls: 'light', advice: 'wait' }`
- `lightKg ≤ weight < targetKg` → `{ cls: 'target', advice: 'finish' }`
- `targetKg ≤ weight ≤ heavyKg` → `{ cls: 'target', advice: 'sell' }`
- `weight > heavyKg` → `{ cls: 'heavy', advice: 'sell' }`

`src/farmbench/tools/registry/market-rhythm.ts#marketRhythmSpecies` (lines 28–41)
maps `cattle|feedlot|beef_cow_calf|dairy_cow → 'cattle'` and
`hog|swine|pig → 'hog'`, and the `weight` branch (lines 173–267) uses
`herd.avgWeightKg` when a herd is named (caller `weightKg` is ignored), rejecting
a missing/non-positive persisted weight. `enablingTool: 'send_to_processing'` is
added only when the advice is `sell` (lines 263–265).

No other module imports `weightClassAdvice` (`grep` over `src/farmbench`), and
`send_to_processing` does not read the advice.

## Live-caller chain

```
manage_markets action=weight (tools/registry/market-rhythm.ts:173-267)
  -> marketRhythmSpecies (same file:28)
  -> herd.avgWeightKg (engine/livestock-cohorts.ts#cohortMeanWeightKg writes it)
  -> weightClassAdvice (engine/market-rhythm.ts:294)
  -> returns { species, weightKg, cls, advice, enablingTool? }
send_to_processing (tools/registry/markets.ts:1418)
  -> species matching at 1441-1517; payout at 1686-1724
  -> does NOT read advice or WEIGHT_CLASSES
```

## Fixed-seed probes (`--seed 1`)

Pure helper:

```
cattle  400 {"cls":"light","advice":"wait","targetKg":620}
cattle  450 {"cls":"target","advice":"finish","targetKg":620}
cattle  619 {"cls":"target","advice":"finish","targetKg":620}
cattle  620 {"cls":"target","advice":"sell","targetKg":620}
cattle  800 {"cls":"target","advice":"sell","targetKg":620}
cattle  801 {"cls":"heavy","advice":"sell","targetKg":620}
hog      80 {"cls":"light","advice":"wait","targetKg":120}
hog      90 {"cls":"target","advice":"finish","targetKg":120}
hog     120 {"cls":"target","advice":"sell","targetKg":120}
hog     145 {"cls":"target","advice":"sell","targetKg":120}
hog     146 {"cls":"heavy","advice":"sell","targetKg":120}
```

Herd-bound dispatcher probe (beef cow-calf herd, 650 kg, seed 1):

```
advice OK {"species":"cattle","weightKg":650,"advice":"sell","enablingTool":"send_to_processing"}
send_to_processing {"herdId":"H-PROBE-CATTLE","species":"cattle","headCount":1}
  -> VALIDATION_ERROR {"species":"cattle","actualSpecies":"beef_cow_calf"}
send_to_processing {"species":"cattle","headCount":1}
  -> INSUFFICIENT_INVENTORY
send_to_processing {"herdId":"H-PROBE-CATTLE","headCount":1}
  -> OK {"scheduledId":"PROC-0-1-1","pickupDay":15,"dueDay":15,...}
```

## What works

- Not a constant: the ladder discriminates at the published thresholds.
- Herd-bound path is state-authoritative: caller `weightKg: 300` is ignored in
  favour of the persisted 650 kg (the unit test at
  `tests/unit/engine/market-rhythm.test.ts:198-231` asserts the same).
- Missing persisted weight fails closed with a `VALIDATION_ERROR`.
- Species mismatch between `herdId` and `species` is rejected.

## What is broken or missing for an AI agent

1. **The advice's `species` value cannot be forwarded to its own enabling tool**
   (`F-WEIGHT-1`, medium). `marketRhythmSpecies` normalizes `beef_cow_calf` to
   `cattle`, but `send_to_processing` matches `herd.speciesId` literally. Passing
   the returned `species` with the returned `herdId` is rejected; passing it
   alone finds nothing. Only the bare `herdId` works, and the advice never says
   so.
2. **Thresholds disagree with the engine's own market weights**
   (`F-WEIGHT-2`, medium). `WEIGHT_CLASSES` target 620 kg cattle / 120 kg hog
   versus `COHORT_MARKET_WEIGHT_KG` (`engine/livestock-health.ts:287-292`)
   feedlot 650 / swine 140. Processing payout is linear in weight
   (`tools/registry/markets.ts:1688-1700`), so following `sell` at target leaves
   roughly 5% (cattle) to 14% (hog) on the table; the outlet's own band is
   `processorWeightBounds` (`engine/livestock-processing.ts:249-277`).
3. **Only cattle and hog are covered** (`F-WEIGHT-3`, low). `send_to_processing`
   also handles sheep, broiler and layer; those herds get
   `VALIDATION_ERROR: weight advice supports cattle and hog herds only`.
4. **No price, no payout, no alternative outlet** (`F-WEIGHT-4`, medium). The
   advice says `sell` but not what selling pays, and it names only
   `send_to_processing` even though `manage_livestock action:sell` and
   `cull_livestock` are live cull outlets priced by
   `tools/livestock/registry-livestock.ts#cullQuoteForHerd`.
5. **Species-only call with no weight silently assesses 0 kg as `wait`**
   (`F-WEIGHT-5`, low). `numberArg(input, 'weightKg', 0)` feeds
   `weightClassAdvice(0, species)` instead of a validation error; the herd path
   validates `> 0` while the species path does not.

## Fix

- Return the raw sale vocabulary (`saleSpeciesId: herd.speciesId`) beside the
  marketing class, and publish the exact enabling arguments:
  `{ tool: 'send_to_processing', args: { herdId, headCount } }`.
- Derive `targetKg` from `COHORT_MARKET_WEIGHT_KG`/`processorWeightBounds` (or
  document why the marketing class differs), and include the state-derived
  expected payout from `cullQuoteForHerd`/processor pricing.
- Add sheep/poultry classes or say explicitly that advice is unavailable for
  them while processing is not.
- Require a positive `weightKg` on the species-only path.
- If the advice should drive `sell_spot`'s bounded advice multiplier, persist it
  as a real advice signal (topic `price`/`weight`) rather than a transient tool
  field.

## Evidence

| Claim | Evidence | Kind |
|---|---|---|
| Threshold ladder | `engine/market-rhythm.ts` 39–42, 294–309 | source-verified |
| Species normalization | `tools/registry/market-rhythm.ts` 28–41, 206 | source-verified |
| Processing matches literal species | `tools/registry/markets.ts` 1441–1517 | source-verified |
| Market weights disagree | `engine/livestock-health.ts` 287–292 vs `market-rhythm.ts` 39–42 | source-verified |
| Weight drives payout | `tools/registry/markets.ts` 1686–1724 | source-verified |
| One live caller | `grep weightClassAdvice` over `src/farmbench` | source-verified |
| Probe outputs | seed 1 helper and dispatcher calls above | runtime-probed |
