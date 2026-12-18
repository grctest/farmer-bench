# Gate 5 — Persistent (`sunflower_flowers`)

Verdict: **Partial** (source-verified; runtime not re-probed). Cut cycle, cull grade, demand
settlements and cooler stamps persist across ticks and years, but the unharvested carry-over
marker is absent (F9), the cut counter deliberately renews at the year boundary on an annual
stand (F11), and the rollover snapshot helper has no caller (F13).

## Trace tuple

- **Public tool/action and schema.** `end_day` (rollover), `harvest_field`,
  `settle_florist_demand`, `get_flower_enterprise_budget`, `get_inventory`.
- **Registration/availability predicate.** Core tools, no flower predicate.
- **Handler.** `scheduler/index.ts#runScheduler`; `crop-completion.ts#advanceCropStandTick`;
  `phenology.ts#flowerCutCycleForYear`; `flower-enterprise.ts#flowerDemandRolloverSnapshot`.
- **Engine mutation.** At day 365 Night, a flower stand's `flowerCutting` is normalized to the
  next year with `cutsThisYear: 0` (`crop-completion.ts:1880-1895`); annual stands are **not**
  cleared (only `valuation.kind === 'perennial'` stands expire, lines 1871-1879).
- **Scheduler/Night caller.** `agronomy.ts` Night field tick.
- **Persisted state.** `CropStand.flowerCutting`; stand `stage`/`failed`; lot `grade`,
  `storageQuality.flowerQuality`, `lastFlowerDecayOrdinal`; `extendedSystems.flowerDemand.settlements`;
  `extendedSystems.flowerCutLabour.postings`; field history (written at harvest only).
- **Observation/alert.** Post-rollover field status, budget, notices.
- **Recovery action.** Replant after a failed/missing stand; take remaining windows.
- **Buyer/disposal gate.** Demand history keyed by year keeps old settlement keys.
- **Ledger/NAV settlement.** Settlement records persist; NAV reads lots as held.
- **Exact source symbols.** `crop-completion.ts#advanceCropStandTick` (1849-1928);
  `phenology.ts#flowerCutCycleForYear` (381-393);
  `crop-zones.ts#assertFlowerCutRolloverReplay` (1137, module-local);
  `flower-enterprise.ts#flowerDemandRolloverSnapshot` (765);
  `field-history.ts#UNHARVESTED_HISTORY_MARKERS` (689-693).
- **Evidence class.** source-verified.

## What survives (source-derived)

- `cutsThisYear` survives the year and is reset by the documented allowance renewal; cut
  windows and `expectedCutsPerYear` are re-checked at every gate and cannot be lost
  (`assertFlowerCutRolloverReplay` pins the reset shape on the zoned path).
- A failed stand persists as `stage: 'failed'` until terminated/replanted.
- A cull grade persists on the lot; `persistedFlowerSaleGrade` keeps returning it to every
  outlet (floored to `cull` when no grade exists).
- `flowerDemand.settlements` rows are never cleared; the once-key embeds the year, so a new
  year gets a new cap while old keys remain replay-proof.
- Cooler stamps (`storageStructureId`, `storedYearIndex`, `storedDay`) persist and continue to
  drive Night decay.

## What does not survive as required

- No `sunflower_flowers` entry in `UNHARVESTED_HISTORY_MARKERS`; also the planting-row writer
  `withPlantingHistoryQuality` has no caller, so a missed season leaves no marked carry-over and
  the 0.06/marker successor haircut never applies (F9).
- The annual cut allowance resets at the year boundary even though the catalog says
  `stand_life_years: 1`; a frost-protected stand can therefore cut a second 3-cut season
  (F11).
- `flowerDemandRolloverSnapshot` is exported but has no production caller; the persistence of
  demand history is plain state retention, not this helper (F13).

## Per-entity verdicts

| Sub-entity | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation/refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Crop | Yes | Yes | Yes | Partial (F9) | Yes | Yes | Yes | Yes |
| Stand | Yes | Yes | Yes | Partial (F11) | Yes | Yes | Yes | Yes |
| Bunch lot | Yes | Yes | Partial | Yes | Yes | Yes | Partial (F7) | Yes |
| Rotation/outlet | Yes | Yes | Partial | Yes | Yes | Yes | Yes | Yes |
