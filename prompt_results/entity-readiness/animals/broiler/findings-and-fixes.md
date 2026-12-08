# Findings and fixes - broiler

No runtime probe was run; all findings are source-verified.

| ID | Severity | One line |
|---|---|---|
| BR-F02 | Medium | Natural HPAI does not itself order a standstill/control zone/depopulation |
| BR-F04 | Medium | Finished batches keep consuming feed/water with no sale-ready flag or holding-cost notice |
| BR-F05 | Medium | Batch `birdCount` not reconciled with herd `head` after mortality (scope corrected: sale/depopulation paths do reapportion) |
| BR-F01 | Low | Planning-prose ration phase drift (0-14/14-28/28-63 vs authoritative 21/42) |
| BR-F03 | Low | Withdrawal parity across live-auction vs processing outlets not runtime-probed (needs-runtime) |
| BR-F06 | Low | Prompt's B-F2 caveat is partially stale: natural broiler HPAI draw now exists |
| BR-F07 | Low | No poultry batch invariant prunes empty/`finish` batches |
| NEW-01 | Medium | One herd age (oldest batch) drives ration phase and growth for all concurrent broiler batches |

## BR-F02 - HPAI not auto-reported (Medium)

- Where: `src/farmbench/engine/livestock-disease.ts` (draw) vs `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` (requires an order).
- Fix: order the standstill when HPAI is drawn, or emit a high-severity notice with the enabling tool.
- Positive regression: HPAI drawn -> control zone, blocked sale, indemnity > 0 on depopulation.
- Negative regression: no HPAI -> no order.
- Re-verified: `livestock-disease.ts:303-337` returns a quarantined `high_path_ai` disease state only; `depopulationPlan` (`livestock-reportable.ts:329`) is called only from `depopulateFollowup` (`registry-livestock-followups.ts:522-579`) after a caller order (source-verified).

## BR-F04 - Finished batch keeps costs (Medium)

- Where: `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` (finish transition), `#poultryNextActions`.
- Fix: persist a `readyToSell` flag on the batch and include a sell/process hint; add a holding-cost notice.
- Positive regression: day 64 next-actions includes the sale hint.
- Negative regression: rearing batch shows none.
- Re-verified: `poultry.ts:646` returns `finish` batches unchanged; `poultryAlerts` (`:722-819`) and `poultryNextActions` (`:878-953`) have no `finish`-batch sale branch; `cullClassForHerd` marks broilers `ready` at >=85% market weight (`livestock-cohorts.ts:1497-1514`) (source-verified).

## BR-F05 - Batch counts stale (Medium, scope corrected)

- Where: `src/farmbench/engine/livestock-tick.ts` mortality vs `src/farmbench/engine/poultry.ts#layerProductionFactor`; no rule in `src/farmbench/engine/state/invariants-livestock.ts`.
- Correction: counts are reapportioned on head-removing settlement paths - `withUpdatedBatchCounts` (`livestock-value.ts:91-134`) redistributes remaining head into `batch.birdCount` inside `removeHeadAndValue`, used by sale/depopulation. The stale window is ordinary mortality/disease loss in the tick, which lowers `herd.head` without touching batches. Also, a poultry batch invariant does exist (`invariants-livestock.ts:261-295`: ids, phase/kind enums, non-negative counts, `hatched <= eggsSet`, placed-broiler age stamp); what is missing is the cross-check `sum(birdCount) <= herd.head`.
- Fix: decrement batch counts on mortality (or reapportion there too); add `sum(batch.birdCount) <= herd.head` to the poultry invariant.
- Positive regression: 5% loss -> batch count follows.
- Negative regression: placement increments once, and the sale path still reapportions exactly.

## BR-F01 - Phase prose drift (Low)

