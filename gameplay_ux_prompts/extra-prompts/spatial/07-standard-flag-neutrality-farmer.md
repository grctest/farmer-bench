# Standard-flag-neutrality farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/07-standard-flag-neutrality-farmer.md`. Focus: the Guided Farm experience of knowing a Standard season is the same season no matter how its settings are expressed.

## Player fantasy

You are the student who wants a fair comparison: two Standard seasons, one started with defaults and one with every setting spelled out. The farm should be able to prove they are the same run - same fingerprint, same physics, same value - and to show you plainly when "same value" is hiding a difference underneath.

## Goals

- **See what is resolved**: the ruleset and spatial settings in force are visible, and explicit Standard flags can be chosen through the normal surface.
- **Reject nonsense**: an unknown ruleset is refused with the valid choices, and Standard resolves exactly as documented.
- **Resolve identically**: explicit Standard flags produce the same configuration as the implicit default.
- **Stay hash-neutral**: a flag alone does not change the season fingerprint.
- **Stay physics-neutral**: an explicit Standard flag allocates no rasters and enables no zone or cell physics reserved for Realism.
- **Keep the tick order**: no Realism system enters a Standard tick.
- **Never let NAV hide drift**: equal NAV with different fingerprints is shown as two facts, not one.
- **Leave evidence**: a season report with pass, fail or unavailable for resolution, neutrality, gating and comparability.

## Where it appears

- **Guided Farm:** season setup's Rules card, the Standard badge on the season summary, the Comparability receipt, the Farm map's "no zones in Standard" note and the Season report's Ruleset evidence card.
- **Manual:** the ruleset selection form and the resolved run-config read.
- **AI cockpit:** the job view shows the resolved ruleset, the flags passed and the season fingerprint.

## Core loop

1. **Notice** season setup showing "Standard" and a short list of resolved settings.
2. **Choose** to show explicit flags (advanced) or compare the current settings with the default.
3. **Confirm** "Start season" only after the Comparability receipt says "same as default: yes".
4. **See** the Standard badge on the summary and a map without zone overlays, with the reason in the journal.
5. **Plan** the next season: compare two Standard runs, or switch to Realism when zones are wanted.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open rules settings | Season setup | - | Ruleset cards with resolved values |
| Toggle explicit flags | Rules card > Advanced | Flags | A resolved list, updated live |
| Compare with default | Rules card | - | A receipt with the fingerprint and a match stamp |
| Start the season | Season setup > Start | - | A season with the resolved ruleset |
| Copy the comparability receipt | Receipt | - | A shareable text receipt |
| Open Ruleset evidence | Season report > Ruleset evidence | Season | Pass, fail or unavailable per guarantee |
| Inspect a resolved setting | Rules card | Setting | The resolved value, its source (default or explicit) and a units label where it has one |
| Reset to default | Rules card > Advanced | - | Clears the explicit flags and re-renders the receipt as "matches default" |

## Screens and panels

- **Rules card:** Standard or Realism, map detail, zones on or off, each marked as resolved rather than suggested.
- **Comparability receipt:** the season fingerprint, the flag set and a "matches default" stamp.
- **Standard map note:** "Standard seasons keep whole-field physics. Zones and cells are not simulated here."
- **Unknown-ruleset error:** an inline message with the valid list, never a free-text guess.
- **NAV comparability panel:** two runs with NAV and fingerprint columns side by side and the sentence "equal NAV does not prove an equal run".
- **Evidence card:** resolution, hash neutrality, physics gating, system order and NAV comparability rows.

## Feedback and consequences

- **Before commitment:** "Explicit Standard flags resolve to the same season as the default."
- **After commitment:** "Season fingerprint 9f2a... matches the default run."
- **Warnings:** "This option is Realism-only and will not apply in Standard."
- **Never hide:** a fingerprint difference even when NAV is equal; both values stay on screen.
- **Deal before commitment:** Start is preceded by the receipt - resolved ruleset, map detail, zones on or off, fingerprint and "matches default: yes or no" - so the season's shape is visible before it begins.
- **In-dialog receipt:** starting the season keeps the Comparability receipt on the summary with a copy action; it never collapses into a toast.

## Progression and unlocks

- **New player:** Standard only, with no advanced flags.
- **Mid game:** the advanced flag toggle and the Comparability receipt.
- **Later:** comparing two runs and switching to Realism for zone play.

## Failure and recovery

