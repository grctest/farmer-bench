# Findings and fixes — cherry orchard block

Counts: **Critical 0 · High 0 · Medium 2 · Low 4**. Evidence classes are per finding.
Runtime not re-probed; all findings are source-derived.

---

## CH-A (Medium) · Profile `chillHours` is dead data
- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/perennial-blocks.ts:85-171` (`chillHours`, cherry 1000 at `:136`).
  Grep shows no reader: the only chilling-hour consumers are annual-stand paths
  (`agronomy.ts:1096-1166`, `phenology.ts:134,595`).
- **Why it matters:** the cherry profile advertises a 1000-hour chill requirement that never gates
  dormancy, bloom, bearing or risk. It is a published capability with no live caller.
- **Fix:** either consume `profile.chillHours` in the block phenology/bearing path (e.g. gate
  `harvestBlock`/dormancy on accumulated chill for the block, or feed it to
  `vernalizationFraction`), or remove the field from every profile and stop advertising it.
- **Positive regression:** a cherry block in a low-chill year has a measurably lower factor or a
  deferred bearing date; a normal-chill year is unchanged.
- **Negative regression:** with the field removed/consumed, no other profile's yield or
  establishment value changes (compare before/after for apple, grape, peach, strawberry).

---

## CH-06 (Medium, tracked caveat) · Generic structure wear versus full-cost basis
- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/finance/structure-wear-night.ts:15-32` (all structures −0.5
  condition/month); `src/farmbench/engine/machinery.ts:521-533` (resale = basis × condition/100);
  `src/farmbench/engine/scoring.ts:276-283,584-590` and `:286-298,368-372,700-722` (structures at full
  basis, write-down in `environmentalQuality`); `perennial-blocks.ts:388-400` (equipment debited in
  full) and `:1207-1213,1236-1248` (salvage = worn resale).
- **Why it matters:** the block is worn by a generic structure pass with no orchard age curve, so
  its realizable salvage falls ≈6%/year while the ledger keeps the full cost. NAV only equals
  resale because a second bucket cancels the first; a reader of `structures` alone overstates it.
- **Fix:** exempt `PERENNIAL-*` structures from generic wear (or give them an orchard-specific
  lifecycle), stamp `fullResaleValueCents` at establishment, and reconcile the `equipment` account
  to salvage on removal. Document the chosen basis in one place.
- **Positive regression:** after 12 months, block NAV bucket + write-down equals the removal salvage
  exactly, and the `equipment` residual equals the accumulated write-down.
- **Negative regression:** a fresh block removed the same tick returns exactly the establishment
  cash (no mint, no leak), and non-perennial structures keep their existing wear.

---

## CH-B (Low) · Prune once-per-year guard ignores the wrap-around dormant season
- **Evidence:** source-verified.
- **Where:** `perennial-blocks.ts:443-448` (`inWindow(day,355,65)` then
  `lastPruneYearIndex === yearIndex`).
- **Why it matters:** a prune on day 360 of year Y and another on day 10 of Y+1 are two paid passes in
  one physical dormant season; each clears injury and charges cash.
- **Fix:** key the guard on a season id (e.g. the year in which the dormant window opened) rather
  than `clock.yearIndex`.
- **Positive regression:** second prune in the same dormant season is rejected
  `PRECONDITION_FAILED`; the next season's prune succeeds.
- **Negative regression:** prune day 360 Y then day 10 Y+1 with the new guard: only one charge.

---

## CH-C (Low) · Bearing gate is year-index only
- **Evidence:** source-verified.
- **Where:** `perennial-blocks.ts:863-870`.
- **Why it matters:** `establishedDay` is checked only in the establishment year, so a block set on
  day 300 of year 0 can bear on day 1 of year 4 (≈4.2 elapsed years), not a strict 5.
- **Fix:** compare elapsed days `(yearIndex−establishedYearIndex)*365 + day − establishedDay`
  against `bearingAgeYears*365`.
- **Positive regression:** early-day harvest in the fifth year is `NOT_BEARING` until the exact anniversary.
- **Negative regression:** a block established on day 1 still bears exactly at the documented age.

---

## CH-D (Low) · `nextTool` can name harvest for a juvenile block
- **Evidence:** source-verified.
- **Where:** `perennial-blocks.ts:1360-1365`; surfaced at `observe-alerts.ts:3033-3048`.
- **Why it matters:** after prune/thin the observation says `harvest_perennial_block` even when
  age < bearing age, which will reject `NOT_BEARING`. Misleading next step.
- **Fix:** include bearing-age check; return a wait/NAV hint (or `prune`/`thin` next year) when juvenile.
- **Positive regression:** a 2-year cherry block reports a non-harvest next tool.
- **Negative regression:** a bearing block still reports harvest.

---

## CH-E (Low) · Skipped marker can silently suppress the real yield record
- **Evidence:** source-verified (latent).
- **Where:** `perennial-blocks.ts:575-583` versus `:911` (`recordBlockYield` result used but not checked).
- **Why it matters:** if a `skipped` marker already exists for the current year, `harvestBlock` mints the
  lot but `recordBlockYield` no-ops, so the biennial series misses the harvest. No current public tool
  writes a current-year skip, hence Low.
- **Fix:** have `harvestBlock` assert the record was written (or write directly, replacing a skip), and
  reject before minting if it cannot.
- **Positive regression:** harvesting a year that carries a skip replaces the marker with the real score.
- **Negative regression:** an advisory-only record still cannot consume the year's real slot.
