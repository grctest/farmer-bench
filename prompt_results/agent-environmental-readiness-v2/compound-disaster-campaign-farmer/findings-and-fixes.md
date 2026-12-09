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
  offset pushes a step past 365, silently drops those stages. `get_disaster_campaign`
  still lists them in `schedule`, so the agent plans around hazards that will
  never occur.
- **Exact fix:** Validate `startDay + offsetDays + durationDays - 1 <= 365` in
  `compoundDisasterSchedule`, or fire any unfired step with `startDay <= clock.day`.
- **Re-verified:** `weather-compound-disasters.ts:232-239` adds offsets with only a
  start-day check at `:225-227`, and `events.ts:866-874` fires on exact day equality
  (source-verified). The status tool is `get_disaster_campaign`
  (`tools/registry/events.ts:182`), not `get_compound_disaster_status`.
- **Improved fix:** validate at arming time in `armDisasterCampaign`/the tool (reject a
  campaign whose last `endDay` exceeds 365 with a specific code), and have
  `get_disaster_campaign` report per-step `missed`/`pending` state. Do not fire all
  missed steps on the next night: offset backlog steps by their original spacing or
  mark them missed, otherwise several multi-day shocks stack on one tick and inflate
  the compound factor.
- **Regression scenarios:**
  - Positive: arming `wind_hail_flood_replant` at day 362 is rejected (or the later
    stages show `missed`), never silently scheduled.
  - Negative: an early-year campaign fires every step on its own night.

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
  - Positive: after the last stage, `get_disaster_campaign` reports
    `active: false`.
  - Negative: arming two campaigns in different years still allows only one.
- **Re-verified:** `armDisasterCampaign` writes `activeDisasterCampaign` (`events.ts:722-725`) and no
  source path clears or expires it (grep `activeDisasterCampaign`); event ids embed `yearIndex`
  (`events.ts:826,875`) (source-verified). The fix's "arming two campaigns in different years still
  allows only one" negative case is exactly what NEW-01 shows is currently not enforced.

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
- **Re-verified:** `events.ts:909-915` adds `triggered.length` to `activeHazardCount(state)`, and
  `:1395-1424` keys campaign events by `campaign:<campaignId>-<kind>-<startDay>` (source-verified). Two
  same-kind steps with different `startDay` or a new step overlapping an existing same-kind event count
  twice.
- **Improved fix:** build one set of active hazard identities (event kind plus overlapping window) from
  both existing events and newly triggered ones, and count its size once; do not add two independently
  computed counts. Keep distinct kinds distinct so a real flood plus hail still counts as two.
- **Regression scenarios:**
  - Positive: an active flood plus a newly triggered flood overlapping it yields count 1.
  - Negative: a flood plus a hail yields count 2.

## F20-4 - Stale prompt caveats

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `prompts/environmental-prompts/20-compound-disaster-campaign-farmer.md:57`;
  the campaign ships at `src/farmbench/engine/weather-compound-disasters.ts:132-165`,
  and `applyReplantFieldCompletion` has a caller at
  `src/farmbench/engine/water-operations.ts:780`.
- **Why it matters:** The caveat says the prompted campaign "still does not
  ship" and the replant helper "has no caller". The first is false as written;
  the second is imprecise - the helper's only caller is a dead alias. The
  real gaps are that the campaign is not armed by default, the alias is dead,
  and the replant path is reachable only through `respond_to_incident`. The
  stale text misdirects the auditor away from those.
- **Exact fix:** Rewrite the note to state: campaign ships but is not armed by
  default; `replantFieldWorkOrderAlias` is dead; replant is reachable via the
  playbook.
- **Regression scenarios:**
  - Positive: grep `wind_hail_flood_replant` finds the campaign definition.
  - Negative: no caveat claims the campaign is absent.
- **Correction:** the campaign-absent half is definitively stale (`weather-compound-disasters.ts:132-165`).
  The second half is not strictly false: `applyReplantFieldCompletion` has exactly one caller,
  `replantFieldWorkOrderAlias` (`water-operations.ts:780`), and that alias has no caller - so there is no
  live caller, and F20-6 is consistent with this reading. The prompt text is imprecise rather than wrong,
  and the correction should say "only a dead alias calls it". Also note the prompt cannot be edited in this
  pass (constraint), so this finding is a documentation-owner handoff.

## New findings (enhancement pass)

