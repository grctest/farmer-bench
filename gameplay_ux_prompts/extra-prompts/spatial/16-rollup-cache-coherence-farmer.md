# Rollup-cache-coherence farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/16-rollup-cache-coherence-farmer.md`. Focus: the Guided Farm experience of never being shown yesterday's zone average as today's.

## Player fantasy

You change something in a zone and watch the farm notice: the zone mean recomputes, the field quality moves and the value line follows. The remembered average is a convenience, never an authority - and when it is out of date, the card says so instead of quietly showing the old number.

## Goals

- **See the state**: zone means, cache version and field quality are visible before the player acts.
- **Warm honestly**: a cached read misses once, then hits at the current version.
- **Invalidate on dirt**: a real tick after a cell change bumps the version and clears the old entries.
- **Re-read fresh**: the next read recomputes the changed zone instead of returning the stale value.
- **Flow upward**: the changed zone mean enters the acreage-weighted field rollup.
- **Reach NAV**: field quality reaches scoring so the change appears in NAV, not only in raw data.
- **Know the readers**: readers either use the cached entry point or are labelled as bypassing it.
- **Leave evidence**: a season report with pass, fail or unavailable for invalidation, freshness, field quality and NAV.

## Where it appears

- **Guided Farm:** zone quality cards with an "updated day" chip, the field quality gauge, the NAV line, the Stale badge and the Season report's Rollup cache evidence card.
- **Manual:** the field status read and the phase-end action.
- **AI cockpit:** the job view shows cache version, bump events and each read.

## Core loop

1. **Notice** the zone card values with a version chip and an updated-day label.
2. **Choose** an action that changes cells in a zone.
3. **Confirm** the action after its preview.
4. **See** the zone mean recompute, the version bump, and field quality and NAV update together.
5. **Plan** the next action from the refreshed numbers.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect a zone mean | Zone card | Zone | Mean, acres, version and last updated |
| Change cells in the zone | Field action | Action | A preview of the zone and field effect |
| Watch the version bump | Zone card | - | The version increments after the tick |
| Re-read the zone | Zone card > Refresh | - | The recomputed mean or a stale label |
| Compare field quality and NAV | Holdings | - | Both values with their deltas |
| Open Rollup cache evidence | Season report > Rollup cache evidence | Season | Pass, fail or unavailable per guarantee |

- **Control notes:** the zone is a picker over the field's zones, never a typed zone id; Refresh names the version it is reading from in its label.
- **Bounds and defaults:** values use one fixed decimal format with units, the version is a plain integer, and the stale chip carries the day of the last settled value.

## Screens and panels

- **Zone card:** mean, acres, version chip and last-updated day.
- **Stale badge:** "Updating..." or "Stale - last updated Day 88"; a stale value is never styled as current.
- **Cache stats drawer:** version, hits, misses and entry count.
- **Field quality gauge and NAV line:** shown together so one moving without the other is obvious.
- **Bypass note:** "This reader uses the direct aggregate; the cached reader is ..." when a reader skips the cache.
- **Evidence card:** invalidation, freshness, weighted field quality, NAV and bypass rows.

## Feedback and consequences

- **Before commitment:** "This harvest changes Zone B; its mean will recompute."
- **After commitment:** "Zone B 64.2 (was 71.0). Cache v13. Field quality -0.6. NAV -$420."
- **Warnings:** "Showing the last settled value from Day 88; the new day has not closed."
- **Never hide:** a stale value or a version mismatch between the card and the cache stats.
- **Deal before commitment:** the action preview names the zone, the direction of the mean change and the field-quality and NAV consequences before the player commits.
- **Receipt in place:** the zone card keeps "Zone B 64.2 (was 71.0) - cache v13 - field quality -0.6 - NAV -$420" after the action, with the stale badge cleared, instead of a toast.

## Progression and unlocks

- **New player:** quality updates daily, automatically.
- **Mid game:** the version chip and updated-day label.
- **Later:** cache statistics and the evidence card.

## Failure and recovery

