# Beneficial insects - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/61-beneficial-insects-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pest desk now has a real Beneficials story: active releases with expiry day, cost, targets and a "releases capped" state, a warning for releases expiring within seven days, a "Plan a release" panel showing efficacy/cost/persistence and covered targets, and a comparison note (`src/_astro/src/components/game/pest-desk.tsx:644-791`). The server publishes full profiles and a settled `suppression` plus `daysRemaining` per release (`src/_elysia/app/src/protocol.ts:3162-3190`), and the tutorial teaches "scout a pest / release a beneficial" (`game/tutorial.ts:148-159`). What is missing is the *player-facing decision and care* layer: no per-species catalog cards with crop fit in the game surface, no release dialog with a read-only match check and pickers, no spray-conflict warning that names the release a spray would end, no greenhouse bench, no persistence timeline, no four-column season comparison UI, and no persistent receipt. The strongest new finding is that the data for a suppression/persistence timeline already exists server-side but the card shows only cost, targets and expiry.

## What the prompt asks for

- A Pest desk with a Beneficials tab, a field card with active-release badges and persistence bars, a beneficial catalog, a release dialog, a spray-conflict warning, a greenhouse bench card and a season comparison.
- Read target pest guilds, current pressure, active releases and persistence remaining.
- Compare beneficials on target pests, efficacy, cost, persistence and species/crop fit, with non-matching species listed with a reason, never silently hidden.
- Buy and release inside the useful window, in the open or under cover, with cash posting; see the expiry date on the calendar.
- Watch persistence decay and know which sprays would end a release; measure non-target guilds staying untouched and fields with no release staying neutral.
- Compare timely, mistimed, repeated and omitted releases through yield, cash and NAV.
- A release dialog whose "deal" names cost, target match, expected suppression (labelled a factor under current pressure), persistence and expiry before Confirm, with a receipt that persists.
- Keyboard path, icon+word guild/efficacy/expiry, tabular units, text view for the persistence timeline, reduced motion, opt-in sound, first-use terms, 360 px stacked catalog/dialog and axe-clean surfaces.

## Current UX support

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field card with active releases + expiry | yes | partial | no | Beneficial releases card shows id, status, days, expiry day, targets and cost (`pest-desk.tsx:644-703`). |
| Persistence bar / decay shown | no | no | no | Server publishes `daysRemaining` and `suppression` (`protocol.ts:3187-3188`); the card prints only `durationDays`/`expiresDay` text (`pest-desk.tsx:677-684`). |
| Beneficial catalog with target/efficacy/cost/persistence | partial | partial | no | "Plan a release" rows show efficacy, $/ac, persistence days and target chips (`pest-desk.tsx:722-784`); no standalone catalog cards or crop fit. |
| Non-matching species listed with a reason | no | no | no | No match filter/reason surface; covered targets are shown as chips (`pest-desk.tsx:759-776`). |
| Release dialog with field/beneficial pickers | partial | yes | no | `release-beneficial` action with `beneficialId` picker (`entity-options.ts:234-236`) via generic `action-dialog.tsx`. |
| Expected suppression labelled a factor, not a guarantee | partial | partial | no | Server `suppression` exists (`protocol.ts:3188`); triage wizard shows a Beneficial column beside Spray (`pest-triage-wizard.tsx:277-278`) but no factor label in the release deal. |
| Spray-conflict warning naming the release | no | no | no | No cross-check between a scheduled spray and an active release; triage shows them side by side only. |
| Expiring-soon warning | yes | yes | no | "Expiring within 7 days ... Re-release only while the pest is still present" (`pest-desk.tsx:704-721`). |
| Active-release cap / blocked reason | yes | partial | no | "N of cap releases", cap-reached text and a plan-blocked message (`pest-desk.tsx:649-657`, `726-737`, `777-782`). |
| Greenhouse / under-cover releases | partial | no | no | Greenhouse houses show `beneficialReleases` count (`field-desk.tsx:414-415`); no bench card, count/effect or honest "not tracked" state. |
| Non-target guilds neutral / no-release neutral | no | no | no | No per-guild suppression display; target chips only. |
| Season comparison timely/mistimed/repeated/omitted | partial | no | no | `beneficialComparison()` produces a note (`pest-plan.ts:939`, `pest-desk.tsx:785-789`); no four-column UI with yield/cash/NAV. |
| Persistent release receipt | no | no | no | Generic receipt stage keeps call lines (`action-dialog.tsx:1043-1083`), not species/field/cost/factor/expiry. |
| Glossary / tutorial | yes | partial | no | `beneficial` glossary entry (`glossary.ts:293-299`); tutorial steps for scout/release (`tutorial.ts:148-159`). |

## Gaps