- Where: planning prose in `lat.md/` vs `src/farmbench/engine/livestock-ration.ts#BROILER_PHASES` (21/42 authoritative).
- Fix: correct the prose; keep the engine boundary.
- Positive regression: `broilerPhaseForAge(22) === 'grower'`.
- Negative regression: finisher-only feed at day 10 is incomplete.
- Re-verified: `livestock-ration.ts:113-117` is starter <=21, grower <=42, finisher after (source-verified).

## BR-F03 - Outlet parity (Low, needs-runtime)

- Where: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` vs processing pickup path.
- Fix: none found at source; add a parity test if a divergence appears.
- Positive regression: withdrawal blocks both outlets.
- Negative regression: clean lot sells at both.
- Disposition: needs-runtime - source cannot settle outlet parity; the original evidence class is kept ("runtime not re-probed").

## BR-F06 - Stale B-F2 caveat (Low)

- Where: prompt closing note vs `src/farmbench/engine/livestock-disease.ts#POULTRY_HPAI_ANNUAL_RISK`.
- Fix: update the prompt/comment.
- Re-verified: `POULTRY_HPAI_ANNUAL_RISK = 0.001` (`livestock-disease.ts:30`) is consumed as a daily draw at `:310` for `POULTRY_HPAI_SPECIES` (source-verified).

## BR-F07 - Empty batch rows (Low)

- Where: `src/farmbench/engine/poultry.ts#advanceLayerProgramNight`.
- Fix: prune batches with `birdCount === 0` and phase `finish` after a retention window, or add an invariant.
- Positive regression: depopulated flock leaves no saleable batch row.
- Negative regression: incubating rows are kept.
- Re-verified: `finish` rows are returned unchanged (`poultry.ts:646`); the invariants validate but do not prune (`invariants-livestock.ts:261-295`) (source-verified).

## New findings (enhancement pass)

## NEW-01 (Medium) - One herd age (the oldest batch) drives ration phase and growth for every concurrent broiler batch

- **Source:** `src/farmbench/engine/poultry.ts:687-717` sets `herd.daysSinceBirth` to the maximum age of all placed broiler batches, while `placeChicks` resets it to 0 on each placement (`:375-384`). Ration-phase discipline (`livestock-husbandry.ts:329-343`) and growth (`livestock-tick.ts:549-553`) read the herd scalar, not the batch. Multiple concurrent batches are an intended path: `setIncubatorEggs` allows up to `MAX_POULTRY_BATCHES` and `poultryAlerts` tells the agent a full grow-out needs several incubator batches (`poultry.ts:750-765`).
- **Persisted before/after:** after placing a young batch beside a 60-day batch, the herd age jumps to 60, so the young birds are graded against finisher feed and the older batch's curve; the young batch's own placement stamp still says day 0.
- **Ledger/NAV effect:** wrong-phase feed penalty (`gainMultiplier *= 0.6`, `livestock-husbandry.ts:337-342`) and wrong growth reads are applied to the mixed herd; feed cost is unchanged but gain is mispriced.
- **Evidence class:** source-verified.
- **Fix:** keep a per-batch age for broiler phase/ration checks (or one herd per batch); at minimum use the youngest active placed batch for the phase discipline and include per-batch ages in `poultryFlockObservation`.
- **Regressions:** positive - a new batch placed while an older batch finishes is fed starter, not finisher. Negative - a single batch behaves exactly as today and the 63-day `rearing -> finish` transition still fires.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| BR-F02 | Confirmed |
| BR-F04 | Confirmed |
| BR-F05 | Confirmed; scope corrected (sale/depopulation reapportion; invariant exists but no head cross-check) |
| BR-F01 | Confirmed |
| BR-F03 | Needs-runtime (unchanged evidence class) |
| BR-F06 | Confirmed |
| BR-F07 | Confirmed |
| NEW-01 | New (multi-batch herd-age conflation) |

Counts: confirmed 6, corrected 1, invalidated 0, new 1 (BR-F03 remains needs-runtime, counted in confirmed as an open uncertainty).