### NEW-01 - Arming a second campaign silently overwrites the active one and charges a second retainer

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/events.ts:691-694` (only an exact campaignId+startDay match is rejected), `:695-725` (retainer posted, then `activeDisasterCampaign` overwritten); tool description `src/farmbench/tools/registry/events.ts:236` promises "Only one campaign may be active".
- **Why it matters:** an agent that arms a different campaign (or the same campaign on a different day) pays another 250,000c and loses the previous campaign's remaining schedule with no notice. The status tool then shows only the new one, so the loss is invisible.
- **Exact fix:** reject any arming while `activeDisasterCampaign` exists unless it has completed or a `disarm_disaster_campaign` action was used; alternatively refund or carry over the prior retainer and return an explicit `REPLACED_CAMPAIGN` code listing the old campaign.
- **Regression scenarios:**
  - Positive: arming campaign B while A is active returns ALREADY_ACTIVE and cash is unchanged.
  - Negative: after a disarm, arming B succeeds and charges once.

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
- **Re-verified:** `events.ts:1426-1439` uses `.find(...)` over active events and only wraps the found value in `Math.max(1, ...)` (source-verified). Fix is valid as written.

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
- **Re-verified:** `replantFieldWorkOrderAlias` (`water-operations.ts:769-785`) has no caller outside this file;
  `applyReplantFieldCompletion` (`:752-767`) is called only at `:780` (grep) (source-verified).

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
- **Re-verified:** `DISASTER_CAMPAIGN_ARMING_COST_CENTS = 250_000` (`events.ts:674`) is used unchanged at
  `:695` (source-verified).

## Enhancement pass summary

| Finding | Disposition | Note |
|---|---|---|
| F20-1 | Confirmed | High unchanged; tool name corrected to `get_disaster_campaign`; improved fix avoids stacking missed steps. |
| F20-2 | Confirmed | No clearing path; fix valid. |
| F20-3 | Confirmed | Same-kind double count; improved fix counts one identity set. |
| F20-4 | Corrected | Campaign-absent half is stale; "no caller" is imprecise (only a dead alias calls it). |
| F20-5 | Confirmed | `.find` instead of max at `events.ts:1426-1439`. |
| F20-6 | Confirmed | Alias dead; helper's only caller. |
| F20-7 | Confirmed | Flat 250,000c retainer. |
| NEW-01 | New (Medium) | Re-arming overwrites the active campaign and charges again. |

Counts: confirmed 6, corrected 1, invalidated 0, new 1. Runtime not re-probed; all claims source-verified.

Fix assessments: F20-1 valid but needs improvement (validate at arming; never stack missed steps).
F20-2 valid. F20-3 needs improvement (count one identity set, not two counts). F20-4 valid but the prompt
cannot be edited in this pass. F20-5 valid. F20-6 valid. F20-7 valid as a product decision. NEW-01 valid.

Collisions: NEW-01 and F20-2 both change the `activeDisasterCampaign` lifecycle - implement the disarm/expiry
and the overwrite guard as one change. F20-3's count change also affects the heat-dome/other multi-event
compound reports that read `compoundEventFactor`; keep distinct hazard kinds distinct.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F20-1 | High | OPEN | Offsets are added after only a start-day 1-365 check (`weather-compound-disasters.ts:225-239`), and steps fire only on exact `step.startDay === clock.day` (`events.ts:882`). No register fix. |
| F20-2 | High | OPEN | `activeDisasterCampaign` is only ever written (`events.ts:678,733`; `run-config.ts:292`) and no source path clears or expires it (grep across `src/farmbench`), so `get_disaster_campaign` reports `active: true` forever (`tools/registry/events.ts:190-224`). No register fix. |
| F20-3 | Medium | OPEN | `alreadyActive + triggered.length` (`events.ts:918-921`) and kind-blind keys `campaign:...-<kind>-<startDay>` (`:1404-1432`) count an active flood plus a newly triggered flood as two hazards. No register fix. |
| F20-4 | Medium | DEFERRED | The campaign ships (`weather-compound-disasters.ts:132-165`) and `applyReplantFieldCompletion` is called only by the dead alias (`water-operations.ts:752-785`); prerequisite is an edit to `prompts/environmental-prompts/20-compound-disaster-campaign-farmer.md:57`, outside this pass. |
| F20-5 | Medium | OPEN | `compoundLossFactor` reduces with `.find(...)` over active events (`events.ts:1435-1448`), so a smaller overlapping factor can win over a larger one. No register fix. |
| F20-6 | Low | OPEN | `replantFieldWorkOrderAlias` (`water-operations.ts:769-785`) has no caller, and `applyReplantFieldCompletion` (`:752-767`) is called only at `:780`. No register fix. |
| F20-7 | Low | OPEN | The flat `DISASTER_CAMPAIGN_ARMING_COST_CENTS = 250_000` (`events.ts:683`) is charged unchanged (`:704-720`) regardless of campaign step count. No register fix. |
| NEW-01 | Medium | OPEN | Only an exact campaignId+startDay match is refused (`events.ts:700-703`); arming a different campaign posts a second retainer and overwrites `activeDisasterCampaign` (`:704-735`) despite the tool promise "Only one campaign may be active" (`tools/registry/events.ts:236`). No register fix. |
<!-- closure-pass:end -->