- "Unknown ruleset 'standard-v2'." -> pick from the valid list.
- "This flag only applies to Realism." -> the control is disabled with the reason.
- "Two Standard runs have different fingerprints but the same NAV." -> show both and mark the run for review.
- "The season could not start." -> keep the receipt visible and retry.

## Workers and automation

No crew is involved: the ruleset governs the whole season. Automation may select the default ruleset, but it never changes an explicit player choice without showing the change and asking for confirmation.

## Accessibility and comfort

- Ruleset options are radio cards with plain descriptions, not a dropdown of internal ids.
- Fingerprints are copyable and shown in short groups; a prefix is enough for comparison.
- "Same as default" carries an icon and a word.
- Reduced motion switches map modes instantly; sound is opt-in.
- "Ruleset" is explained as "the physics settings for the season" on first use.
- At 360 px the rules cards and the NAV comparability columns stack with no horizontal overflow, and the flag switches are 44 px targets.
- Axe is clean on season setup and the receipt, and the "matches default" stamp's accessible name is the full sentence, not a checkmark alone.

## Player mental model and learnability

- **Prerequisites:** the student knows seasons can run under different rules and that a fingerprint identifies a run.
- **Likely misconception:** "Turning on every option adds realism." The correction is the Rules card: Standard options are explicit defaults, and Realism is a separate choice.
- **First success:** toggling explicit flags and seeing "matches default".
- **Teaching order:** ruleset card, flags, receipt, map note, comparison.
- **Safe practice:** a practice season; rules can be changed before start and the receipt updates.

## Usability risks

- **The player thinks explicit flags changed the season** - prevention: the resolved summary and the match stamp; recovery: reset to default.
- **Equal NAV hides fingerprint drift** - prevention: both columns are always shown; recovery: report the drift.
- **Trust risk: zone overlays appear under Standard** - prevention: the map note and the gated layer; recovery: switch ruleset.
- **A mistyped ruleset id** - prevention: a select list, not free text; recovery: the inline error lists valid choices.
- **A disabled Realism-only flag gives no reason** - prevention: the reason sits under the switch ("Realism only"); recovery: a link switches the ruleset.
- **The fingerprint is truncated so two different runs look equal** - prevention: the prefix plus a length and the full value on demand; recovery: the comparison view shows both full values.

## Emotional experience and pacing

- **Before:** uncertainty about hidden settings.
- **During:** calm confirmation of what is resolved.
- **After:** trust that the season is comparable.
- **Peak and ending:** the receipt stamping "matches default" is the peak; the ending is a clean summary. Remove the nagging doubt about hidden settings.

## Juice and feedback moments

- **Flags resolve** (level 1): the resolved list settles with a check; reduced motion: static; sound: none.
- **Receipt matches** (level 2): a seal stamps "same as default"; reduced motion: static seal; sound: one soft tone.
- **Receipt differs** (level 2): the seal splits amber with both values; reduced motion: static; sound: a low note, opt-in.

## Open questions

- Should explicit flags be visible to students at all, or only to instructors?
- Is a fingerprint meaningful to a student without an explainer?
- When NAV matches but the fingerprint differs, what should a student do next?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Explicit Standard flags resolve to the same settings as the implicit default, shown before start.
- [ ] The season fingerprint is identical with and without explicit Standard flags.
- [ ] No zone or cell overlay appears in a Standard season, and the reason is visible.
- [ ] A Realism-only option is disabled with a reason under Standard.
- [ ] Equal NAV with different fingerprints is shown as two distinct facts.
- [ ] An unknown ruleset is rejected with the valid choices.
- [ ] Every resolved setting is a labelled control with its value, source and units; the ruleset is a radio card, never a free-text id.
- [ ] The receipt (resolved ruleset, fingerprint, matches-default stamp) is visible before Start and remains as the season summary receipt.
- [ ] No internal flag name or ruleset id appears on the card; explicit flags read as plain sentences.
- [ ] At 360 px there is no horizontal overflow, the switches are 44 px targets, and axe is clean on setup.
- [ ] A test names the behaviour: toggling every explicit Standard flag leaves the fingerprint unchanged and the receipt says "matches default".

## Core dependencies (out of scope)

- Ruleset parsing, spatial config resolution, system order and hashing are engine-owned.
- The Standard and Realism physics definitions are engine-owned; the UI displays the resolved configuration.
- The fingerprint function is engine-owned and is never recomputed by the UI.
