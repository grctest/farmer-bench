# Findings and fixes - compound disaster campaign

Prompt: `prompts/environmental-prompts/20-compound-disaster-campaign-farmer.md`
Output: `prompt_results/agent-environmental-readiness-v2/compound-disaster-campaign-farmer/`
Counts: **0 Critical, 1 High, 5 Medium, 2 Low**. Runtime: not re-probed.

Ids F-01..F-07 are kept from the matching audit because `docs/issue-registry.json` references them
by id; F-08 is new this pass.

---

## F-01 - Arming a campaign with a past start day charges the retainer and silently skips elapsed steps

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/events.ts#arm_disaster_campaign`
  (`events.ts:243-345`), `src/farmbench/engine/events.ts#armDisasterCampaign`
  (`events.ts:689-737`), firing check at `events.ts:882`.
- **Why:** the campaign path validates only `1 <= startDay <= 365` (`events.ts:697-699`; tool
  `events.ts:251-264`); unlike the single-event path (`events.ts:266-273`) it never compares to the
  current day. The retainer (250,000c) is charged immediately, but steps already elapsed never fire
  because the Night pass requires `step.startDay === clock.day`. The agent pays for a partially or
  fully dead schedule with no warning or refund.
- **Exact fix:** in the campaign path require `startDay >= state.clock.day` (or `>`), and include the
  first still-future step day (or the skipped step kinds) in the error data. Apply the same check
  inside `armDisasterCampaign` so every caller shares it.
- **Positive regression scenario:** on day 50, arming `wind_hail_flood_replant` at day 10 is refused
  with `VALIDATION_ERROR` and cash is unchanged.
- **Negative regression scenario:** arming a future campaign still posts the retainer once and sets
  `runConfig.activeDisasterCampaign`.

---

## F-02 - No campaign is scheduled on the standard seeded year

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/events.ts:875` reading `state.runConfig?.activeDisasterCampaign`,
  which is only set by a run-config selection (`src/farmbench/engine/run-config.ts:290-292`) or the
  arming tool (`events.ts:689-737`); applied at `src/farmbench/engine/facade.ts:206-210`.
- **Why:** the persona "watches for the scheduled campaign", but a standard opening has none;
  `get_disaster_campaign` returns `active: false` all year unless the agent spends 250,000c arming
  one. The campaign tech tree is unreachable by default and the disaster-response edge is untested in
  default runs.
- **Exact fix:** add the campaign selection to the persona's run configuration (or a scenario
  preset), or make the opening run config arm a campaign for this persona by default.
- **Positive regression scenario:** a standard run for this persona shows an active campaign and its
  schedule on day 1.
- **Negative regression scenario:** runs without the selection keep `runConfig` unchanged and
  byte-identical behaviour.

---

## F-03 - Campaign step raw severity is stored but not used for loss pricing

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/events.ts` (raw severity stamped at `events.ts:904`, loss at
  `:938-943`) and `src/farmbench/engine/events-breadth.ts#eventMagnitude` (`:76-93`) /
  `#eventLossCents` (`:128-155`).
- **Why:** `eventMagnitude` now interpolates `rawSeverity` inside a band when supplied, but
  `eventLossCents` has no raw-severity parameter and the fire/incident loss call passes only the
  `severity` string, so two steps in the same band (e.g. 0.40 and 0.74, both `medium`) price
  identically. The authored per-step severity is effectively cosmetic.
- **Exact fix:** add an optional `rawSeverity` to `eventLossCents` and forward it to
  `eventMagnitude`, then pass `event.rawSeverity` at `events.ts:938-943` and on the incident loss
  path.
- **Positive regression scenario:** hail at 0.4 and hail at 0.74 produce different posted loss.
- **Negative regression scenario:** events without a raw severity keep the band midpoint.

---

## F-04 - The applied overlap factor is the first active event's, not the maximum

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/events.ts#compoundLossFactor` (`events.ts:1435-1449`, used by
  `agronomy.ts:1592`), `src/farmbench/engine/observe-views.ts:1692-1700`,
  `src/farmbench/engine/emergency-response.ts:627-637`; the tool recomputes at
  `src/farmbench/tools/registry/events.ts:231-233`.
