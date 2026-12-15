# Beneficial insects - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/61-beneficial-insects-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pest desk publishes a release board, a beneficial planner with targets, cost, persistence and a cap, a wasp-versus-lacewing comparison and a spray/release/wait compare, but there is no spray-conflict warning, no persistence timeline, no season comparison, no crop fit, and the release dialog stages neither the guild match nor the suppression factor or expiry.

## What the prompt asks for

- A Pest desk Beneficials tab with a field card of active releases: target guild, efficacy, days remaining and a re-release verb when the window is short.
- A beneficial catalogue with target pests, efficacy, cost, persistence, crop or cover fit and a one-line trade-off per species.
- A release dialog that names the match ("targets the pest on this field"), cost, expected suppression, expiry date and any active spray conflict, with pickers and non-matching species listed with reasons.
- A persistence timeline per release, with start, expiry and the pest pressure line underneath, so overlap and gaps are visible.
- A spray-conflict warning that names the product, the release it would end, and the trade-off before the spray is confirmed.
- A greenhouse bench for under-cover releases with their count and expiry, or an honest "not tracked" state.
- A season comparison of timely, mistimed, repeated and omitted releases on yield, cash and NAV.
- Honest framing: suppression is a factor under current pressure, never a guarantee; a field with no release is deliberately neutral; non-target guilds are not shown as suppressed.
- A receipt in the dialog (species, field, cost, factor, expiry date) and a "release another" next step.
- Keyboard path, icon-plus-word for guild/efficacy/expiry, units, a timeline text summary, reduced motion, 8th-grade copy and 360 px stacking.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Beneficials tab with active-release badges and persistence bars | partial | partial | no | A "Beneficial releases" card lists releases with status, duration, expiry and targets (`pest-desk.tsx:640-717`); no persistence bar and no field-card badges. |
| Catalogue with targets, efficacy, cost, persistence, crop fit, trade-off | partial | partial | no | `beneficialCatalogue` reads targets, efficacy, cost and persistence (`pest-plan.ts:821-877`); crop fit and a trade-off line are absent. Rendered as planner rows (`pest-desk.tsx:735-780`). |
| Release dialog with match check, cost, suppression, expiry, spray conflict | partial | partial | no | The release action is `release_beneficials` (`action-catalog.ts:1012-1021`); the generic dialog shows target and form fields (`action-dialog.tsx:542-597`). No match sentence, suppression factor, expiry or conflict. |
| Release in the open with field and beneficial pickers | yes | yes | no | Target select plus `beneficialId` input (`action-catalog.ts:1012-1021`, `action-fields.ts:331`). |
| Release under cover with its own count and effect | partial | partial | no | The greenhouse board prints a releases count (`field-desk.tsx:406-416`); `manage_greenhouse` is a raw action with no under-cover release detail. |
| Scout for a fresher count | yes | yes | no | Scout actions appear on the Pest desk and in the crop-protection readouts (`pest-desk.tsx:1452-1454`). |
| Spray-conflict warning before spraying | no | no | no | No conflict projection exists; the nearest surface is the side-by-side spray/release/wait compare (`pest-desk.tsx:1565-1592`, `pest-plan.ts:1374-1440`). |
| Persistence timeline with pressure line | no | no | no | Expiry is a number on a row (`pest-desk.tsx:673-680`) and a 7-day expiring note (`700-717`); no timeline. |
| Season comparison (timely, mistimed, repeated, omitted) | no | no | no | The only comparison is a text note between two species (`pest-desk.tsx:781-786`, `pest-plan.ts:929-967`). |
| Cap and blocked state | partial | partial | no | Released-of-cap badge (`pest-desk.tsx:645-653`, `722-733`) and a cap-reached sentence (`776-780`); the release control's disabled reason is a tooltip. |
| Honest factor, neutral no-release, non-target untouched | partial | partial | no | The compare note prices each option (`pest-plan.ts:1374-1440`); the release path is never labelled a factor-under-pressure, and non-target guilds have no display. |
| Unpublished persistence shows "not tracked", never zero | no | no | no | The catalogue fills persistence with 0 when it is absent (`pest-plan.ts:862`), which reads as expired. |
| Receipt with species, field, cost, factor, expiry | partial | partial | no | Generic receipt with money lines and a seal (`action-dialog.tsx:883-980`); no release-specific lines. |
| Empty state, teaching, accessibility | partial | partial | no | Mode badge (`pest-desk.tsx:1477`), beneficial glossary (`glossary.ts:292-298`), duplicate-release message (`language.ts:51`); the empty state is "No beneficial release records reported" (`pest-desk.tsx:655-658`). |

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

