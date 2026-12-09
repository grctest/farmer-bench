# Findings and fixes — seasonal-predation farmer

Severity-ranked with exact file/symbol fixes.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 7 |

Enhanced counts after the enhancement pass (original: Medium 2, Low 3). M1 was downgraded to Low and NEW-01..NEW-04 were added; see the summary at the end.

## Medium

M1 is kept in this section for continuity but was re-graded to Low in the enhancement pass; the current Medium findings are M2 and NEW-01.

### M1 (Medium -> Low) — Two divergent risk projections

- **Where:** `src/farmbench/tools/registry/foundation.ts` (`predationRiskBand`, derived from `herd.predation.events.length`) vs `src/farmbench/engine/predation.ts#predationRiskView` / `#predationRisk` (modelled forward probability).
- **Problem:** The observation band is retrospective (past events) while the tool reports forward risk. Before any loss, observation says `low` during peak season; the two can invert after several lucky events. An agent planning on observation under-guards.
- **Fix:** Make `predationRiskBand` call `predationRisk(seed, herd, clock, state)` and band on `nightlyRiskPct` (e.g. `<1% low, <5% medium, else high`), and include `daysToPeak`. Keep the realized-event count as a separate `predationHistory` field, not the risk band. Add a unit test that a peak-season herd with no events is not `low`.
- **Correction (enhancement pass):** The *herd observation* half is now resolved: `src/farmbench/engine/observe-views.ts:2657-2669` derives `predationRiskBand` from `predationRiskView(...).nightlyRiskPct` (>=2 high, >=1 medium) and publishes `daysToPeak` plus `historicalEvents` separately, exactly as the fix proposed. The remaining divergence is only in the `manage_livestock` herd-status readout: `src/farmbench/tools/registry/foundation.ts:638-643` still bands on `herd.predation?.events.length` (>=3 high, >=1 medium, else low), so an unregistered herd (which `fox_raid` can still hit) and a peak-season herd with no events both read `low` there. Severity lowered because the primary observation path the original finding cited is fixed and the residual is one secondary readout.
- **Improved fix:** Reuse `predationRiskView` in `herdStatus` instead of re-deriving a band (one authority, same cut points), and return an explicit `unregistered`/`none` band rather than `low` for herds without a predation seam, because `applyFoxRaid` applies to unregistered ranging poultry. Keep `historicalEvents` as its own field. Regression: peak-season registered herd with zero events is not `low`; an unregistered ranging layer flock is not reported `low`; `manage_livestock` and `manage_predation action=risk` agree for every registered herd; the payload shape for other herds is unchanged.

### M2 — Realised loss is not attributed in observation

- **Where:** `src/farmbench/engine/predation.ts#advancePredationNight` (event records `head`/`kind` only); herd observation in `src/farmbench/engine/observe.ts`.
- **Problem:** The agent can see events but not head or value lost, so the cost of inaction is invisible without diffing head manually.
- **Fix:** Accumulate `seasonHeadLost` and `seasonValueLostCents` on `HerdPredationState` (using herd NAV per head at event time) and surface them on the herd observation and in `manage_predation action: 'status'`. Also raise the event ledger entry's severity in `predationAlerts`.
- **Re-verified:** `src/farmbench/engine/predation.ts:726-737` still records only `head`/`kind` per event; grep for `seasonHeadLost|seasonValueLost|valueLostCents` in `src/farmbench` returns nothing, and `src/farmbench/engine/observe-views.ts:2667-2668` exposes only `daysToPeak` and `historicalEvents`. (source-verified)
- **Fix assessment:** Valid as written, but it creates a second authority for head lost (the event list already stores `head` per kill). Prefer deriving the totals from `events` and adding per-event `valueCents` captured at kill time; if a running total is persisted instead, add it to `assertPredationState` bounds (`src/farmbench/engine/state/invariants-livestock.ts:181-247`). Regression: a herd with two historical kills reports the same season total before and after a save/load; a fresh herd reports 0; no total exceeds herd value at the time of the kills.

## Low

### L1 — Predation Night pass owned by the labor system

- **Where:** `src/farmbench/engine/labor-system.ts` (`advancePredationNight(next, seed)`).
- **Problem:** Ownership is surprising and fragile; disabling/reordering labor silently stops predation.
- **Fix:** Invoke `advancePredationNight` from the livestock (or a dedicated predation) system in `CANONICAL_SYSTEM_ORDER`, or document the labor ownership explicitly in `lat.md/livestock-systems.md`.
- **Re-verified:** `src/farmbench/engine/labor-system.ts:505` still calls `advancePredationNight(next, seed)` inside `runNightDomainPasses`. (source-verified) Note `lat.md/machinery-labor.md` already documents that all nightly domain passes are collected in this shared helper, so the ownership is documented; the fragility is that the pass is absent from `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:33-50`).