- "The zone mean is stale." -> show the stale badge and recompute.
- "The cache did not invalidate after a change." -> file a finding and show the direct aggregate, labelled.
- "NAV did not update with field quality." -> show both values and file a finding.
- "This reader bypasses the cache." -> label it so the numbers can still be trusted.

## Workers and automation

Crew work changes cells, and the receipt shows the zone mean recomputing. Automation may batch work, but it never batches past an invalidation: each dirty tick bumps the version before the next mean is read.

## Accessibility and comfort

- Version numbers are plain integers, and stale uses an icon plus a word.
- Values carry units and a stable decimal format.
- Keyboard moves through zones and the refresh action.
- Reduced motion skips the count-up and shows the settled value.
- "Cache" is explained as "a remembered average" on first use.
- 360 px: zone cards stack and the version chip and updated-day label wrap under the mean instead of forcing a wide row.
- Axe: the Stale badge is icon plus word and is part of the card's accessible name; under reduced motion the settled value is announced once, without a count-up.

## Player mental model and learnability

- **Prerequisites:** the student knows an average can be remembered and go out of date.
- **Likely misconception:** "The number on the card is always live." The version chip and stale badge correct it.
- **First success:** seeing a zone mean change after a day closes.
- **Teaching order:** zone card, version, stale badge, field quality, NAV.
- **Safe practice:** a practice season; nothing about the cache is destructive.

## Usability risks

- **A stale mean is shown as current** - prevention: the stale badge with its date; recovery: recompute.
- **The player blames the crop for an old number** - prevention: the updated-day chip; recovery: refresh.
- **Trust risk: field quality updates but NAV does not** - prevention: the two are shown together; recovery: file a finding.
- **A cache hit hides a change** - prevention: a version bump on every dirty tick; recovery: label the direct aggregate.
- **A stale mean styled as current** - prevention: the stale chip keeps its date until a recompute lands; recovery: Refresh re-reads and clears it.
- **A disabled Refresh with no reason** - prevention: while a tick is in flight the button reads "Refreshing..." instead of going silently disabled; recovery: the version chip shows when it last changed.

## Emotional experience and pacing

- **Before:** trust in the zone card.
- **During:** watching the number update.
- **After:** confidence when quality and NAV move together.
- **Peak and ending:** the stale badge clearing with a new value is the peak; the ending is a farm ledger that matches the map. Remove doubt about old numbers.

## Juice and feedback moments

- **Version bumps** (level 1): the chip increments; reduced motion: static; sound: none.
- **Zone mean recomputes** (level 2): the number counts to the settled value; reduced motion: final value; sound: a soft tick.
- **NAV updates** (level 2): the ledger line settles; reduced motion: static; sound: a coin, opt-in.
- **Coherence milestone** (level 3): a full-day seal when every zone matches; reduced motion: static; sound: a quiet chime.

## Open questions

- Should cache statistics be visible to students at all?
- How long may a stale value stay visible before it must be hidden?
- Is a version number meaningful without an explainer?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every dirty tick bumps the version and clears the affected entries.
- [ ] A re-read after a change shows the recomputed mean, not the stale one.
- [ ] The zone card shows when its value was last updated.
- [ ] Field quality is acreage-weighted and NAV reflects the change.
- [ ] A reader that bypasses the cache is labelled.
- [ ] Evidence rows are pass, fail or unavailable.
- [ ] The zone card shows the mean with a unit, the version as a plain integer and the last-updated day; no raw zone id is used as the label.
- [ ] A stale value is never styled as current and always carries its date.
- [ ] The post-action receipt keeps the recomputed mean, version, field-quality delta and NAV delta in place.
- [ ] At 360 px there is no horizontal overflow, and axe is clean with the cache stats drawer open.
- [ ] A test names the behaviour: change a cell, assert the version bumps and the next read is not the old mean.

## Core dependencies (out of scope)

- Cache invalidation, the zone rollup and NAV scoring are engine-owned.
- The cache key and versioning are engine-owned.
- The UI displays cache statistics; it never computes the mean itself.
