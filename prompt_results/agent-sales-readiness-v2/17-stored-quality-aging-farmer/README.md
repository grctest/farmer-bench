# Prompt: The stored-quality-aging farmer

Runtime + source audit for `prompts/sales-prompts/17-stored-quality-aging-farmer.md`, executed on 2026-12-29 against the current tree with fixed seed `--seed 1`.

## Post-implementation verdict (2026-12-30)

**All audited findings are now enforced end-to-end through the public tool
surface.** The natural bin-entry path starts the storage-quality clock
(`unload_grain` and `enter_bin` stamp `storageQuality`, and `unload_grain` is
now callable through the dispatcher), the sales and storage readouts publish
the grain `storageLossPct`, elapsed stored days, storage-sensitivity and the
30-day grade projection, `get_quality_schedule` publishes the storage-days
ladder, drying recovers one bounded age-lost ladder step (plus the moisture
grade and storage-loss dock), multiple grain bins can be built at caller-chosen
capacity, and the `lat.md` docs name both nightly grain-aging writers.

- **Verified:** `tests/unit/engine/stored-quality-aging-readiness.test.ts`
  (10 pass) and `probes/probe-unload-clock-fixed.ts` (seed 1, 42 real Night
  ticks: unload → US No. 1 → US No. 2 → drop → dry → US No. 1).
- **Implementation detail:** [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30)
  has per-finding status, files, tests and discovered seam F8
  (`unload_grain` had no input schema and the dispatcher rejected every call).

## Original audit verdict (2026-12-29)

**Partially working — nightly storage aging and settlement coupling are live and cash-real, but the natural bin-entry path never starts the aging clock, the sales observation drops the harvested lot and hides the grain `storageLossPct`, and drying cannot restore a grade lost to stored days.**

- **Works:** `advanceStoredCropQuality` runs nightly through `agronomy.ts` (storability lots) and `ageStoredGrainGradesNight` runs nightly through `market-system.ts` (ordinary grain); both call `grainGradeAfterStorageDays`; the regraded `lot.grade` and the hidden `storageLossPct` dock both reach `sell_spot` / `settle_elevator` cash; `manage_storage action=dry` and `get_spot_quote` are reachable on the dispatcher; caller prices are rejected/ignored.
- **Broken / missing:** `unload_grain` (and `manage_storage enter_bin`) bin grain without stamping `storageQuality`, so a combine-tank-unloaded lot never ages until a second `store_grain` call; the saleable-lot observation slice (4 slots sorted by id) is filled by opening diesel/feed/straw/spares and drops the harvested grain lot; grain `storageLossPct` and the storage-days ladder are not published anywhere, even though settlement uses both; `grainGradeAfterDrying` only repairs `high moisture`, so a stored-aged `US No. 3`/`sample` lot stays downgraded while its aging clock is reset; storage capacity is fixed at one 1,000-bu bin (`build_structure` refuses a duplicate id).
- **Full-year evidence (seed 1, 364 real Night ticks):** EARLY day 1 = 460,000c (US No. 1, 1000 bu, 460 c/bu); LATE day 365 = 134,196c (sample, 636 bu, 211 c/bu, NAV 11,503,224); DRIED at day 84 → sold day 365 = 143,990c (sample, 605 bu, 238 c/bu, NAV 11,479,436). Details in [07-timing-payoff.md](07-timing-payoff.md) and [08-settlement-and-evidence.md](08-settlement-and-evidence.md).

## Report contents

- [01-orientation.md](01-orientation.md) — stored days, grade and expected degradation before the decision
- [02-nightly-aging.md](02-nightly-aging.md) — `advanceStoredCropQuality`, the agronomy night call and the `unload_grain` clock gap
- [03-grade-after-days.md](03-grade-after-days.md) — `grainGradeAfterStorageDays` callers and the regraded lot
- [04-drying-recovery.md](04-drying-recovery.md) — `grainGradeAfterDrying`: what drying does and does not restore
- [05-tool-exposure.md](05-tool-exposure.md) — `manage_storage`, `store_grain`, `unload_grain`, `sell_spot`, `settle_elevator`
- [06-settlement-coupling.md](06-settlement-coupling.md) — grade + storage-loss dock to cash; caller-price rejection
- [07-timing-payoff.md](07-timing-payoff.md) — early vs late-aged vs dried-late under `--seed 1`
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — fixed-seed full-year cash/NAV and the cosmetic test
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchors, doc references and probe transcripts
- [probes/](probes/) — the fixed-seed probe scripts

## Evidence summary

| Check | Evidence class | Result |
|---|---|---|
| Grade ladder after stored days | `runtime-probed` | corn_early: US No. 1 → 2 at 40d → 3 at 80d → sample at 160d |
| Nightly aging writer live | `runtime-probed` + `source-verified` | grade changed in the 82-night seed-1 probe |
| Regrade written onto sellable lot | `runtime-probed` | `lot.grade` updated; quote/settlement read it |
| Drying after aging | `runtime-probed` | grade unchanged (US No. 3/sample); `storageLossPct` reset; quote 400→437 |
| Tool exposure | `runtime-probed` | `manage_storage dry` + `settle_elevator` returned OK |
| Settlement coupling | `runtime-probed` | settlement paid 437 for US No. 3, 211 for day-365 sample |
| Timing payoff (seed 1) | `runtime-probed` | 460,000 vs 134,196 vs 143,990 cents |
| Full 365-day season | `runtime-probed` (night ticks) | 364 nights + settlement; day-phase 1,460-tick run did not finish under host load |

## Method

- Evidence classes: `runtime-probed` for the seed-1 probes above and `source-verified` for the caller chains; see [verification.md](verification.md).
- Every cited `src/...ts#symbol` was checked for file presence, export status, identifier occurrences and live callers.
- No live model provider was called; no source, catalog, config or `lat.md/` file was modified.

