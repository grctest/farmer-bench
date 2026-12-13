# Stage 2 - Exposure

Does `openAirExposureLossBu` apply the uncovered and vermin multipliers from persisted
stage state?

**Verdict: PARTIAL.** The multipliers are applied, but they are hard-wired constants, not
persisted stage state, and nothing can change them.

## Source path

`src/farmbench/engine/market-system.ts`, Night pass, lines 610-682:
`stagedOutdoor` is true when the lot is unstored, or its structure is missing, or the
structure's capacity unit does not match the lot unit. `grainNightShrinkLoss` then takes
the staged branch.

`src/farmbench/engine/drying.ts#grainNightShrinkLossBase` (lines 666-677):

```
if (input.stagedOutdoor) {
  loss: openAirExposureLossBu(
    input.lot.quantity, 1, 0.001, input.prepMultiplier,
    OPEN_AIR_UNCOVERED_MULTIPLIER, OPEN_AIR_VERMIN_MULTIPLIER)
}
```

with `OPEN_AIR_UNCOVERED_MULTIPLIER = 1.5` and `OPEN_AIR_VERMIN_MULTIPLIER = 1.4`
(lines 513-515). `openAirExposureLossBu` (lines 555-590) validates all multipliers and
returns `round(quantity * (1 - (1 - rate)^days) * prep * cover * vermin)`.

## What works

- The multipliers really reach the loss calculation for every unstored grain/oilseed lot
  with a recorded moisture. A covered-vs-uncovered difference of 1.5x is therefore not
  inert arithmetic.
- The doc comment above the constants states the design ("covered ground piles track the
  old baseline; uncovered piles and vermin-cut piles rot faster",
  `src/farmbench/engine/drying.ts`, lines 506-511).

## What is broken

- There is no cover state to read. `coverMultiplier` is always the uncovered 1.5 and
  `verminMultiplier` is always 1.4; the covered baseline (1.0) and any baiting reduction
  are unreachable. `manage_storage` has `bait` and `prep_bin` actions, but they act on a
  `StructureState`, not on a staged lot (`src/farmbench/tools/registry/storage.ts`,
  storageToolEntries, order 25). This is OAS-01.
- `stagedOutdoor` is a storage-assignment heuristic, not a persisted staging record, so
  the exposure branch can fire for grain inside a structure of a different capacity unit
  (line 660-661) and cannot represent a deliberately covered pile.
- Baiting a bin lowers `prepMultiplier` (via `binPrepSpoilageMultiplier`,
  `src/farmbench/engine/storage-logistics.ts`, lines 687-717) but never the vermin
  multiplier, so the two vermin controls are disconnected.

## References

- Design intent: `lat.md/machinery-labor.md#Machinery, labor, and stores`.
- Source: `src/farmbench/engine/drying.ts#openAirExposureLossBu`,
  `src/farmbench/engine/drying.ts#grainNightShrinkLoss`,
  `src/farmbench/engine/market-system.ts` (Night shrink pass).