- **Why:** the readers use `Array.find(...)` over active events and take the first stamped
  `compoundFactor`. Events are stamped at trigger time with the count then active, so the oldest
  active event usually has the smallest factor; with three overlapping hazards settlement may use
  1.25 while a later event carries 1.5. The tool recomputes from the current count, so it can
  disagree with settlement. The observation's `activeHazardCount` (`observe-views.ts:1697-1699`)
  also counts raw events plus incidents instead of the de-duplicated campaign count.
- **Exact fix:** use one shared helper that reduces active events with `Math.max(1, ...factors)`,
  or (better) recompute `compoundEventFactor(currentActiveHazardCount)` at read time in every
  reader; use the same de-duplicated count in `observe-views.ts`.
- **Positive regression scenario:** three overlapping hazards yield factor 1.5 regardless of array
  order, and observation, incident loss and the campaign tool all report the same value.
- **Negative regression scenario:** a single active event yields its stamped factor.

---

## F-05 - A late-armed schedule can run past day 365 with unreadable steps

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/weather-compound-disasters.ts#compoundDisasterSchedule`
  (`weather-compound-disasters.ts:215-245`) and `#activeCompoundDisasters` (`:248-259`).
- **Why:** `startDay` is bounded to 1..365 but `startDay + offsetDays + durationDays - 1` is not
  clamped or validated. `wind_hail_flood_replant` armed at day 360 schedules the replant step on
  days 364-366; day 366 never exists, so those steps can never be read or fired and the retainer
  buys nothing for them.
- **Exact fix:** at arm time reject `startDay + max(offsetDays + durationDays - 1) > 365` (or clamp
  end days and report the truncation in the arming response).
- **Positive regression scenario:** arming at day 360 is refused with the last step day in the
  error data.
- **Negative regression scenario:** an early campaign schedule is unchanged.

---

## F-06 - `applyReplantFieldCompletion` is reachable only through a caller-less alias

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion`
  (`water-operations.ts:813-828`) and `#replantFieldWorkOrderAlias` (`:830-846`).
- **Why:** the alias has no production caller (`tests/unit/wire-canonical-helpers.test.ts` is the
  only caller); the live replant paths are the incident playbook
  (`emergency-response.ts:216-252`) and the planting tool's `replant` flag. This is dead code that
  looks like a path.
- **Exact fix:** delete both functions (or wire the alias to a tool if a playbook-driven completion is
  wanted).
- **Positive regression scenario:** a search shows one live replant implementation per path.
- **Negative regression scenario:** playbook and planting replant behaviour is unchanged.

---

## F-07 - Replant consumes a seed lot regardless of crop and targets the first failed stand

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`
  (`replant_field`, `emergency-response.ts:216-252`).
- **Why:** the action finds the first failed stand globally (not the incident's field) and consumes
  any `seed-replant-*` lot with quantity > 0, so a corn replant lot can be spent on a failed soybean
  stand, or a field B incident can replant field A. It also replants even when no seed lot exists,
  making the paid `order_seed` step optional.
- **Exact fix:** bind the incident to a field and crop, match `lot.productId === 'seed-' + failedCropId`
  before consuming, and refuse with a code when no matching lot exists (or charge the seed cost
  inside the action).
- **Positive regression scenario:** a corn lot is not consumed by a soybean replant, and an incident
  for field B replants field B.
- **Negative regression scenario:** a matching lot is still consumed exactly once.

---

## F-08 - The compound-campaign reference lens is a machinery-condition proxy

- **Severity:** Medium
- **Evidence class:** committed-artifact
- **Location:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#machineLens`
  (`lifecycle-drivers-environmental.ts:544-558`), spec at `:883-889`, `SOUND`/`WORN` at `:771-772`;
  `docs/reference/scripted-year-baseline.json`.
- **Why:** the lens patches the first machine's condition and resale value (95/500k vs 25/150k) and never arms a campaign, triggers a hazard, opens an incident or touches a crop. The seam is named "machine condition + crop yield" but only the machine changes, and the spec is not marked `proxy: true`. The committed artifact records `deltaCents: 349952` for seed 3, which is the NAV of the resale difference.
- **Exact fix:** mark the spec `proxy: true` and rename the seam, or build a paired campaign lens (same seed/state; one arm arms `wind_hail_flood_replant` and responds through the playbooks, one arm leaves it unarmed) and record yield, incident losses, action costs and NAV.
- **Positive regression scenario:** the paired lens shows a non-zero NAV delta attributable to the campaign, and a contained-incident arm loses less than an ignored-incident arm on the same seed.
- **Negative regression scenario:** with the campaign unarmed both arms hash identically and the delta is 0.
