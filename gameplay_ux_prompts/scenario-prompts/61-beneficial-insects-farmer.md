# Beneficial-insects farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/61-beneficial-insects-farmer.md`. Focus: the Guided Farm experience of buying, releasing and keeping living pest control over a full season.

## Player fantasy

Your workforce is alive. You are not a sprayer - you are a matchmaker: you read which pest is in the field, choose the beneficial that hunts it, and time the release so the guild is hungry when the pest arrives. The quiet thrill is a field that stays clean with the sprayer parked, and the small grief is a spray that wipes out your allies.

## Goals

- **Read the field**: target pest guilds, current pressure, active releases and the persistence left on each one.
- **Compare before buying**: target pests, efficacy, cost, persistence and species or crop fit for every beneficial.
- **Release on time**: buy the release inside its useful window, under cover or in the open, and see the cash post.
- **Keep them alive**: watch persistence decay and know which sprays would end a release.
- **Measure suppression**: see non-target guilds stay untouched and fields without releases stay neutral.
- **Learn the economics**: compare timely, mistimed, repeated and omitted releases through yield, cash and NAV.

## Where it appears

- **Guided Farm:** a Pest desk with a Beneficials tab; a field card with active-release badges and persistence bars; a beneficial catalog; a release dialog; a spray-conflict warning; a greenhouse bench card for under-cover releases; a season comparison; suggestion cards and journal/inbox lines.
- **Manual:** the field-work and greenhouse tool group with entity pickers and schema-driven forms - brief here.
- **AI cockpit:** a release view of purchase calls, suppression deltas and rejected release codes - brief here.

## Core loop

1. **Notice** the field card: pest pressure, the guild present, active releases with days remaining, and the next enabling action.
2. **Choose** a beneficial from the catalog, or wait, or scout for a sharper count.
3. **Confirm** in a dialog that names cost, target match, expected suppression, persistence, and any spray that would cancel it.
4. **See** the release appear on the field, cash post, suppression settle, and the expiry date tick down.
5. **Plan** a re-release before the window closes, or a spray only after the release has done its work.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read pressure | Pest desk > Field | Field | Pest guilds, pressure band, active releases and persistence remaining |
| Browse profiles | Pest desk > Beneficials > Catalog | - | Target pests, efficacy, cost, persistence and crop fit per beneficial |
| Release in the open | Pest desk > Beneficials > Release | Field, beneficial | An active release with a dated window and a cash posting |
| Release under cover | Greenhouse bench > Beneficials | House, beneficial | A greenhouse release with its own count and effect |
| Scout for a count | Pest desk > Field > Scout | Field | A fresher pest record that sharpens the match decision |
| Check spray conflict | Pest desk > Spray | Field, product | A warning when the spray would expire an active release |
| Compare releases | Season desk > Beneficials comparison | Season | Timely, mistimed, repeated and omitted releases in yield, cash and NAV |
| Review a release | Release dialog > Review | Field, beneficial | Reads back the guild match ("targets the pest on this field"), cost, expected suppression factor, persistence and expiry date, and any active spray conflict; the beneficial and field are pickers, and a non-matching species stays listed with its reason rather than disappearing |

## Screens and panels

- **Field beneficial card (always visible):** active releases with target guild, efficacy, days remaining, and a "re-release" verb when the window is short.
- **Beneficial catalog:** one card per species with target pests, efficacy, cost, persistence, crop or cover fit, and a one-line trade-off.
- **Release dialog:** the match check ("this targets the pest on this field"), cost, expected suppression, expiry date, and any active spray conflict.
- **Persistence timeline:** a strip per release with start, expiry and the pest pressure line underneath, so overlap and gaps are visible.
- **Spray-conflict warning:** the product, the release it would end, and the trade-off in one sentence before the spray is confirmed.
- **Greenhouse bench:** under-cover releases with their count and expiry, or an honest "not tracked" state if the engine does not publish a decay.
- **Season comparison:** four columns - timely, mistimed, repeated, omitted - with yield, cash and NAV.
- **Empty state:** "No releases yet. Scout a field, then the catalog shows which beneficial targets its pest."

## Feedback and consequences

- **Before commitment:** cost, target match, expected suppression, persistence length, expiry date, and which sprays would cancel the release.
- **After commitment:** cash posts, the release badge appears, suppression settles to the engine factor, and the expiry is on the calendar.
- **Warnings:** a mismatched guild, a release that would expire during a heavy pressure week, an active spray that would end it, and winter or year rollover.
- **Never hide:** that suppression is a factor with an efficacy window rather than a permanent cure, that a spray kills the release, or that a field with no release is deliberately neutral.
- **Receipt in the dialog:** after the purchase, the dialog keeps the release receipt - species, field, cost, suppression factor, expiry date - until dismissed, with "release another" and the spray-conflict line if a spray is scheduled; expiry is a date, not a countdown alone.
- **The deal before the commitment:** cost, target match, expected suppression and the expiry date sit above Confirm; suppression is labelled a factor under current pressure, not a promise.

## Progression and unlocks

- **New player:** one field, one pest, one catalog entry; "Scout the pest" -> "Match a beneficial" -> "Release".
- **Mid game:** multiple guilds, persistence planning, spray-conflict decisions, greenhouse releases.
- **Later:** a spray-free programme across fields, a season comparison, and release planning across a year boundary.

## Failure and recovery

