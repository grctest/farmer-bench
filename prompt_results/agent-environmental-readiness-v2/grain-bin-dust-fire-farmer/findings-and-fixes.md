# Findings and fixes - grain bin dust fire (fresh audit)

Source-first audit of current `src/`. Every finding is **source-verified**; runtime behavior was
**not re-probed** in this batch.

Severity counts: **Critical 0, High 0, Medium 4, Low 4.**

---

## GBF-01 - Dust-fire risk is a mycotoxin proxy: dry grain can never fire

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/bin-entry.ts#binDustFireRisk` (mycotoxin index x humidity
  factor); `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`.
- Why: the score is exactly the mould index times a three-step humidity factor, and the mould
  index is zero when `wetHoldingHours` is 0 or moisture <= 14%. A dry, dusty bin scores 0, so the
  dry-grain dust explosion that the name implies is unrepresentable; risk can only rise for lots
  that already carry a wet-holding clock.
- Exact fix: add a moisture-independent dust-load term (bin condition, handling, grain dustiness)
  to `binDustFireRisk`, refreshed from state each Night.
- Positive regression: dry grain in a dusty, poorly maintained bin can exceed the advisory
  threshold; the loss gate still requires >60.
- Negative regression: a clean, dry bin stays at 0 and the wet-grain curve is unchanged.

## GBF-02 - The oxygen gate input has no writer, so it can never deny

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/bin-entry.ts#resolveBinEntrySafety`,
  `src/farmbench/engine/drying.ts#binEntryAllowed`,
  `src/farmbench/tools/registry/storage.ts` (`assign_bin_observer` is the only
  `binEntrySafety` writer).
- Why: `oxygenPct` is only ever read; with no persisted probe the resolver returns the safe-air
  default 21, so the `< 19.5` denial is unreachable. `harnessLotId` likewise has no writer.
- Exact fix: add a persisted oxygen-probe action (or remove the probe seam), and write the harness
  lot id when a harness is bought/assigned.
- Positive regression: a persisted low oxygen reading denies entry with the oxygen reason.
- Negative regression: the default fresh-air path still allows a safe entry.

## GBF-03 - No spontaneous Night dust-fire or heating event

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_EVENT_PROPOSAL` (proposal
  constant only); `src/farmbench/engine/bin-entry.ts#recordBinEntry` (only caller of the loss
  path is `performBinEntry`).
- Why: the dust-fire loss is reachable only when an agent chooses to enter a high-risk bin. Hot
  grain left alone only accrues a silo-heating shrink notice, never a fire or smoke grade. The
  lens "do hot humid bins create real loss" is therefore answered only for bins the agent enters.
- Exact fix: register a real Night heating/dust-fire event (reuse the silo-heating predicate and
  the existing loss/smoke path), with a once-key per lot and event.
- Positive regression: a hot wet lot left unaerated converts to a smoke-damaged, value-reduced
  lot at Night without an agent call.
- Negative regression: a cool dry lot or a freshly aerated lot posts nothing.

## GBF-04 - `bin_entry` promises a safety incident on denial; code records a notice only

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (`bin_entry`
  description) vs `src/farmbench/engine/bin-entry.ts#performBinEntry` (denied branch: notice, no
  incident/cost).
- Why: the description tells the agent a denied entry is a recorded safety incident, but the
  code deliberately files only a `BIN_ENTRY_DENIED` notice. Agent-facing documentation and
  settlement disagree.
- Exact fix: either book the incident (cost/standing) or change the description to "records a
  denial notice".
- Positive regression: the description matches the observable consequence.
- Negative regression: a denied entry still never applies a dust-fire loss.

## GBF-05 - Lot atmosphere is sticky and reads use regional weather

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/bin-entry.ts#performBinEntry` (atmosphere persisted only when
  absent), `src/farmbench/tools/registry/infrastructure.ts#get_bin_safety_status`
  (`weatherForRunDay`).
- Why: the first entry stamps air temperature/humidity on the lot forever; later weather or
  aeration cannot change the risk read, and the status tool uses regional rather than
  field-local weather.
- Exact fix: update the lot atmosphere from aeration/probe state each Night and use field-local
  weather in the readout.
- Positive regression: the risk read tracks the current bin atmosphere.
- Negative regression: an existing measured reading is still never overwritten by a raw caller value.

## GBF-06 - Repeated high-risk entries stack the same loss with no cooldown

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/bin-entry.ts#recordBinEntry` (no per-lot/per-day once-key).
- Why: each allowed entry with risk > 60 re-applies 10% of remaining value plus 2% of bushels, so
  a few entries can destroy a lot; no event guard exists.
- Exact fix: add a per-lot/per-event once-key or reset risk after a fire event.
- Positive regression: one high-risk event charges once.
- Negative regression: the entry record still logs every attempt.

## GBF-07 - Wet-holding spoilage is skipped when the limit is missing

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`.
- Why: a lot advances only when both `wetHoldingHours` and `wetHoldingLimitHours` are defined; a
  lot stored wet without a limit never accrues holding time or spoilage, and the several spoilage
  settlement paths have no single reconciliation.
- Exact fix: stamp a limit whenever grain is stored above safe moisture and report spoilage in
  one Night reconciliation.
- Positive regression: every wet-stored lot accrues holding time and is spoilaged consistently.
- Negative regression: dry lots stay untouched.

## GBF-08 - The paired profit lens prices lot value, not the drying decision

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/runner/lifecycle-drivers-environmental.ts`
  (`lotLens('grain-bin-dust-fire-farmer', 'grain lot value', ...)`).
- Why: the counterfactual patches lot value and grade (US No.1 vs smoke_damaged) rather than
  comparing aerate/dry against neglect over a season, so it cannot show the cooling decision pays.
- Exact fix: add a paired driver/test (same seed, aerate-and-dry vs ignore) asserting terminal
  NAV/cash and final grades.
- Positive regression: the active arm ends ahead.
- Negative regression: the existing lot lens is unchanged.