## Gaps

- The release surface is a ledger, not a field card: no always-visible badge per field with guild, efficacy, days remaining and a re-release verb (`pest-desk.tsx:640-717`).
- Persistence is a row value, never a timeline, so overlap and gaps between releases cannot be seen.
- Spraying never names the release it would end; the compare view sits in a different tab and does not carry the specific product (`pest-desk.tsx:1565-1592`).
- The season comparison of timely, mistimed, repeated and omitted releases does not exist.
- The catalogue lacks crop or cover fit and a trade-off line, and it silently reports 0 persistence when the engine publishes none (`pest-plan.ts:862`).
- The release dialog stages no match check, no suppression factor, no expiry date and no conflict line, so Confirm can reveal a new consequence.
- Greenhouse releases are a bare count on the greenhouse board (`field-desk.tsx:413-415`).
- The empty state teaches nothing; the first action (scout) is not named (`pest-desk.tsx:655-658`).
- Non-target guilds and the deliberately neutral no-release field have no representation.

## Proposed UX

- **Beneficials tab** on the Pest desk: a field selector, then an always-visible field beneficial card, the catalogue, the persistence timeline and the season comparison.
- **Field beneficial card:** one badge per active release - species icon, target guild, efficacy word, days remaining, and a "re-release" verb when the window is short. Expired releases read "expired" at the engine date, not "0 days".
- **Catalogue:** one card per species with target pests as chips, efficacy, cost/ac, persistence, crop or cover fit and a one-line trade-off. Non-matching species stay listed with the reason ("targets aphids, not the thrips on this field") rather than disappearing.
- **Release dialog:** field and beneficial pickers, the match sentence ("targets the pest on this field"), cost, expected suppression as a factor under current pressure, expiry date, and any active spray conflict. Confirm introduces no new number; the receipt keeps species, field, cost, factor and expiry, with "release another".
- **Persistence timeline:** a strip per release with start and expiry, the pest pressure line underneath, and gaps highlighted; a text summary and a table view.
- **Spray-conflict warning:** in the spray dialog, the product, the release it would end and the trade-off in one sentence, with postpone or confirm-the-trade-off.
- **Greenhouse bench:** under-cover releases with their count and expiry, or an honest "not tracked" state with the manual alternative.
- **Season comparison:** four columns - timely, mistimed, repeated, omitted - with yield, cash and NAV, labelled with what each column means.
- **Empty state:** "No releases yet. Scout a field, then the catalog shows which beneficial targets its pest."
- **Primary flow:** scout -> read pressure -> match a species -> release preview -> Confirm -> badge and timeline -> re-release before expiry or spray with a named conflict.

## Data and server needs

- Per-release guild, efficacy, remaining persistence, expiry date and status from the field observation, not inferred in the UI.
- A spray-conflict projection: for a product and field, the active releases it would end and the trade-off values.
- Season comparison attribution: releases classified timely, mistimed, repeated or omitted, with yield, cash and NAV deltas.
- Greenhouse release count, expiry and effect per house, or an explicit not-tracked flag.
- Crop or cover fit on each beneficial profile, and a null persistence that the UI can render as "not tracked" rather than 0.
- A suppression factor under current pressure, with its basis, for the release preview.

## Accessibility

- Full keyboard path: map -> Pest desk -> Beneficials tab -> catalogue -> release dialog -> Confirm; focus trapped and restored (`action-dialog.tsx:137`, `216-235`).
- Guild, efficacy and expiry carry an icon and a word, never colour alone.
- Units always: days, %, $, pest counts, with tabular figures for money.
- The persistence timeline has a text summary and a table view.
- Reduced motion removes the badge pop; the settled factor remains. Sound is opt-in.
- 8th-grade copy; guild, persistence and suppression are explained on first use.
- At 360 px the catalogue and release dialog stack one beneficial per card with no horizontal scroll, and the release and cancel buttons meet 44 px.
- Axe serious/critical clean on the Pest desk and the release dialog; the release badge reads "lacewing active, targets aphids, 6 days remaining", matching the visible badge.

