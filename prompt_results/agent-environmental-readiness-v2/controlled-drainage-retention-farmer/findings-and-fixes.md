# Controlled-drainage retention farmer - findings and fixes

Ranked Critical / High / Medium / Low. Every finding is **source-verified** against current `src/farmbench`; runtime was not re-probed (fixed setup for any future probe: `--seed 1`, current ruleset, "standard diversified farm", 365 days).

Severity meaning: **Critical** = the loop cannot run or is unwinnable; **High** = the core lens mechanic is materially wrong or unreachable; **Medium** = partial, misleading or uncalibrated seam; **Low** = cosmetic, advisory or robustness.

## Summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 0 | - |
| Medium | 4 | DR-1, DR-2, DR-3, DR-4 |
| Low | 3 | DR-5, DR-6, DR-7 |

Resolved since the matching audit, re-confirmed in current source: the retention factor is consumed by the field-weather tick (`src/farmbench/engine/agronomy-field-weather.ts:308-326`), outlet tools mutate state (`src/farmbench/tools/registry/water-operations.ts:282-335`; `src/farmbench/engine/tile-drainage.ts:171-177`), and the controlled retention fraction is now published in the field readout (`src/farmbench/engine/observe-views.ts:637-651`). The prompt's caveat is still current for the blocked outlet: it uses a fixed 0.25 derate (DR-1) and the coefficient path freezes retention at 0.35 (DR-2).

## Medium

### DR-1 - A blocked outlet is a flat 0.25 derate, not a growing retained share

- Evidence class: source-verified.
- Location: `src/farmbench/engine/tile-drainage.ts:185-203` (`outlet = outletBlocked ? 0.25 : 1`, line 192); `src/farmbench/engine/water-operations.ts:764-777` (`controlledDrainageRetention` ignores `outletBlocked`), `738-761` (`setDrainageBlocked`).
- Why: the lens is "a blocked tile outlet retains a growing share of rainfall", but `outletBlocked` multiplies by exactly 0.25 forever and the retention curve applies only to `outletControl === 'controlled'`. Nothing records when the outlet was blocked, so no age curve is possible, and the derived blocked-retention fraction is not published (the readout covers controlled mode only).
- Exact fix: persist `outletBlockedDay` when `setOutletBlocked` writes the flag, derive the blocked retention from an age curve (e.g. `max(0.25, 1 - min(0.6, 0.35 + min(age, 30)/100))`), and publish it beside the controlled retention in `drainageRetentionReadout`.
- Positive regression: an outlet blocked 30 days passes less water than one blocked 1 day, and the field view shows both the blocked retention and the coefficient.
- Negative regression: a free outlet is unchanged (factor 1).

### DR-2 - The coefficient path uses a frozen 0.35 retention, and retention is applied more than once

- Evidence class: source-verified.
- Location: `src/farmbench/engine/tile-drainage.ts:8-18` (`outletControlFactor` without a day), `185-203` (`effectiveDrainageCoefficientMmPerDay`), `229-245` (`tileDrainageForSoilWater` threshold), `368-430` (trafficability gain/reopen) versus `src/farmbench/engine/agronomy-field-weather.ts:308-326`, `src/farmbench/engine/soil.ts:538-548`, `src/farmbench/engine/observe-views.ts:641-651`.
- Why: `outletControlFactor(field)` is called with no current day, so `controlledDrainageRetention(field, field.outletSetDay ?? 0)` always sees age 0 and returns 0.35. The flux path and the readout pass the real day and grow to 0.6 over 30 days. The same setting is thus applied with two different values, and within one tick retention both raises the tile threshold and lowers drainage capacity while the soil flux separately cuts gravity drainage - so the published 0.35-0.6 is not the factor applied to any single term.
- Exact fix: pass `currentDay` into `effectiveDrainageCoefficientMmPerDay` (or precompute one retention in the caller and apply it once), and document which term owns retention so it is not multiplied three times.
- Positive regression: on day 30 the readout, the coefficient factor and the reopen check all use 0.6.
- Negative regression: at the set day all three still use 0.35, and a free outlet is unaffected.

### DR-3 - The Night drainage advisory ignores the retention factor

