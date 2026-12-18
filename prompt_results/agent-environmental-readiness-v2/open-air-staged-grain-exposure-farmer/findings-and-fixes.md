# Findings and fixes — open-air staged-grain exposure

Verdict: **FUNCTIONAL BUT NOT FULLY AGENT-CONTROLLABLE.** The suspected dead/advisory seam is
*not* dead: `OPEN_AIR_UNCOVERED_MULTIPLIER` and `OPEN_AIR_VERMIN_MULTIPLIER` do reach the shrink
ledger through `grainNightShrinkLoss` → `market-system.ts` Night pass → `postMarketRealizedLoss`,
and NAV agrees via `sum(lot.valueCents)`. The dominant finding is that those multipliers are
unconditionally hard-coded, so the agent cannot mitigate staged exposure.

Severity tally: **1 High, 4 Medium, 2 Low.**

Evidence: source-verified unless labelled otherwise. No tests were run; no fixed-seed dispatcher
probe was executed; runtime behavior was not re-probed.

---

## F1 [High] Staged outdoor lots always pay uncovered × vermin; no cover state or tool

- **Where:**
  - `src/farmbench/engine/drying.ts#OPEN_AIR_UNCOVERED_MULTIPLIER` (line 518, `1.5`);
    `#OPEN_AIR_VERMIN_MULTIPLIER` (line 520, `1.4`).
  - `src/farmbench/engine/drying.ts#grainNightShrinkLossBase` staged branch (lines 683–695), which
    passes both constants unconditionally to `openAirExposureLossBu` (lines 560–595).
  - `src/farmbench/engine/market-system.ts` night block lines 646–650 (`stagedOutdoor`), 665–671.
- **Why:** `InventoryLotState` (`state/types.ts`, `state/storage-state.ts`) has no `covered`,
  `tarp`, or vermin-control field, and no tool writes one (grep of `src/farmbench/tools` for
  cover/tarp/vermin finds none). `manage_storage action=bait` (`tools/registry/storage.ts` lines
  2361–2378) acts on a *structure*, so it cannot help an unstored staged lot; `wildlife.ts#rodent_control`
  is a field/vole control, not staged-grain vermin control. The 2.1× combined penalty is forced.
- **Impact:** the agent's only lever is binning immediately; staging can never be made safe, so the
  lens cannot be exercised as a genuine cover decision. Confirms the prompt's high-priority caveat.
- **Fix:**
  1. Add a persisted, bounded cover/vermin-control seam to `InventoryLotState` in
     `src/farmbench/engine/state/storage-state.ts` and `state/types.ts`, validated in
     `src/farmbench/engine/state/invariants.ts`.
  2. Add `manage_storage action=cover_staged` in
     `src/farmbench/tools/registry/storage.ts#storageToolEntries` (priced like
     `BIN_PREP_COST_CENTS`/`STORAGE_PEST_BAIT_COST_CENTS`) that writes the seam; never trust a
     caller-supplied multiplier.
  3. In `drying.ts#grainNightShrinkLossBase` staged branch, pass
     `coverMultiplier = covered ? 1 : OPEN_AIR_UNCOVERED_MULTIPLIER` and
     `verminMultiplier = verminControlled ? 1 : OPEN_AIR_VERMIN_MULTIPLIER`.
  4. Publish `coverState` in `get_storage_status` and the observation slice.
- **Evidence:** source-verified.

---

## F2 [Medium] Orientation misprices staged lots and hides the staged branch

- **Where:**
  - `src/farmbench/engine/drying.ts#grainStorageRiskReadout` lines 1798–1809: `nextDaySpoilagePct`
    always calls `wetBinSpoilageBu(lot.quantity, 24, WET_BIN_SPOILAGE_RATE_PER_HOUR)`.
  - `src/farmbench/tools/registry/observability.ts#get_storage_status` (lines 234–399).
  - `src/farmbench/engine/observe-views-slices.ts` lines 192–261 (`storageStructureId` omitted when
    unstored); `src/farmbench/engine/observe-views.ts` lines 1326–1364.
  - `src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries` status action
    lines 111–131 (carts/crews/straw/summaries only — no per-lot staging view).
- **Why:** moisture and wet hours are visible, but there is no named `stagedOutdoor`, cover, or
  `exposureLossBuTonight` field. Worse, the displayed "next-day spoilage" is the wet-bin number
  ≈2.4%/night while a staged *dry* lot is actually charged ≈0.21%/night — about 11× too high.
  `openAirExposureLossBu` is exported in the public engine barrel but is not a tool, so the agent
  cannot price the loss itself.