## Player mental model and learnability

- **Prerequisites:** some insects eat pests, living things have a lifespan, and sprays can kill helpful insects.
- **Likely misconception:** one release is a permanent fix, and more releases are always better. The persistence timeline and season comparison must show the window and the diminishing return.
- **First success:** releasing a matched beneficial and watching pressure fall without a spray.
- **Teaching order:** identify the pest -> match the guild -> release -> watch persistence -> respect the spray conflict -> handle the greenhouse.
- **Safe practice:** practice mode with one field; a release is a purchase but not irreversible, and a spray can be postponed before it is committed.

## Usability risks

- **A release is bought for the wrong guild** - prevention: the dialog names the pest it targets and the catalogue marks non-matches with reasons; recovery: the field card shows the mismatch before expiry.
- **An expired release is believed active** - prevention: the badge counts days remaining and turns to "expired" at the engine date; recovery: the timeline shows the gap.
- **A spray silently kills the release** - prevention: the spray dialog names the release it would end; recovery: postpone or confirm knowingly.
- **Trust risk - the suppression number is read as a guarantee** - prevention: label it a factor from the current release and pressure, with its basis, not a promise; recovery: the season comparison shows the outcomes.
- **A disabled Release with no visible reason** - prevention: when cash, a mismatched guild or a full shelter blocks it, the reason is written on the control; recovery: the catalogue filters to matching species in one tap.
- **A missing persistence value is read as expired** - prevention: "persistence not tracked" rather than 0 days; recovery: the greenhouse card's honest unavailable state.

## Emotional experience and pacing

- **Before:** curiosity and a little hope - the field is an ecosystem, not a factory.
- **During:** the satisfaction of matching hunter to pest and timing the window.
- **After:** pride when suppression holds; a small loss when a spray or expiry ends it.
- **Peak and ending:** the peak is a saved crop with the sprayer parked; the ending is the season comparison with a mostly spray-free line. Remove the feeling that a release is fire-and-forget.

## Juice and feedback moments

- **Release settles** (level 2): the beneficial badge lands on the field and the persistence bar starts; reduced motion: static badge; sound: a soft wing flutter, opt-in.
- **Suppression updates** (level 1): the pest pressure marker steps down with the new factor in text; reduced motion: static marker; sound: none.
- **Spray conflict** (level 2): the warning card names the release and the product together; reduced motion: static card; sound: one low note, opt-in.
- **Season comparison** (level 3): the four release strategies settle in order; reduced motion: final columns; sound: a quiet field hum, opt-in.

## Open questions

- Should beneficials live on the Pest desk or get their own desk once the player owns several?
- How visible should individual insects be - a badge, a count, or a small animated swarm?
- Does the greenhouse need a separate persistence model, or is "under cover" just a modifier?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The catalogue shows target pests, efficacy, cost, persistence and crop fit before a purchase.
- [ ] An active release shows its guild, factor and days remaining, and expires visibly.
- [ ] A spray that would end a release warns before confirmation.
- [ ] A field with no release shows a neutral factor rather than a hidden penalty.
- [ ] Non-target guilds are not shown as suppressed.
- [ ] The greenhouse release shows its own count and effect, or an honest unavailable state.
- [ ] The season comparison shows timely, mistimed, repeated and omitted releases on the same axes.
- [ ] Field and beneficial are pickers, and a non-matching species is listed with its reason.
- [ ] The release receipt - species, field, cost, factor, expiry - stays until dismissed.
- [ ] Suppression is labelled a factor under current pressure, not a guarantee.
- [ ] An unpublished persistence shows "not tracked", never zero days.
- [ ] At 360 px the catalogue and release dialog have no horizontal overflow, and axe reports no serious or critical violation.

## Core dependencies (out of scope)

- Beneficial profiles, suppression math, persistence and greenhouse climate effects are engine models; the UI displays their outputs.
- Pest pressure, crop quality, yield and harvest settlement are engine authority.
- Spray expiry of releases, label checks, REI and drift rules are engine rules.
- If the engine does not publish a greenhouse decay or a per-guild factor, the UI shows an honest unavailable state instead of estimating one.
