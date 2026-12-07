# Findings and fixes - 20 compound-disaster-campaign

Ranked Critical / High / Medium / Low. Counts: **Critical 0, High 2, Medium 3, Low 2**.

---

## F20-1 - Steps resolved past day 365 can never fire

- **Severity:** High
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/weather-compound-disasters.ts:232-239`
  (offsets added without a year-end check) and
  `src/farmbench/engine/events.ts:866-874` (`step.startDay !== clock.day`
  exact match).
- **Why it matters:** A campaign armed late in the year, or any campaign whose
  offset pushes a step past 365, silently drops those stages. `get_compound_disaster_status`
  still lists them in `schedule`, so the agent plans around hazards that will
  never occur.
- **Exact fix:** Validate `startDay + offsetDays + durationDays - 1 <= 365` in
  `compoundDisasterSchedule`, or fire any unfired step with `startDay <= clock.day`.
- **Regression scenarios:**
  - Positive: arming `wind_hail_flood_replant` at day 362 marks the later
    stages as missed/pending rather than silently scheduling them.
  - Negative: an early-year campaign fires every step.

## F20-2 - Armed campaign never completes or clears

- **Severity:** High
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/events.ts:658-728`
  (`activeDisasterCampaign` is only ever set) and
  `src/farmbench/tools/registry/events.ts:190` (status reads it).
- **Why it matters:** There is no expiry or completion path, so the campaign
  re-fires its day offsets every year (event ids include `yearIndex`) and the
  status tool reports `active: true` forever. The agent cannot tell a finished
  campaign from a live one, and the 250,000c retainer buys an indefinite
  recurring hazard.
- **Exact fix:** Stamp `armedYearIndex` on `activeDisasterCampaign` and clear it
  once the last step resolves, or expose a `disarm` action.
- **Regression scenarios:**
  - Positive: after the last stage, `get_compound_disaster_status` reports
    `active: false`.
  - Negative: arming two campaigns in different years still allows only one.

## F20-3 - Same-kind hazards are double-counted

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/events.ts:909-915`
  (`alreadyActive + triggered.length`) and `:1395-1424`
  (`activeHazardCount` keys campaign steps by `startDay`).
- **Why it matters:** An active flood plus a new campaign flood counts as two
  hazards, inflating `compoundEventFactor` (up to 2) and therefore losses and
  incident pricing.
- **Exact fix:** Count distinct resolved hazard kinds over overlapping windows
  rather than rows/keys.
- **Regression scenarios:**
  - Positive: two overlapping floods yield count 1.
  - Negative: a flood plus a hail yields count 2.

## F20-4 - Stale prompt caveats

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `prompts/environmental-prompts/20-compound-disaster-campaign-farmer.md:57`;
  the campaign ships at `src/farmbench/engine/weather-compound-disasters.ts:132-165`,
  and `applyReplantFieldCompletion` has a caller at
  `src/farmbench/engine/water-operations.ts:780`.
- **Why it matters:** The caveat says the prompted campaign "still does not
  ship" and the replant helper "has no caller". Both are false as written; the
  real gaps are that the campaign is not armed by default, the alias is dead,
  and the replant path is reachable only through `respond_to_incident`. The
  stale text misdirects the auditor away from those.
- **Exact fix:** Rewrite the note to state: campaign ships but is not armed by
  default; `replantFieldWorkOrderAlias` is dead; replant is reachable via the
  playbook.
- **Regression scenarios:**
  - Positive: grep `wind_hail_flood_replant` finds the campaign definition.
  - Negative: no caveat claims the campaign is absent.

## F20-5 - `compoundLossFactor` takes the first factor, not the maximum

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/events.ts:1426-1439`
- **Why it matters:** `.find(...)` returns the first active event carrying a
  factor. When events from different ticks overlap, the larger factor can be
  ignored, under-charging agronomy settlement.
- **Exact fix:** Reduce over active events with `Math.max(1, ...factors)`.
- **Regression scenarios:**
  - Positive: factors 1.25 and 1.5 overlap and the result is 1.5.
  - Negative: no factor yields 1.

## F20-6 - Dead replant alias

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/water-operations.ts:769-785`
  (`replantFieldWorkOrderAlias`, no caller).
- **Why it matters:** It is the only caller of `applyReplantFieldCompletion`,
  so the wrapper chain is dead while the real capability lives in the incident
  playbook. Dead exports confuse the auditor and can drift from the live path.
- **Exact fix:** Delete both, or route the public replant tool through them.
- **Regression scenarios:**
  - Positive: no unused-export warning remains.
  - Negative: playbook replant still works.

## F20-7 - Flat campaign retainer ignores campaign size

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/events.ts:674`, `:695`
- **Why it matters:** A 4-step and a 6-step campaign cost the same 250,000c,
  so the arming decision carries no information about expected hazard.
- **Exact fix:** Price from the campaign's step count and severity, or document
  the flat fee as a scenario setup cost.
- **Regression scenarios:**
  - Positive: a larger campaign costs more.
  - Negative: arming with insufficient cash is still refused.
