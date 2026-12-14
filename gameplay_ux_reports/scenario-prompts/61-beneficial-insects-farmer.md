# Beneficial insects - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/61-beneficial-insects-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pest desk lists existing releases, the release tool exists and the engine publishes active releases with suppression plus a static beneficial catalog, but there is no beneficial catalog card, no release picker, no field persistence timeline, no spray-conflict warning, no greenhouse bench and no season comparison.

## What the prompt asks for

- A Pest desk with a Beneficials tab: a field card with active-release badges and persistence bars, a catalog, a release dialog, a spray-conflict warning and a greenhouse bench card.
- Read the field: target pest guilds, current pressure, active releases and the persistence left on each.
- Compare before buying: target pests, efficacy, cost, persistence and species or crop fit per beneficial.
- Release on time, under cover or in the open, and see the cash post.
- Keep releases alive: watch persistence decay and know which sprays would end a release.
- Measure suppression: non-target guilds untouched, fields without releases neutral.
- Learn the economics: timely, mistimed, repeated and omitted releases compared through yield, cash and NAV.
- Warnings for a mismatched guild, a release expiring in a heavy-pressure week, an active spray and winter rollover.
- Never hide that suppression is a time-limited factor, that a spray kills the release, or that a release-free field is deliberately neutral.
- Keyboard path, icon plus word for guild and expiry, units, a timeline summary, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Beneficials tab on the Pest desk | no | no | no | the Pest desk has records, groups, releases and resistance `pest-desk.tsx:240-756`; no tabbed beneficials surface |
| Field card with active-release badges and persistence | no | partial | no | active releases with `daysRemaining` and `suppression` published `observe.ts:1157-1165`; no component reads them |
| Beneficial catalog (targets, efficacy, cost, persistence, fit) | no | partial | no | static catalog `observe.ts:320-328`, type `:2525-2538`; never rendered |
| Release picker and dialog with match check | no | partial | partial | `release_beneficials` `field-work.ts:1723-1795`; `beneficialId` is a free text arg; profiles `engine/beneficials.ts:26-57` |
| Cash posts on release | partial | yes | partial | engine ledger in `engine/beneficials.ts`; receipt text only `journal-panel.tsx:296-343` |
| Persistence timeline with pressure line | no | no | no | release record has `untilDay` `field-state.ts:288-294`; no timeline |
| Spray-conflict warning | no | partial | no | spray form shows label checks `crop-desk.tsx:507-563`; pest triage notes bloom and resistance `pest-triage-wizard.tsx:185-207`; no release conflict |
| Greenhouse bench for under-cover releases | no | partial | no | `manage_greenhouse` `greenhouse.ts:44`; greenhouse release count `observe.ts:1215`; no bench component |
| Season comparison (timely, mistimed, repeated, omitted) | no | no | no | `season-recap.ts` has no beneficial axis |
| Non-target guilds shown untouched | partial | partial | no | pest groups `pest-plan.ts:64-128`; no suppression column |
| Expiry reminders or chores | no | no | no | `suggestions.ts:97-341`; `tutorial.ts:70-107` |
| Empty state | yes | n/a | n/a | "No beneficial release records reported." `pest-desk.tsx:577-580` |
| Warnings and next valid action | partial | partial | partial | `OutcomeBanner` `outcome-banner.tsx:196-260` |

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

## Gaps