- **No persistence timeline.** The server publishes `daysRemaining` and `suppression` (`protocol.ts:3187-3188`) but the card shows only an expiry day, so overlap, gaps and decay are invisible - the exact mechanism the prompt needs to correct "one release is a permanent fix."
- **No catalog cards with crop/cover fit.** "Plan a release" lists efficacy, cost and persistence (`pest-desk.tsx:744-758`) but not species/crop fit or a one-line trade-off, and non-matching species are not shown with a reason.
- **No release dialog of its own.** The generic form opens via `entity-options.ts:234-236`; there is no read-only match check ("this targets the pest on this field"), no factor label on suppression, and no persistent receipt.
- **No spray-conflict check.** The triage wizard lists Spray and Beneficial values side by side (`pest-triage-wizard.tsx:277-278`) but never states that a given spray would end an active release; the prompt's central small grief is absent.
- **Greenhouse is a count, not a bench.** Houses show `beneficialReleases` (`field-desk.tsx:414-415`) with no count/expiry or honest "not tracked" state.
- **Season comparison is a note.** `beneficialComparison()` yields a note line (`pest-desk.tsx:785-789`) rather than four columns on shared axes.
- **No non-target neutrality display** and no "field with no release is neutral" line.
- **First-use vocabulary is partial.** `guild`, `persistence` and `suppression` are not glossary entries; only `beneficial` is (`glossary.ts:293-299`).

## Proposed UX

- **One Pest desk with a Beneficials tab** containing: an always-visible field beneficial card, a catalog, a release dialog, a persistence timeline, a spray-conflict card, a greenhouse bench and a season comparison. Reuse Card/Tabs/Badge/table and the existing release action and picker; no new global navigation.
- **Field beneficial card:** one active badge per release with guild name, efficacy, days remaining and a "re-release" verb when the window is short (`pest-desk.tsx:704-721`); add a persistence bar sourced from `protocol.ts:3187-3188` and a text line "suppression factor X under current pressure", never a guarantee.
- **Catalog:** one card per species with target pests, efficacy, cost, persistence, crop/cover fit and a one-line trade-off. Non-matching species stay listed, greyed, with "does not target this field's pest" rather than disappearing; relief from cap/max-active is already modelled (`pest-desk.tsx:649-657`).
- **Release dialog (reuse `action-dialog.tsx`):** field and beneficial pickers (`entity-options.ts:234-236`), a read-only match check, and a "The deal" block (`action-dialog.tsx:753-784`) with cost, expected suppression labelled a factor, persistence and an **expiry date** (not just a countdown). Above Confirm; a cash or cap block writes its reason on the control (`action-dialog.tsx:846-858`). After Confirm keep the receipt - species, field, cost, factor, expiry - until dismissed, with "release another" and any spray-conflict line as next steps.
- **Persistence timeline:** a strip per release from start to expiry with the pest-pressure line beneath, so overlap and gaps are visible; provide a text summary and table view. Render from `BeneficialReleaseView.daysRemaining` and `suppression`; no new engine value.
- **Spray-conflict card:** before a spray is confirmed, name the product, the release it would end and the trade-off in one sentence; reuse the reagent/action preview in `action-dialog.tsx:753-784`. Record the choice in the journal.
- **Greenhouse bench:** show under-cover releases with their count and expiry; if the engine publishes no decay, show "persistence not tracked" with the manual-release alternative - the same honesty pattern used at `pest-desk.tsx:1009-1013` for controls.
- **Season comparison:** four columns - timely, mistimed, repeated, omitted - with yield, cash and NAV, reusing the season recap component; keep `beneficialComparison()`'s note as the explanatory line.
- **Primary flow:** field pressure → match guild → release → watch persistence → respect the spray conflict → greenhouse → comparison. Stage reminders as chores through the plan tray (`plan-tray.tsx`); no auto-release.

## Data and server needs

- A per-guild pressure and suppression projection so non-target guilds and no-release fields can be shown neutral; current `BeneficialReleaseView` has only target ids and one `suppression` number (`protocol.ts:3182-3190`).
- Crop/cover fit on `BeneficialProfileView` (currently id, name, targets, efficacy, cost, persistence only, `protocol.ts:3163-3170`) to power catalog cards and match reasons.
- A spray-conflict check: which active release a product would end, before spray Confirm - not currently in the projection.
- A greenhouse release count and an explicit "not tracked" flag when no decay is published (houses currently carry a count only, `field-desk.tsx:414-415`).
- A four-strategy season comparison dataset (timely/mistimed/repeated/omitted) with yield, cash and NAV.
- Privacy: farm-state projections only; no operator/provider data (`redact.ts:25-45`).

## Accessibility

- Full keyboard path: map → Pest desk → Beneficials tab → catalog → release dialog → Confirm; focus trapped and restored (`action-dialog.tsx:264`).
- Guild, efficacy and expiry carry an icon and a word, never colour alone; status and cap badges already pair word with variant (`pest-desk.tsx:649-657`).
- Units always: days, %, $ and pest counts with tabular figures (`pest-desk.tsx:690-699` models money arithmetic in text).
- The persistence timeline needs a text summary and table view; `WorkWindowStrip` provides a `role="img"` + `aria-label` precedent (`work-window-strip.tsx:45-48`).
- Reduced motion removes the badge pop; the settled factor remains; sound opt-in.
- Explain guild, persistence and suppression on first use; `beneficial` already has a glossary entry (`glossary.ts:293-299`).
- At 360 px the catalog and release dialog stack one beneficial per card with no horizontal scroll and 44 px release/cancel buttons; axe serious/critical clean; badge name reads "lacewing active, targets aphids, 6 days remaining".