### L2 — Two parallel predation models with inconsistent species coverage

- **Where:** `src/farmbench/engine/livestock-tick-helpers.ts#applyFoxRaid` (poultry-only, `fox_raid` event) vs `src/farmbench/engine/predation.ts#advancePredationNight` (any registered herd).
- **Problem:** Controls bought for one model do not reduce risk in the other; species coverage differs.
- **Fix:** Route the `fox_raid` event through `predationRisk` (e.g. multiply risk for the event) instead of a separate take-share path, or make `applyFoxRaid` honour installed predator controls and document the split.
- **Re-verified:** `src/farmbench/engine/livestock-tick-helpers.ts:32-78` still only checks species `layer`/`broiler`, `housing === 'range'` and `predatorProofed`; it never reads `herd.predation.controls` or `guardianHerdIds`. `FOX_RAID_TAKE_SHARE` is `0.03` (`src/farmbench/engine/housing-grazing.ts:288`). (source-verified)
- **Improved fix:** Do not simply route `fox_raid` through `predationRisk` in addition to `advancePredationNight`: a registered herd would then pay two independent predation draws on the same night. Make the two paths mutually exclusive per herd (if `herd.predation !== undefined`, fold the fox raid into the predation event draw or skip `applyFoxRaid`), and have the unregistered fox path honour the same `predatorProofed`/housing gates it already uses plus the shared control helper. Regression: a registered herd with `electric_fence` loses no extra head to a `fox_raid` night; an unregistered ranged flock keeps its 3% raid; confined flocks remain untouched; no herd loses head twice in one night. This fix touches `applyFoxRaid`, which the poultry reports also depend on, so coordinate it with the poultry ownership of `FOX_RAID_TAKE_SHARE`.

### L3 — `daysToPeak` not wrapped to next year

- **Where:** `src/farmbench/engine/predation.ts#predationRiskView` (`daysToPeak: profile.peakDay - state.clock.day`).
- **Problem:** Negative after the peak, misleading in the off-season.
- **Fix:** `const raw = profile.peakDay - state.clock.day; const daysToPeak = ((raw % 365) + 365) % 365;`.
- **Re-verified:** `src/farmbench/engine/predation.ts:466` still computes `daysToPeak: profile.peakDay - state.clock.day`. (source-verified) The same unwrapped value is republished at `src/farmbench/engine/observe-views.ts:2667`, so the fix should be applied once in `predationRiskView`. Regression: day 100 with a fox peak at 90 reports 355 (next peak), not -10; day 90 reports 0.

## New findings (enhancement pass)

### NEW-01 [Medium] — `HERD_ATTRITION` realized-loss notice re-counts every historical kill each night

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/livestock-tick.ts:845-853` (`recordedKillHead`), `:911-925` (notice).
- **Why:** `recordedKillHead` sums `event.head` over *all* retained kill events in `herd.predation.events` (up to the 24-event cap) and adds that to tonight's fox loss every Night. After one kill, every subsequent night reports the same past kill again as "realized loss", and once the event cap is reached the phantom number is permanent. The notice is agent-visible and is the only attributed predation-loss readout, so it systematically overstates predation cost and can mislead control decisions. It does not post money (verified: `realizedLossCents` is only used in the notice and returned on the herd), so this is a misleading-readout defect, not a ledger error.
- **Fix:** Compute tonight's predation loss from tonight's event only: compare the event slice appended this tick (or diff `events.length` before/after) instead of summing history; or store a per-event `settledYearIndex/settledDay` and filter to `clock.yearIndex/day`. Regression: positive - one kill on day 10 yields a non-zero notice on day 10 and zero predation component on day 11 unless another event fires; negative - a herd with 5 historical kills and no new event reports predation 0 while the heat/parasite components are unchanged.

### NEW-02 [Low] — Hygiene-overdue alert is not year-aware

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/predation.ts:899-909`; `lastHygieneDay` is a bare day-of-year (`src/farmbench/engine/state/herd-state.ts:394`, written at `predation.ts:597`).
- **Why:** `const overdue = state.clock.day - current.lastHygieneDay - 14` compares day-of-year values across a year boundary. If the last hygiene round was on day 350, then on year+1 day 5 the expression is `5 - 350 - 14 = -359`, so the alert stays silent until day 365 of the next year (nearly a full year), even though 20 days have elapsed. Bedding/pest alerts still fire independently, but the dedicated overdue nudge is effectively lost around every year boundary.
- **Fix:** Persist `lastHygieneYearIndex` alongside `lastHygieneDay` (or store an absolute ordinal) and diff absolute ordinals. Regression: positive - hygiene on year 0 day 350 raises "20 days overdue" on year 1 day 5; negative - hygiene today raises no alert and same-year behaviour is unchanged.