- The only beneficial surface is a list of release records (`pest-desk.tsx:573-623`) built from persisted state by `beneficialRelease` (`pest-plan.ts:450-501`). It shows id, targets, and an expiry day when `untilDay` is present, but no status, duration, suppression or persistence left.
- The active-release projection with targets, `daysRemaining` and `suppression` (`observe.ts:1157-1165`) is published per field and rendered nowhere; `HerdTile`-style field cards do not read it (`view-model.ts:130-146`).
- The beneficial catalog is in the observation (`observe.ts:320-328`, type `:2525-2538`, wired `:3897-3902`) and no frontend component references `catalogues`; the release form's `beneficialId` is a generic text input (`action-dialog.tsx:536-549`), so a player must type an id such as `lady_beetle` from memory.
- `release_beneficials` is a specialist action (`field-work.ts:1723`, not in `DEFINITIONS` `action-catalog.ts:42`): it is filtered out of Guided chores (`GameScreen.tsx:261-265`) and reachable only through More tools or office quick actions.
- Spray conflict is not checked anywhere in the UI. The engine knows releases and sprays; the player gets no "this spray would end release X" line before confirming, and the pest triage wizard only notes bloom risk and resistance (`pest-triage-wizard.tsx:185-207`).
- There is no greenhouse bench: the greenhouse release path is the `manage_greenhouse` tool (`greenhouse.ts:44`) and the observation only publishes a count (`observe.ts:1215`).
- There is no season comparison. The Season recap (`season-recap.ts`) has no beneficial axis, so timely, mistimed, repeated and omitted strategies cannot be compared.
- `hints.ts:3-32` has no release hint, `suggestions.ts:97-341` never reminds about an expiring release, and `tutorial.ts:70-107` has no pest-beneficial objective.
- The glossary lacks guild, persistence and suppression (`glossary.ts:18-431`).

## Proposed UX

- **Beneficials tab on the Pest desk:** a field selector, an active-release card and a catalog card side by side.
- **Active-release card:** one row per release with the target guild icon and word, efficacy, a persistence bar with days remaining, an "expires day N" stamp and a Re-release verb when the window is short; expired releases leave the bar empty with the word "expired" and the gap date.
- **Catalog card:** one row per beneficial with target pests, efficacy, cost per acre, persistence days, crop fit and a one-line trade-off; non-matching species are hidden behind "Show all" with a reason.
- **Release dialog:** field and species pickers, the match line ("targets the aphid guild on this field"), cost x acres = total, expected suppression labelled estimate, expiry date and any active spray conflict. Confirm posts the cash receipt.
- **Persistence timeline:** a strip per release with start and expiry plus the pressure line beneath, so overlaps and gaps are visible; a text summary and a table toggle.
- **Spray-conflict warning:** inside the spray form, a yellow line naming the product, the release it would end and the trade-off, with Postpone and Continue knowingly.
- **Greenhouse bench card:** under-cover releases with count, expiry and care, or an honest "not tracked for this house" state.
- **Season comparison:** four columns - timely, mistimed, repeated, omitted - with yield, cash and NAV, on the same axes.
- **Primary flow:** scout a field -> read the guild -> open the catalog -> release a match -> watch persistence -> avoid or postpone a spray -> re-release before expiry -> compare at season end.
- **Empty state:** "No releases yet. Scout a field, then the catalog shows which beneficial targets its pest."

## Data and server needs

- Project `catalogues.beneficials` (`observe.ts:320-328`) into a typed `BeneficialsView` in `DeskViews` (`protocol.ts:931-962`), and expose `beneficialId` as a select with the profile labels rather than a free text input.
- Surface `FieldObservation.beneficialReleases` (`observe.ts:1157-1165`) in the field card and the pest desk; add the greenhouse release detail (`observe.ts:1215`) with an explicit unavailable state when decay is not published.
- Map `release_beneficials` into a Guided verb with a field picker and a species picker, and keep it visible in the pests tab quick actions (`office-dialog.tsx:128-132`).
- Add a spray-conflict check to the spray preview: return the active release ids it would expire, with the pressure at stake, from the engine rule rather than recomputing in the UI.
- Extend `PreviewResult.details` for a release with species, targets, acres, cents per acre, total, expiry and suppression factor; render them in a release receipt.
- Add a season comparison projection from the engine's release history (timely, mistimed, repeated, omitted) if it exists; otherwise state that the comparison is unavailable.
- Keep `redactSeeds` (`observation.ts:64-91`): release ids and costs survive redaction.

## Accessibility