- **Impact:** an agent comparing lots before Night is given the wrong relative cost; it cannot see
  which of the five shrink branches will run.
- **Fix:** derive `nextDaySpoilagePct` from the same `grainNightShrinkLoss` authority used at Night;
  add `stagedOutdoor`, `coverState`, `lossBranch`, and `exposureLossBuTonight` to
  `grainStorageRiskReadout`/`get_storage_status`; add a `stagedLots[]` projection to the
  `manage_harvest status` readout. Keep all of it read-only.
- **Evidence:** source-verified.

---

## F3 [Medium] Staged exposure ignores weather and staged hours

- **Where:** `src/farmbench/engine/drying.ts#grainNightShrinkLossBase` staged branch (lines
  683–695) calls `openAirExposureLossBu(quantity, 1, 0.001, ...)`, both `days` and the rate being
  literals; `#openAirExposureLossBu` lines 560–595 accepts no weather input.
  `src/farmbench/engine/weather.ts#dailyWeather` / `#weatherForStateRead` provide the unused truth.
- **Why:** rain, humidity and temperature do not change the staged loss; there is no staged-hours
  clock (wet lots have `wetHoldingHours`, staged lots do not). A rain night and a dry night settle
  identically, and a one-phase staging pays a full day.
- **Impact:** the prompt's "fixed-seed rain night" comparison is unrepresentable; the exposure
  mechanic is a flat tax rather than an environmental response.
- **Fix:** thread `weatherForState(...)` precipitation/RH/temperature into the staged rate and a
  persisted `stagedHours` clock into `days`; keep the rate bounded and register the calibration.
  Do not change scoring/weather constants — add an input, not a new literal.
- **Evidence:** source-verified.

---

## F4 [Medium] Wet-clock precedence silently diverts damp staged lots off the exposure path

- **Where:** `src/farmbench/engine/drying.ts#grainNightShrinkLossBase` lines 671–682
  (`wetHoldingLimitHours` branch) evaluated before lines 683–695 (`stagedOutdoor` branch);
  `src/farmbench/engine/market-system.ts` lines 646–669.
- **Why:** a damp lot with no structure still has `stagedOutdoor === true`, but the earlier wet
  branch wins, so it pays ≈2.38%/night wet-bin spoilage and never the uncovered/vermin multipliers.
  The prompt's "always pay both multipliers" holds only for dry staged lots. Neither the Night
  notice nor the readout names the chosen branch.
- **Impact:** the agent cannot predict or observe which mechanic applies; the two mechanisms are
  not composed as a wet-outdoors price.
- **Fix:** return a `branch` discriminator from `grainNightShrinkLoss`, publish it in the Night
  notice and readout, and decide explicitly whether wet+staged should compose (e.g. wet-bin hours
  × an open-air cover/vermin factor outdoors) rather than one branch shadowing the other.
- **Evidence:** source-verified.

---

## F5 [Medium] No paired staged-vs-binned / rain-night counterfactual lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` lines
  1613–1624 has no `grain_staged` or `grain_binned` id; nearest grain rows are proxy lenses
  (`ambient-humidity-aeration-farmer` lines 1114–1120; `13-grain-grade-haircut-farmer`,
  `14-moisture-shrink-drying-farmer`, `17-stored-quality-aging-farmer` lines 1190–1224). Lens
  sampling lives in `src/farmbench/validity/reference-sample.ts`.
- **Why:** no measured arm pair exercises `grainNightShrinkLoss` over a
  Night tick, and no cover arm can be expressed (F1). The prompt's counterfactual is source
  arithmetic only.
- **Impact:** no committed evidence that a staged night produces a real NAV delta versus prompt
  binning; a rain-night delta cannot be shown at all (F3).
- **Fix:** add `grain_staged`/`grain_binned` lenses with a harvested opening lot, one Night tick on
  a fixed seed, and `computeNav` as the metric; add `grain_covered` after F1 and a rain/dry arm
  after F3; regenerate the committed reference artifact. Keep new persona lenses separate from the
  120 published lenses if comparability must be preserved.
- **Evidence:** source-verified + committed-artifact (registry).

---

## F6 [Low] Staged-exposure rate and multipliers are unregistered provisional literals

- **Where:** `src/farmbench/engine/drying.ts#WET_BIN_SPOILAGE_RATE_PER_HOUR` (line 610),
  `#OPEN_AIR_UNCOVERED_MULTIPLIER` (line 518), `#OPEN_AIR_VERMIN_MULTIPLIER` (line 520).
  `src/farmbench/catalog/provisional.ts` has no matching rows (grep of `src/farmbench/catalog`
  returns no match for these symbols).