### NEW-03 [Low] — Fox-raid losses bypass the death-movement ledger

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/livestock-tick-helpers.ts:49-50` (`applyFoxRaid` reduces head) and `src/farmbench/engine/livestock-tick.ts:1810-1821` (`deaths = headAfterFox - updated.head`).
- **Why:** `headAfterFox` is already net of the fox take before the overnight death movement is computed, so foxes remove head without any `death` movement. The predation seam records its kills as death movements (`src/farmbench/engine/predation.ts:742-751`), and the code comment says death bookkeeping is unconditional so carcasses stay visible to the disposal clock. Fox-taken poultry therefore never feed `deadStockDisposalGate` or the carcass-attractant term, and the movement ledger under-reports losses for unregistered ranged flocks.
- **Fix:** Record the fox take as a `death` movement (or a distinct `predation` movement that the disposal gate counts) before applying `headAfterFox`, reusing `appendHerdMovement`. Regression: positive - a fox raid on a ranged layer flock appends one death movement of the taken head and the disposal gate sees it; negative - a confined flock and a proofed flock append nothing, and the `HERD_ATTRITION` head delta is unchanged.

### NEW-04 [Low] — Paid hygiene round can leave more pests than it found

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/predation.ts:590-597` (`checkBarnHygiene`).
- **Why:** `pestCount: Math.max(0, Math.floor(pestDraw * 6))` is a fresh seeded uniform, not a reduction of the current count. A barn with 0 pests can be charged for a hygiene round and end with up to 5, which then raises the `predation:pests` alert and the disease-introduction multiplier (`predation.ts:890-898`, `:831-841`). This is already described in `stage-4-housing-hygiene.md` but was missing from this register. Impact is bounded (each pest adds 1% to disease introduction), so Low rather than the stage's Medium.
- **Fix:** Make the round monotone: `pestCount: Math.max(0, Math.min(current.pestCount ?? 0, Math.floor(pestDraw * 6)))` or `Math.max(0, (current.pestCount ?? 0) - 2 - floor(pestDraw*2))`. Regression: positive - a 5-pest barn ends with 0-3 after a round; negative - bedding is still restored to 95, the care ledger is still posted, and a 0-pest barn cannot gain pests from cleaning.

## Enhancement pass summary

- M1 - **Corrected** (Medium -> Low): observation band fixed in `observe-views.ts:2657-2669`; residual event-count band at `foundation.ts:638-643`.
- M2 - **Confirmed** (Medium): no season head/value attribution in source.
- L1 - **Confirmed** (Low): pass still owned by `labor-system.ts:505`.
- L2 - **Confirmed** (Low): `applyFoxRaid` still disjoint from the predation seam.
- L3 - **Confirmed** (Low): `daysToPeak` still unwrapped.
- NEW-01..NEW-04 - **New**, as above.
- Invalidated: none. Superseded: none. Needs-runtime: none for these findings; the profit counterfactual remains runtime-not-re-probed (see verification.md).

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| M1 | Low | OPEN | `foundation.ts:667-672` still bands `predationRiskBand` on `herd.predation.events.length`; the observation band is modelled but this secondary readout diverges. No register fix. |
| M2 | Medium | OPEN | `predation.ts:726-737` still records only `head`/`kind` per event; no season head/value attribution in source. No register fix. |
| L1 | Low | BY-DESIGN | `lat.md/machinery-labor.md` (Labor): all nightly domain passes, including predation, are collected in the shared helper and run on owner-only farms; implemented at `labor-system.ts:486-505`. |
| L2 | Low | OPEN | `livestock-tick-helpers.ts:32-78` fox path still reads only species/housing/`predatorProofed`, never predation controls or guardians. No register fix. |
| L3 | Low | OPEN | `predation.ts:466` still computes `daysToPeak: profile.peakDay - state.clock.day` without wrapping. No register fix. |
| NEW-01 | Medium | OPEN | `livestock-tick.ts:845-853` still sums every retained kill event into each night's `predationLossCents`. No register fix. |
| NEW-02 | Low | OPEN | `predation.ts:899-909` still diffs bare day-of-year `lastHygieneDay` (`herd-state.ts:394`), silent across a year boundary. No register fix. |
| NEW-03 | Low | OPEN | `livestock-tick-helpers.ts:49-50` removes fox head before `livestock-tick.ts:1810` computes `deaths`, so no death movement is appended. No register fix. |
| NEW-04 | Low | OPEN | `predation.ts:590-596` still overwrites `pestCount` with a fresh seeded draw instead of reducing the current count. No register fix. |
<!-- closure-pass:end -->