- Keyboard path: map -> Pest desk -> Beneficials tab -> catalog row -> release dialog -> confirm; focus is trapped and restored.
- Guild, efficacy and expiry carry an icon and a word, never colour alone.
- Units always: days, %, $ and pest counts; tabular figures for money.
- The persistence timeline has a text summary and a table view.
- Reduced motion removes the badge pop; the settled factor remains. Sound is opt-in.
- Copy is 8th-grade; guild, persistence and suppression open the Handbook on first use.

## Player mental model and learnability

- **Prerequisites:** some insects eat pests; living things have a lifespan; sprays can kill helpful insects.
- **Likely misconception:** one release is a permanent fix, and more releases are always better - the timeline and the season comparison must show the window and the diminishing return.
- **First success:** releasing a matched beneficial and watching pressure fall without a spray.
- **Teaching order:** identify the pest, match the guild, release, watch persistence, respect the spray conflict, handle the greenhouse.
- **Safe practice:** practice mode with one field; a release is a purchase but not irreversible; a spray can be postponed before it is committed.

## Usability risks

- **A release is bought for the wrong guild** - prevention: the dialog names the pest it targets and the catalog hides non-matches; recovery: the field card shows the mismatch before expiry.
- **An expired release is believed active** - prevention: the badge counts days remaining and turns to "expired" at the engine date; recovery: the timeline shows the gap.
- **A spray silently kills the release** - prevention: the spray dialog names the release it would end; recovery: postpone or confirm knowingly.
- **The suppression number is read as a guarantee** - prevention: label it a factor from the release and pressure, not a promise; recovery: the season comparison shows outcomes.
- **Trust factor - cash posts without a receipt**: prevention: the release receipt shows species, acres and total; recovery: the ledger line and the journal entry.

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

## Core dependencies (out of scope)

- Beneficial profiles, suppression math, persistence and greenhouse climate effects are engine models; the UI displays their outputs.
- Pest pressure, crop quality, yield and harvest settlement are engine authority.
- Spray expiry of releases, label checks, REI and drift rules are engine rules.
- If the engine does not publish a greenhouse decay or a per-guild factor, the UI shows an honest unavailable state instead of estimating one.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - The only beneficial surface is a list of release records (`pest-desk.tsx:573-623`) built from persisted state by `beneficialRelease` (`pest-plan.ts:450-501`). It shows id, targets, and an expiry day when `untilDay` is present, but no status, duration, suppression or persistence left.
  - The active-release projection with targets, `daysRemaining` and `suppression` (`observe.ts:1157-1165`) is published per field and rendered nowhere; `HerdTile`-style field cards do not read it (`view-model.ts:130-146`).
  - The beneficial catalog is in the observation (`observe.ts:320-328`, type `:2525-2538`, wired `:3897-3902`) and no frontend component references `catalogues`; the release form's `beneficialId` is a generic text input (`action-dialog.tsx:536-549`), so a player must type an id such as `lady_beetle` from memory.
  - `release_beneficials` is a specialist action (`field-work.ts:1723`, not in `DEFINITIONS` `action-catalog.ts:42`): it is filtered out of Guided chores (`GameScreen.tsx:261-265`) and reachable only through More tools or office quick actions.
  - Spray conflict is not checked anywhere in the UI. The engine knows releases and sprays; the player gets no "this spray would end release X" line before confirming, and the pest triage wizard only notes bloom risk and resistance (`pest-triage-wizard.tsx:185-207`).
  - There is no greenhouse bench: the greenhouse release path is the `manage_greenhouse` tool (`greenhouse.ts:44`) and the observation only publishes a count (`observe.ts:1215`).
  - There is no season comparison. The Season recap (`season-recap.ts`) has no beneficial axis, so timely, mistimed, repeated and omitted strategies cannot be compared.
  - `hints.ts:3-32` has no release hint, `suggestions.ts:97-341` never reminds about an expiring release, and `tutorial.ts:70-107` has no pest-beneficial objective.
  - The glossary lacks guild, persistence and suppression (`glossary.ts:18-431`).
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