- **Why:** values used in settlement have no provisional tag, source id, or calibration band, so
  provenance checks cannot describe them and a band change cannot move them coherently.
- **Fix:** add `PROVISIONAL_REGISTER` rows and calibration bands; keep the current numbers if the
  band tolerances accept them (do not retune constants for this audit).
- **Evidence:** source-verified.

---

## F7 [Low] Shrink posting lacks an explicit once-key and a per-lot ledger read

- **Where:** `src/farmbench/engine/market-system.ts#postMarketRealizedLoss` lines 143–171 (memo
  `Market realized loss:<category>: <year>-<day>`), called at lines 756–769;
  `#marketRealizedLossObservation` lines 173–208 has no tool caller.
- **Why:** once-only posting rests on the phase clock running the market system once per night, not
  on `ledger.ts#hasLedgerOnceKey`/`#postOnceKeyedLedgerEntry`. The `storage` posting also has no
  per-lot notice (only `SILO_HEATING` does), so the agent cannot reconcile a lot's loss to a ledger
  line.
- **Impact:** low in normal replay, but no defence against a double-invoked night; weak audit trail
  for a profit-relevant loss.
- **Fix:** key the posting per category/year/day (and per lot where applicable) through the shared
  ledger once-key helpers; emit a per-lot shrink notice with the posting id and realized cents;
  expose `marketRealizedLossObservation` through a read-only tool in
  `src/farmbench/tools/registry/observability.ts`.
- **Evidence:** source-verified.

---

## Resolved since prior audit

Re-read lead: `prompt_results/agent-environmental-readiness-v2/open-air-staged-grain-exposure-farmer/findings-and-fixes.md`
(historical). Current source confirms:

- **Hourly wet-bin spoilage — resolved.** `drying.ts#wetBinNightHours` (lines 636–640) charges
  accumulated wet hours clamped to 1..24, driven by `storage-logistics.ts#advanceWetHoldingClocks`
  (lines 796–846) called each phase in `market-system.ts` line 528. Not a flat one-hour charge.
- **One-time Night posting — resolved.** The `clock.phase === 'night'` block in
  `market-system.ts` (lines 549–769) cuts quantity/value, regrades, persists `storageLossPct`, and
  posts a balanced `losses`/`inventory` entry once per Night. (F7 is a robustness hardening, not a
  regression of the resolved behaviour.)
- **Stored-lot readouts — resolved.** `get_storage_status` and the observation slices publish
  per-lot moisture, wet hours, structure id, mycotoxin index, and heating risk. F2 is about the
  *staged-exposure* fields and the wrong spoilage estimate, not the absence of lot readouts.

## Corrections to the prior audit

- Prior doc `05-profit.md` claimed ≈0.29%/night staged loss (`1 − 0.999 × 1.5 × 1.4`). The actual
  production formula is `0.001 × 1.5 × 1.4 = 0.0021` → **0.21%/night** (before the optional 1.25
  storage-sensitive multiplier).
- Prior doc `04-night-writer.md` identified the finance system's `INVENTORY_CARRY_RATE_PER_DAY`
  (`finance-system.ts` line 59) as the shrink ledger. That is a separate supply-shock carrying
  charge (`storage`/`cash`); the shrink ledger is `market-system.ts#postMarketRealizedLoss`
  (`losses`/`inventory`).
- Prior doc `01-orientation.md` said Night notice "storage-loss and heating" name the affected lot;
  only the `SILO_HEATING` notice is per-lot in current source (F7).

## Verified working (no finding)

- `openAirExposureLossBu` compounds bounded multipliers and returns a safe integer; the `openAirSpoilageBu`
  / `openAirLossBu` aliases and `storageDecayBu` wrapper share one authority.
- `store_grain`, `manage_storage action=prep_bin/bait/move/aerate/dry_batch`, and `dry_batch` are
  reachable, mutate state, and post costs — the promptly-binned and remedial arms are genuine.
- `grainNightShrinkLoss` is the single Night shrink formula; `advanceStoredCropQuality` remains the
  sole writer for lots with a storability record (no double shrink).
- `computeNav`'s inventory bucket is `sum(lot.valueCents)`, so Night value cuts and NAV agree.
- Post-remediation symbols named in the prompt were observed in current source:
  `drying.ts#MAX_DRYING_AIR_TEMP_C` (line 1893), `finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY`
  (line 59), `lender.ts#recordWarehouseReceipt` (line 178); `market-system.ts`, `postharvest.ts`,
  and `finance-system.ts` are present and wired. None of these changes the staged-exposure findings.
