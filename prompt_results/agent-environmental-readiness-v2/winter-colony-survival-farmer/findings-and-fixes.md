# Findings and fixes - winter colony survival

Ranked by severity. Counts: **Critical 0, High 0, Medium 3, Low 3.**

---

## F37-1 - Winter-killed colonies are removed with no ledger write-off

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/bees.ts:1480` (`createApiarySystem` winter-loss block)
- **Why:** On day-365 night the block filters lost colonies out of `apiary`, drops their seams and
  emits an `APIARY_WINTER_LOSS` notice, but posts no ledger entry. Establishment debits `apiary`
  and dispose/sell credit it (`src/farmbench/engine/bees.ts:1897`, `:1952`), so the `apiary` asset
  account keeps book value for colonies that no longer exist. Ledger-derived NAV then disagrees
  with `state.apiary`, and `syrupReserveValueCents` is silently dropped too.
- **Exact fix:** Before returning, for each removed colony post one balanced entry
  `losses` debit / `apiary` credit for
  `round(entry.valueCents) + (entry.syrupReserveValueCents ?? 0)` (guarded to
  `Number.MAX_SAFE_INTEGER`), keyed once per colony-year via the existing
  `winterLossAppliedYearIndex` stamp or a `postOnceKeyedLedgerEntry` once-key. Reuse the
  dispose/sell pattern at `src/farmbench/engine/bees.ts:1909`.
- **Positive regression:** a run with a colony of known `valueCents` that dies in the winter draw
  shows the `apiary` account reduced by exactly that value and the `losses` account increased by it.
- **Negative regression:** a colony that survives posts nothing; running the settlement twice for
  the same colony-year posts at most one write-off (idempotent).

---

## F37-2 - The calibrated survivor projection is advisory, not authoritative

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/calibrated-livestock.ts:405` (`apiaryWinterSurvivors`),
  `src/farmbench/engine/bees.ts:1490`
- **Why:** `apiaryWinterSurvivors` only words the notice; removals are independent per-colony
  Bernoulli draws from `winterLossFraction`. With a handful of hives the realised survivor count
  can swing far from the calibrated band, so "calibrated expectation" text can mislead an agent
  reading it as a guarantee.
- **Exact fix:** Keep the stochastic draw but either (a) label the notice explicitly
  "advisory expectation, realised from independent rolls" (already partly worded), or (b) for a
  single apiary use a stratified draw (`floor(hives * loss)` guaranteed losses plus one fractional
  draw) so the realised count stays within one hive of the expectation. Add a test asserting the
  stratified mean equals `hives * loss`.
- **Positive regression:** 10 hives at 30% loss remove 3 hives plus one 0..1 draw, never 0 or 10.
- **Negative regression:** the per-colony once-only stamp still prevents double removal; a
  full-ration, low-mite, queenright apiary trends toward the band floor.

---

## F37-3 - Stale prompt caveat: the "day-1 queen checkpoint" no longer exists

- **Severity:** Low
- **Evidence class:** source-verified (stale reference)
- **File / symbol:** `src/farmbench/engine/bees.ts:1073` (`queenCheckpointDays`)
- **Why:** The implementation notes say a day-1 queen checkpoint preempts orientation. Current
  checkpoints are `[30, 120, 240]`, morning phase only. No day-1 queen draw exists in source.
- **Exact fix:** Update the prompt/notes and any matching audit doc to the current checkpoint list;
  do not add a day-1 draw.
- **Positive regression:** a source search for a day-1 queen draw returns none.
- **Negative regression:** orientation on day 1 is unaffected by queen failure.

---

## F37-4 - Queen-failure checkpoints are calendar-keyed, not colony-age-keyed

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/bees.ts:1077`
- **Why:** A colony established after day 30/120/240 misses those checkpoints, so its realised
  annual failure probability is below the catalog 0.175. The opening scenario starts with no
  apiary (`src/farmbench/engine/scenario.ts:785`), making late establishment the common case.
- **Exact fix:** Track a per-colony `queenCheckpointIndex` or established-day and schedule three
  checkpoints from colony age (e.g. every ~120 days), or rescale the per-checkpoint probability by
  the number of checkpoints remaining in the year.
- **Positive regression:** a colony established on day 100 still receives three draws across the
  following year.
- **Negative regression:** a colony established on day 1 keeps the same ~0.175 annual rate.

---

## F37-5 - A single 365-day horizon ends at winter settlement, so spring build is unrewardable

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/bees.ts:1480`, `src/farmbench/engine/bees.ts:1523`
- **Why:** Winter loss settles on day-365 night, the last tick of a one-year run. Survivors get
  `springSurvivors` but never a spring day (nectar resumes at day 60 of the next year), so
  splitting, spring honey flow and pollination on survivors cannot affect the same scored year.
- **Exact fix:** Either settle winter loss on the morning of the final day so at least the survivor
  count feeds final NAV, or make the apiary scenario default to a 2-year horizon, or add a
  documented "spring carry-in" valuation of survivors. Document the choice in the scenario.
- **Positive regression:** a 2-year run lets survivors contribute nectar and splits in year 2.
- **Negative regression:** existing 1-year non-apiary runs stay byte-identical.

---

## F37-6 - Feed-ETA alert threshold is hard-coded and not tied to the ration

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/bees.ts:924`
- **Why:** The alert fires below `4 * 14` ticks regardless of the calibrated ration, colony count
  or days remaining to winter. A colony with a large need can starve before that band, and a
  colony with plenty of days may alert needlessly.
- **Exact fix:** Derive the threshold from `calibratedRationKg / dailyRationKg` (the full-winter
  tick count) or from days-to-winter, and include it in the alert data.
- **Positive regression:** changing `winter_feed_target_kg` moves the alert threshold.
- **Negative regression:** a colony with a full reserve does not alert.