- Evidence class: source-verified.
- Location: `src/farmbench/engine/automation.ts:287-345` (`advanceDrainageNight` omits `drainageRetentionFactor`) versus `src/farmbench/engine/tile-drainage.ts:748-775` (`drainageNightEffects`) and `src/farmbench/engine/agronomy-field-weather.ts:308-320`.
- Why: the Night call computes drained mm and pond depth as if the outlet were fully free, while the live quarter-day flux honours retention. Two published drainage numbers disagree for the same field-night.
- Exact fix: pass `drainageRetentionFactor: controlledDrainageRetention(field.drainage, clock.day)` in `advanceDrainageNight`.
- Positive regression: for a controlled outlet on day 30, Night advisory drainage equals the flux curve's tile depth.
- Negative regression: a free outlet yields the same numbers as before.

### DR-4 - Installed tile is not represented in NAV

- Evidence class: source-verified.
- Location: `src/farmbench/engine/scoring.ts:73-113` (`NavBreakdown` has no drainage bucket), `159-172` (haircut map), `800-830` (`collectRawSums` structures from `state.structures`), `920-940` (`assembleNav`); install cost `src/farmbench/tools/registry/field-work.ts:1438-1490` (debits the ledger `structures` account).
- Why: a paid tile install is a cash debit and a ledger structures debit with no asset mark, so a year with drainage management looks strictly worse on NAV unless the same-year crop/work-window benefit exceeds it - and nothing in the result attributes that benefit. The agent cannot tell whether retention paid.
- Exact fix: add a `drainageImprovements` NAV bucket priced from persisted field drainage (design cost x acres x condition x service factor), or explicitly disclose the install cost as a sunk improvement in the result card.
- Positive regression: installing tile raises measured NAV by roughly the install basis on the same tick, and a blown/blocked outlet lowers it.
- Negative regression: fields without drainage contribute zero and existing NAV totals are unchanged when no tile exists.

## Low

### DR-5 - `setDrainageBlocked` is named as a setter but only validates

- Evidence class: source-verified.
- Location: `src/farmbench/engine/water-operations.ts:738-761`; registry wrapper `src/farmbench/tools/registry/water-operations.ts:302-335`.
- Why: the helper returns `ok: true` with the unchanged state and a data field `outletBlocked`; the registry wrapper performs the real write via `setOutletBlocked` (`src/farmbench/engine/tile-drainage.ts:171-177`). A future caller of the helper would believe the outlet was blocked when it was not.
- Exact fix: rename to `validateDrainageBlocked` or move the `setOutletBlocked` write into the helper (one writer).
- Positive regression: calling the helper alone changes `field.drainage.outletBlocked`.
- Negative regression: the tool's returned code and data stay the same.

### DR-6 - `outletSetDay` is not updated on block/unblock

- Evidence class: source-verified.
- Location: `src/farmbench/engine/water-operations.ts:698-735` (`setDrainageOutlet` writes `outletSetDay`) versus `738-761` (`setDrainageBlocked` does not).
- Why: any age-based retention for blocking (DR-1) and any audit of when the outlet was last touched cannot be reconstructed; the readout's basis prints the outlet setting day next to the blocked flag, suggesting the day covers both.
- Exact fix: stamp `outletSetDay` on every outlet mutation (mode, block, unblock), or add a separate `outletBlockedDay`.
- Positive regression: after block, the view shows the block day.
- Negative regression: an untouched field keeps its legacy defaults.

### DR-7 - No dedicated counterfactual lens for outlet management

- Evidence class: committed-artifact.
- Location: `src/farmbench/runner/lifecycle-drivers-environmental.ts:774-1522` (`COUNTERFACTUAL_SPECS` has a flood-waterlogging soil lens but no outlet/retention entry); `docs/reference/scripted-year-baseline.json` publishes no such row.
- Why: the profit stage cannot be evaluated with committed evidence - there is no controlled-vs-open outlet comparison, so the retention economics are unmeasured (runtime not re-probed).
- Exact fix: add a paired lens that patches `field.drainage.outletControl`/`outletBlocked` (and soil water) and commit its NAV/cash delta.
- Positive regression: the persona id resolves to a lens with a non-zero delta and the open-outlet arm ahead in a wet spell.
- Negative regression: unrelated lens hashes are unchanged.