## Player mental model and learnability

- **Prerequisites:** some insects eat pests; living things have a lifespan; sprays can kill helpful insects.
- **Likely misconception:** one release is a permanent fix, and more releases are always better. The persistence timeline and season comparison must show the window and diminishing return; the cap-reached message already helps (`pest-desk.tsx:777-782`).
- **First success:** releasing a matched beneficial and watching pressure fall without a spray; the tutorial already marks release as a step (`tutorial.ts:155-159`).
- **Teaching order:** identify pest → match guild → release → watch persistence → respect spray conflict → handle the greenhouse.
- **Safe practice:** practice mode with one field; a release is a purchase but not irreversible; a spray can be postponed before it is committed.

## Usability risks

- **A release is bought for the wrong guild** - prevention: dialog names the pest it targets and non-matches listed with reason; recovery: field card shows the mismatch before expiry.
- **An expired release is believed active** - prevention: badge counts days remaining and turns to "expired" at the engine date (`pest-desk.tsx:680-684`); recovery: timeline shows the gap.
- **A spray silently kills the release** - prevention: spray dialog names the release it would end; recovery: postpone or confirm knowingly.
- **The suppression number read as a guarantee** - prevention: label it a factor under current pressure; recovery: season comparison shows outcomes.
- **A disabled Release with no visible reason** - prevention: cash, mismatch or full shelter written on the control, using the `planBlockedReason` pattern (`action-dialog.tsx:846-858`); recovery: catalog filters to matching species in one tap.
- **Trust risk - missing persistence read as expired** - prevention: if the engine has not published a decay, say "persistence not tracked" rather than 0 days; recovery: greenhouse card's honest unavailable state.

## Emotional experience and pacing

- **Before:** curiosity and a little hope - the field is an ecosystem, not a factory.
- **During:** the satisfaction of matching hunter to pest and timing the window.
- **After:** pride when suppression holds; a small loss when a spray or expiry ends it.
- **Peak and ending:** the peak is a saved crop with the sprayer parked; the ending is the season comparison with a mostly spray-free line. Remove the feeling of a fire-and-forget purchase.

## Juice and feedback moments

- **Release settles** (level 2): badge lands on the field and persistence bar starts; reduced motion: static badge; sound: soft wing flutter, opt-in.
- **Suppression updates** (level 1): pest pressure marker steps down with the new factor in text; reduced motion: static marker; sound: none.
- **Spray conflict** (level 2): warning card names release and product together; reduced motion: static card; sound: one low note, opt-in.
- **Season comparison** (level 3): four strategies settle in order; reduced motion: final columns; sound: quiet field hum, opt-in.
- Decision surfaces stay at level 1; the release dialog gets no celebratory motion.

## Open questions

- Should beneficials live on the Pest desk or get their own desk once the player owns several releases?
- How visible should individual insects be - a badge, a count, or a small animated swarm - given the server publishes no per-insect view?
- Does the greenhouse need a separate persistence model, or is "under cover" just a modifier the engine already applies?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The catalog shows target pests, efficacy, cost, persistence and crop fit before purchase.
- [ ] An active release shows guild, factor and days remaining, and expires visibly.
- [ ] A spray that would end a release warns before confirmation.
- [ ] A field with no release shows a neutral factor, not a hidden penalty.
- [ ] Non-target guilds are not shown as suppressed.
- [ ] The greenhouse release shows count/effect or an honest unavailable state.
- [ ] The season comparison shows timely, mistimed, repeated and omitted on the same axes.
- [ ] The release dialog uses pickers and lists non-matching species with reasons.
- [ ] The release receipt stays in the dialog until dismissed; suppression is labelled a factor.
- [ ] An unpublished persistence shows "not tracked", never zero days.
- [ ] At 360 px the catalog and dialog have no horizontal overflow, and axe is serious/critical clean.

## Core dependencies (out of scope)

- Beneficial profiles, suppression math, persistence and greenhouse climate effects are engine models; the UI displays their outputs (`protocol.ts:3162-3190`).
- Pest pressure, crop quality, yield and harvest settlement are engine authority.
- Spray expiry of releases, label checks, REI and drift rules are engine rules; the UI can only warn from a published conflict.
- If the engine does not publish a greenhouse decay or a per-guild factor, the UI shows an honest unavailable state instead of estimating one (`pest-desk.tsx:1009-1013` is the precedent).
- Crop/cover fit and pressure-by-guild are not currently projected; until they are, catalog and neutrality lines say "not published".