- "This beneficial does not target the pest on this field." -> The catalog filters to matching species.
- "This release would expire in 2 days with pressure still high." -> Wait, scout, or choose a longer-persistence species.
- "This spray would end your active release." -> Postpone the spray or confirm the trade-off knowingly.
- "The greenhouse release count is not available for this house." -> Show an honest unavailable state and the manual alternative.
- Every rejection stays in the journal with a plain code and the next valid action.

## Workers and automation

- A release is a work order with an applicator and hours; the crew panel shows who is free and what waits.
- Under cover, the greenhouse bench shows the release and its care; the player can always release by hand.
- Reminders for expiry appear as chores; there is no auto-release and no hidden re-purchase.

## Accessibility and comfort

- Full keyboard path: map -> Pest desk -> Beneficials tab -> catalog -> release dialog -> confirm; focus is trapped and restored.
- Guild, efficacy and expiry carry an icon and a word, never color alone.
- Units always: days, %, $ and pest counts; tabular figures for money.
- The persistence timeline has a text summary and a table view.
- Reduced motion removes the badge pop; the settled factor remains. Sound is opt-in.
- 8th-grade copy; "guild", "persistence" and "suppression" are explained on first use.
- At 360 px the catalog and release dialog stack one beneficial per card with no horizontal scroll, and the release and cancel buttons meet 44 px.
- Axe serious/critical clean on the Pest desk and the release dialog; the release badge's accessible name reads "lacewing active, targets aphids, 6 days remaining", matching the visible badge.

## Player mental model and learnability

- **Prerequisites:** the student knows some insects eat pests, that living things have a lifespan, and that sprays can kill helpful insects.
- **Likely misconception:** that one release is a permanent fix, and that more releases are always better. The persistence timeline and the season comparison must show the window and the diminishing return.
- **First success:** releasing a matched beneficial and watching pressure fall without a spray.
- **Teaching order:** identify the pest -> match the guild -> release -> watch persistence -> respect the spray conflict -> handle the greenhouse.
- **Safe practice:** practice mode with one field; a release is a purchase but not irreversible; a spray can be postponed before it is committed.

## Usability risks

- **A release is bought for the wrong guild** - prevention: the dialog names the pest it targets and the catalog hides non-matches; recovery: the field card shows the mismatch before expiry.
- **An expired release is believed active** - prevention: the badge counts days remaining and turns to "expired" at the engine date; recovery: the timeline shows the gap.
- **A spray silently kills the release** - prevention: the spray dialog names the release it would end; recovery: postpone or confirm.
- **The suppression number is read as a guarantee** - prevention: label it a factor from the current release and pressure, not a promise; recovery: the season comparison shows the outcomes.
- **A disabled Release with no visible reason** - prevention: when cash, a mismatched guild or a full shelter blocks a release, the reason is written on the control; recovery: the catalog filters to matching species in one tap.
- **A missing persistence value read as expired** - prevention: if the engine has not published a decay, the badge says "persistence not tracked" rather than 0 days; recovery: the greenhouse card's honest unavailable state.

## Emotional experience and pacing

- **Before:** curiosity and a little hope - the field is an ecosystem, not a factory.
- **During:** the satisfaction of matching hunter to pest and timing the window.
- **After:** pride when suppression holds; a small loss when a spray or expiry ends it.
- **Peak and ending:** the peak is a saved crop with the sprayer parked; the ending is the season comparison with a mostly spray-free line. Remove the feeling that a release is a fire-and-forget purchase.

## Juice and feedback moments

- **Release settles** (level 2): the beneficial badge lands on the field and the persistence bar starts; reduced motion: static badge; sound: a soft wing flutter, opt-in.
- **Suppression updates** (level 1): the pest pressure marker steps down with the new factor in text; reduced motion: static marker; sound: none.
- **Spray conflict** (level 2): the warning card names the release and the product together; reduced motion: static card; sound: one low note, opt-in.
- **Season comparison** (level 3): the four release strategies settle in order; reduced motion: final columns; sound: a quiet field hum, opt-in.

## Open questions

- Should beneficials live on the pest desk or get their own desk once the player owns several?
- How visible should individual insects be - a badge, a count, or a small animated swarm?
- Does the greenhouse need a separate persistence model, or is "under cover" just a modifier?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The catalog shows target pests, efficacy, cost, persistence and crop fit before a purchase.
- [ ] An active release shows its guild, factor and days remaining, and expires visibly.
- [ ] A spray that would end a release warns before confirmation.
- [ ] A field with no release shows a neutral factor rather than a hidden penalty.
- [ ] Non-target guilds are not shown as suppressed.
- [ ] The greenhouse release shows its own count and effect, or an honest unavailable state.
- [ ] The season comparison shows timely, mistimed, repeated and omitted releases on the same axes.
- [ ] The release dialog uses pickers for field and beneficial, and a non-matching species is listed with its reason, never silently hidden.
- [ ] The release receipt - species, field, cost, factor, expiry - stays in the dialog until dismissed.
- [ ] Suppression is labelled a factor under current pressure, not a guarantee.
- [ ] An unpublished persistence shows "not tracked", never zero days.
- [ ] At 360 px the catalog and release dialog have no horizontal overflow, and axe reports no serious or critical violation.

## Core dependencies (out of scope)

- Beneficial profiles, suppression math, persistence and greenhouse climate effects are engine models; the UI displays their outputs.
- Pest pressure, crop quality, yield and harvest settlement are engine authority.
- Spray expiry of releases, label checks, REI and drift rules are engine rules.
- If the engine does not publish a greenhouse decay or a per-guild factor, the UI shows an honest unavailable state instead of estimating one.
