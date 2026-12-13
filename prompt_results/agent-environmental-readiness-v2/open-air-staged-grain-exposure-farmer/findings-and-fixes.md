# Findings and fixes - open-air staged-grain exposure farmer

Ranked by severity. All findings are `source-verified`; no runtime probe was run. Summary:
Critical 0, High 1, Medium 3, Low 3.

---

## OAS-01 - No staged-lot cover or vermin state and no covering/vermin tool

- **Severity:** High
- **Evidence:** `OPEN_AIR_UNCOVERED_MULTIPLIER = 1.5` and
  `OPEN_AIR_VERMIN_MULTIPLIER = 1.4` (`src/farmbench/engine/drying.ts`, lines 513-515) are
  passed as constants from `grainNightShrinkLossBase` (lines 666-677). `stagedOutdoor` is
  recomputed from storage assignment in `src/farmbench/engine/market-system.ts` (lines
  657-661); no persisted cover field exists in `state/types.ts` or `storage-state.ts`.
  `manage_storage` (`src/farmbench/tools/registry/storage.ts`, order 25) offers bait and
  prep_bin only for `StructureState`.
- **Why it matters:** the agent cannot cover a staged pile or control vermin, so the
  covered baseline and any baiting benefit are unreachable; the multiplier is a fixed tax
  rather than a decision. The lens premise ("uncovered" vs covered) cannot be explored.
