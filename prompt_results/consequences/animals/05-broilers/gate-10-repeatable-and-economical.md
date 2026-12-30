# Gate 10 — Repeatable and economical

**Verdict: PASS (with F-04).** A second broiler batch can be bought/hatched, grown,
graded and delivered to a terminal state without a harness fault; guard paths fail
safely by returning a code instead of throwing. Support cost (chores, feed, utilities,
cleanup) is booked as real expense separate from the batch's settlement.

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action + schema | Repeat the Gate 1 set: `buy_livestock` → `manage_livestock action=feed/water` → `perform_species_chore` → `send_to_processing` → `sell_product`; or the hatchery loop `manage_poultry register` → `action=set_eggs` → `action=place` → `send_to_processing` |
| Registration / availability predicate | `setIncubatorEggs` compacts terminal batches (`compactPoultryBatches`) first so lifetime batches cannot lock the 12-batch cap; `placeChicks` refuses at `HOUSING_FULL`; `send_to_processing` requires mature weight |
| Handler | `buyLivestock`, `setIncubatorEggs`, `advanceHatcheryNight`, `placeChicks`, `advanceLayerProgramNight`, `send_to_processing`, `sellLivestockProduct` |
| Engine mutation | new `herdId` from `allocateHerdId` (high-water mark), `BATCH-<herdId>-<year>-<day>-<n>` ids, batch phases, head, value, lots |
| Scheduler / Night caller | `runNightDomainPasses` (hatchery, layer program, species chores, incidents); `advanceHerdForTick` |
| Persisted state | batch phase `incubating → rearing → finish`; batch bird counts apportioned on removal; herd age re-derived from placement each Night |
| Observation / alert | `HATCH_COMPLETE`, `poultry:place:<batchId>`, `poultry:next:place`, `poultry:next:register`, `poultry:next:process` |
| Recovery action | the same paid levers as Gate 7 |
| Buyer / disposal gate | the same Gate 8 gates; a second batch sees the same `BROILER_MIN_MARKET_DAYS` / `BROILER_LATE_SALE_AFTER_DAYS` |
| Ledger / NAV settlement | Each batch's cost and revenue post to the same ledger; `computeNav` sums remaining head value + lots + cash; no per-batch leak |
| Exact source symbol | `compactPoultryBatches`, `setIncubatorEggs`, `advanceHatcheryNight`, `placeChicks`, `advanceLayerProgramNight` (`poultry.ts`); `allocateHerdId` + high-water in `buyLivestock` (`registry-livestock-sales.ts`); `MANURE_HANDLING_CENTS_PER_HEAD_DAY` (`livestock-constants.ts`); `computeNav`/`scoreFarmRun` (`scoring.ts`) |
| Evidence class | source-verified |

## Repeatability checks

- **Batch ids**: `BATCH-<herdId>-<year>-<day>-<existing.length + index>` on
  `setIncubatorEggs`; `PROC-<herdId>-<year>-<day>-<ledger.postings.length+1>` for lots.
  No id is reused from a retired batch because the retired batch turns to `finish`.
- **Terminal state**: a broiler batch transitions `rearing → finish` at `age >=
  BROILER_GROWOUT_DAYS` (63) in `advanceLayerProgramNight`. A processed flock keeps
  its zero-head herd row only when `poultryCycle` is set; batches stay for audit with
  `birdCount 0`.
- **Guard paths**: refusals return codes (`HOUSING_FULL`, `IMMATURE_BATCH`,
  `NO_DELIVERY_SLOT`, `DELIVERY_REJECTED`, `INSUFFICIENT_FUNDS`,
  `VALIDATION_ERROR`), never throw; the only `RangeError`s are domain guard throws on
  invalid head that dispatch classifies as `VALIDATION_ERROR`.
- **F-04**: `placeChicks` on an emptied herd keeps the previous `daysSinceBirth` until
  the next Night re-derives it; no code-path risk, but the one-phase age read is
  stale.
- **Second batch while a first is still live**: `advanceLayerProgramNight` uses the
  **maximum** placement age across `birdCount > 0` batches for `daysSinceBirth`, and
  `withUpdatedBatchCounts` apportions on removal, so mixed-age batches share a herd
  age. This is a known breadth limit rather than a fault; per-cohort resolution needs
  `cohort`/`individual` detail.

## Economics (source-derived, not re-probed)

- Catalog: broiler purchase 400 c/head; `meat-chicken` 130 c/lb; dressing share 0.72;
  market weight 3.5 kg ⇒ ≈ 5.56 lb carcass ⇒ ≈ 723 c/head gross at grade A; FCR curve
  1.8 kg/kg; feed 0.11 kg/head/day × 63 d ≈ 6.9 kg/head.
- Support costs are explicit and booked: 3-day starter feed at purchase, nightly
  `MANURE-HANDLING` at 1 c/head/day, chores 900–1400 c, microclimate 3000–5000 c,
  incidents 450 c/point, disposal 400–1800 c.
- Some support actions are too cheap to be relevant to economic viability, but their
  cost is never folded into the batch's settlement price.