- **Exact fix:** add `cover: 'covered' | 'uncovered'` and `verminControlled: boolean` to a
  persisted staged-lot record (or to the lot's storage-quality seam), read them in
  `grainNightShrinkLossBase` instead of the constants, and add
  `manage_storage action=cover_staged_lot` / `action=bait_staged_grain` handlers with a
  cash cost and a set-up delay. Default uncovered/uncontrolled keeps existing runs
  bit-identical.
- **Positive regression:** a covered lot loses 1/2.1 of an uncovered lot on the same night.
- **Negative regression:** lots without the new record keep exactly today's loss.

---

## OAS-02 - Staged exposure ignores rain and weather

- **Severity:** Medium
- **Evidence:** `GrainNightShrinkInput` has no weather field
  (`src/farmbench/engine/drying.ts`, lines 616-622); the staged branch uses a fixed
  `lossRatePerDay = 0.001` and `days = 1` (lines 666-677); the caller in
  `src/farmbench/engine/market-system.ts` passes no weather (lines 676-682), although the
  Night pass has the clock and could resolve `weatherForStateRead`.
- **Why it matters:** `lat.md/weather.md#Daily weather` treats rain during staging as the
  driver, but a rain night and a dry night are identical. The agent cannot be rewarded for
  checking the forecast or covering before rain.
- **Exact fix:** resolve the day's weather once in the Night pass and pass
  `precipMm`/`relativeHumidityPct` into `grainNightShrinkLoss`; scale the staged loss rate
  (e.g. base 0.001 dry, up to a bounded 0.004 on a wet day) with the same `prep` and cover
  multipliers. Publish the resolved rate in the readout.
- **Positive regression:** a 20 mm night loses more than a 0 mm night on the same lot.
- **Negative regression:** dry days keep 0.001.

---

## OAS-03 - Damp staged grain bypasses wet-bin spoilage

- **Severity:** Medium
- **Evidence:** `grainNightShrinkLossBase` returns at the `stagedOutdoor` branch
  (lines 666-677) before the `wetHoldingLimitHours`/wet-bin branch (lines 679-690). The
  lens text says staged grain suffers open-air **plus** wet-bin spoilage.
- **Why it matters:** a freshly harvested 18-20% lot in the yard is priced at about
  0.21%/day instead of about 2.4%/day of wet-bin exposure, so the agent is not pushed to
  bin, dry or aerate wet grain promptly and the wet-holding limit has no economic teeth
  while the lot is staged.
- **Exact fix:** compute the wet-bin component from `wetBinNightHours(lot)` whenever
  `wetHoldingLimitHours` is set, and add it to the open-air component instead of choosing
  one branch (bounded by the remaining quantity).
- **Positive regression:** a wet staged lot loses strictly more than a dry staged lot and
  at least the wet-bin component.
- **Negative regression:** dry staged lots keep exactly the open-air loss.

---

## OAS-04 - Agent-facing storage readout disagrees with the Night writer

- **Severity:** Medium
- **Evidence:** `src/farmbench/engine/drying.ts#grainStorageRiskReadout` computes
  `nextDaySpoilagePct` from `wetBinSpoilageBu(quantity, 24, 0.001)` for every lot
  (lines 1801-1812), while the Night writer uses the open-air branch (0.001 x 1.5 x 1.4)
  for staged lots and actual wet hours for wet bins. `get_storage_status`
  (`src/farmbench/tools/registry/observability.ts`, order 1.4) exposes the readout, and
  `grainStorageView` (`src/farmbench/engine/observe-views-slices.ts`) omits staged lots
  entirely (line 159) and does not project `nextDaySpoilagePct`.
- **Why it matters:** the agent plans against a spoilage number the ledger will not
  reproduce (roughly 11x too high for staged lots, potentially too low for partially held
  wet bins), and cannot see which lots are staged.
- **Exact fix:** derive `nextDaySpoilagePct` by calling the same
  `grainNightShrinkLoss` used by the Night pass (with the same staged/cover/weather
  inputs), add `stagedOutdoor`, `cover`, `verminControlled` and `wetBinHoursToSettle` to
  the readout, and include unstored grain lots in `grainStorageView` as a staged section.
- **Positive regression:** the readout equals the next Night's ledger loss for each lot.
- **Negative regression:** stored dry lots keep their current readout.

---

## OAS-05 - Hours staged are ignored

- **Severity:** Low
- **Evidence:** the staged branch passes `days = 1` unconditionally
  (`src/farmbench/engine/drying.ts`, line 670); `wetBinNightHours` is only used in the
  wet-bin branch (line 684), although `storage-logistics.ts#advanceWetHoldingClocks`
  maintains `wetHoldingHours` for every lot.
- **Why it matters:** a lot staged for one hour before the Night pass pays a full day of
  exposure, so timing the haul to the elevator or bin has no value.
- **Exact fix:** pass `min(1, hoursStaged/24)` as the exposure days (or an explicit staged
  hours field), defaulting to the current 1 when the clock is absent.
- **Positive regression:** staging for 6 hours loses a quarter of a full day.
- **Negative regression:** lots with no clock keep the current loss.

---

## OAS-06 - Whole-bushel rounding zeroes small staged losses

- **Severity:** Low
- **Evidence:** `openAirExposureLossBu` returns `Math.round(...)`
  (`src/farmbench/engine/drying.ts`, line 579). At the staged rate 0.0021, lots below about
  239 bu round to 0.
- **Why it matters:** a small specialty or seed lot can sit outdoors indefinitely with no
  shrink, so the exposure mechanic is unobservable exactly where the agent might test it.
- **Exact fix:** keep the integer bushel unit but accrue a fractional carry on the lot's
  storage seam (or apply the loss to value cents before rounding quantity), so repeated
  Nights accumulate.
- **Positive regression:** a 50 bu lot loses 1 bu after about five staged Nights.
- **Negative regression:** a single Night's result for large lots is unchanged.

---

## OAS-07 - No covering counterfactual and no staging-delay state

- **Severity:** Low
- **Evidence:** no runner lens toggles cover or weather for staged grain; the code comment
  speaks of a "staging delay" (`src/farmbench/engine/market-system.ts`, lines 653-656) but
  no delay state exists; exposure starts on the first Night.
- **Why it matters:** the profit stage cannot be measured, and an agent cannot choose to hold grain in the yard through a dry spell before hauling.
- **Exact fix:** add a two-arm lens on one seed (covered vs uncovered, or a fixed wet vs dry
  day) and a `stagedDay` stamp so exposure can be delayed or waived for a same-day haul.
- **Positive regression:** the covered arm reports higher NAV and the delta is published.
- **Negative regression:** default runs are bit-identical.
