# Standard-flag-neutrality farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/07-standard-flag-neutrality-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported. The current UI shows a resolved ruleset only as a bare id in the farm summary, history desk and Compare header (`src/_astro/src/components/game/farm-summary.tsx:273-277`, `src/_astro/src/islands/CompareScreen.tsx:136-149`, `242`), with no flags, no fingerprint, no matches-default stamp and no NAV comparability panel. The season start screen collects seed and mode only (`src/_astro/src/components/game/start-farm-screen.tsx:37-147`), so explicit Standard flags cannot be chosen through the normal surface. The release panel is candid that Realism parity and its hash/NAV comparison are not published and that "a committed ruleset-parity check does not exist yet" (`src/_astro/src/game/release-evidence.ts:50-55`). The season is honest about what it cannot show; it simply cannot show this.

## What the prompt asks for

- Ruleset and spatial settings in force visible, with explicit Standard flags choosable through the normal surface.
- Unknown ruleset rejected with the valid choices; Standard resolves exactly as documented.
- Explicit Standard flags resolving to the same configuration as the implicit default.
- Flag neutrality for the season fingerprint.
- Physics neutrality: no rasters allocated and no zone/cell physics enabled by a flag alone.
- No Realism system entering a Standard tick.
- Equal NAV with different fingerprints shown as two distinct facts.
- A season evidence card with pass, fail or unavailable for resolution, neutrality, gating and comparability.
- A Rules card, a Comparability receipt, a Standard map note and an unknown-ruleset inline error.
- A NAV comparability panel with two runs and the sentence "equal NAV does not prove an equal run".
- Radio cards rather than a dropdown of internal ids, a copyable short fingerprint and a visible "matches default" stamp.
- A disabled Realism-only flag with its reason under Standard, and a 360 px layout with 44 px switches.

## Current UX support

Legend: yes = the surface carries the requirement today; partial = a published value or generic surface exists but the core interaction is missing; no = no player-facing affordance.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Resolved ruleset visible | partial | partial | no | `src/_astro/src/components/game/farm-summary.tsx:273-277`; `src/_astro/src/components/game/history-desk.tsx:752`; `src/_astro/src/islands/CompareScreen.tsx:242` |
| Same ruleset / mixed rulesets label | partial | no | no | `CompareScreen.tsx:136-149` compares two runs' ruleset ids and warns when mixed |
| Explicit Standard flags control | no | no | no | Start screen posts only seed and mode (`src/_astro/src/components/game/start-farm-screen.tsx:42-49`); no ruleset form anywhere |
| Unknown-ruleset error with valid list | no | no | no | No ruleset input exists; `src/_astro/src/game/language.ts:1064-1079` is a generic code explainer, not a selection error |
| Comparability receipt / matches-default stamp | no | no | no | No fingerprint or match UI in the frontend |
| Season fingerprint | no | no | no | No fingerprint field in `src/_elysia/app/src/protocol.ts`; `CompareScreen.tsx` has none |
| NAV comparability panel | no | no | no | Compare shows NAV values (`src/_astro/src/islands/RunsScreen.tsx:129`) but no fingerprint column or equality caveat |
| Standard map note ("no zones in Standard") | no | no | no | No ruleset-gated map copy; zone board simply returns null when no zones (`src/_astro/src/components/game/field-desk.tsx:731-732`) |
| Realism-only flag disabled with reason | no | no | no | No flag controls exist; tool buttons use `title={action.reason}` for disabled reasons (`grid-telemetry.tsx:1071-1079`), a pattern to reuse |
| Grid layers and allocation state | partial | partial | no | `src/_astro/src/components/game/grid-telemetry.tsx:961-1062` lists layers with `advanced`/`seed only`, but never ties them to a ruleset gate |
| Release parity evidence | partial | no | no | `src/_astro/src/game/release-evidence.ts:50-55` is an honest "not published" row, not a verdict |
| Evidence rows for resolution/gating | partial | no | no | `src/_astro/src/game/season-recap.ts:623-792` has Grid world, cache and Layer inventory; no resolution or comparability row |
| Copyable grouped fingerprint | no | no | no | `shortHash` exists for display (`grid-telemetry.tsx:450`) but no copy action on a ruleset receipt |

## Gaps

- **No ruleset input.** `start-farm-screen.tsx:42-49` sends `{ mode, seed }`; a player cannot choose Standard explicitly, let alone toggle individual flags.
- **A bare id is not a resolved configuration.** `farm-summary.tsx:273-277` and `CompareScreen.tsx:242` print `rulesetId`; nothing shows resolved map detail, zones on/off or each value's source.
- **No fingerprint anywhere.** No season fingerprint is published to the dashboard, so flag neutrality and hash neutrality are untestable in the UI.
- **No comparability statement.** `CompareScreen.tsx:136-149` notes same/mixed rulesets but never says "equal NAV does not prove an equal run".
- **Parity is explicitly unavailable.** `release-evidence.ts:50-55` says the artifacts exist on disk but no route serves them and a committed ruleset-parity check does not exist.
- **No Standard map explanation.** When a field has no zones, the Zone board returns null (`field-desk.tsx:731-732`) with no reason; a student could read that as "no data" rather than "zones are not simulated here".
- **Layer status is not a ruleset gate.** `grid-telemetry.tsx:1021-1025` explains `advanced` versus `seed only`, which is a tick behavior, not "Realism-only".
- **Evidence states cannot carry a verdict.** `season-recap.ts:11-23` offers `reported`/`not reported`, so a "matches default" pass cannot be represented natively.

## Proposed UX

- **Rules card in season setup:** radio cards "Standard — whole-field physics" and "Realism — zones and cells", with plain descriptions and resolved values beneath. Advanced flags are checkboxes that render a resolved list with each value's source ("default" or "explicit") and units where applicable.
- **Comparability receipt:** fingerprint prefix, the flag set and a "matches default" stamp with icon and word; copy action announces "copied". Show it before Start and keep it on the season summary (`src/_astro/src/components/game/season-recap.tsx:186-194`), never collapsing to a toast.
- **Start gate:** Start is enabled only after the receipt reads "same as default: yes" (or the player accepts an explicit difference with a reason). The existing disabled-tool pattern with a `title` reason (`grid-telemetry.tsx:1071-1079`) is the model.
- **Standard map note:** "Standard seasons keep whole-field physics. Zones and cells are not simulated here." attached to the farm map and to the empty Zone board state (`field-desk.tsx:731-732`).
- **Realism-only controls:** disabled with the reason written under the switch and a link that switches ruleset; no free-text ruleset id.
- **NAV comparability panel:** two runs with NAV and fingerprint columns side by side, a "matches default" stamp per run and the sentence "equal NAV does not prove an equal run". Reuse the Compare surface (`src/_astro/src/islands/CompareScreen.tsx:136-149`) rather than adding a desk.
- **Evidence card:** add resolution, hash neutrality, physics gating, system order and NAV comparability rows with real pass/fail/unavailable states (`season-recap.ts:11-23`).
- **Resolved-setting rows:** each row reads as a plain sentence — "Map detail: 5 m · from default", "Zones: off · from default", "Standard physics · whole-field only" — with the source word beside the value. An explicit flag that resolves to the same value is shown as "explicit, same as default", not hidden, so the player can see that spelling a setting out changed nothing.
- **Unknown-ruleset recovery:** if a ruleset cannot be resolved, the inline message names the valid choices ("Standard" and "Realism") and keeps the previously valid selection, never clearing the form or writing a guess. The copy follows the plain-code explainer pattern in `src/_astro/src/game/language.ts:1064-1079`.
- **Map note placement:** the Standard note appears on the farm map, in the empty Zone board state (`field-desk.tsx:731-732`) and in the journal on the day a player looks for zones; all three use the same sentence so the reason is not lost between surfaces.
- **NAV comparability read:** when two runs are shown, the fingerprint column is always present even if its value is "not published"; an empty cell is never read as "equal". The caveat sentence sits above the table, not below it, and the autonomy label stays legible per mode policy.
- **AI cockpit:** job detail shows resolved ruleset, flags passed and the fingerprint, read-only and level 0-1. No stamp or seal is shown in this mode.

## Data and server needs

- Publish the resolved run configuration: ruleset, map detail, zones on/off, each value's source (default vs explicit) and units.
- Publish the season fingerprint (short prefix plus full value on demand) and a matches-default boolean derived by the engine, never recomputed by the UI.
- Publish a ruleset gate for Realism-only options so the UI can disable with a reason rather than infer it from an id.
- Publish per-run NAV and fingerprint together so the Compare view can show equality of one without implying equality of the other.
- Publish or persist the Realism-parity sample; today it is validity tooling output with no dashboard route (`src/_astro/src/game/release-evidence.ts:50-55`).
- No personal data is involved; fingerprints are copyable short strings with full values in details.

## Accessibility

- Ruleset options are radio cards with plain descriptions, not a dropdown of internal ids; 44 px switch targets.
- Fingerprints are copyable grouped characters with a short prefix for comparison, matching `shortHash` usage (`grid-telemetry.tsx:450`).
- "Same as default" carries an icon and a word; the accessible name is the full sentence, not a checkmark alone.
- Reduced motion switches map modes instantly; existing reduced-motion CSS is at `src/_astro/src/styles/global.css:216-235`.
- "Ruleset" gets a first-use explanation: "the physics settings for the season".
- At 360 px the rules cards and NAV comparability columns stack with no horizontal overflow; current Compare content uses rows and badges (`CompareScreen.tsx:230-242`), so the new columns need a stacked variant.
- Axe-clean on season setup and the receipt; focus returns to the Start button after the receipt copy.

## Player mental model and learnability

- **Prerequisites:** the student knows seasons can run under different rules and that a fingerprint identifies a run.
- **Likely misconception:** "Turning on every option adds realism." The Rules card corrects it: Standard flags are explicit defaults, and Realism is a separate choice.
- **First success:** toggling explicit flags and seeing "matches default".
- **Teaching order:** ruleset card, flags, receipt, map note, comparison.
- **Safe practice:** a practice season; rules can be changed before start and the receipt updates live (practice badge at `session-list.tsx:52-56`).

## Usability risks

- **The player thinks explicit flags changed the season** - prevention: resolved summary and match stamp; recovery: reset to default.
- **Equal NAV hides fingerprint drift** - prevention: both columns always shown in Compare; recovery: report the drift.
- **Trust risk: zone overlays appear under Standard** - prevention: map note and gated layer with a visible reason; recovery: switch ruleset.
- **A mistyped ruleset id** - prevention: a select list, not free text; recovery: inline error lists valid choices.
- **A disabled Realism-only flag gives no reason** - prevention: reason under the switch ("Realism only"); recovery: link switches the ruleset.
- **The fingerprint is truncated so two different runs look equal** - prevention: prefix plus length and full value on demand; recovery: Compare shows both full values.

## Emotional experience and pacing

- **Before:** uncertainty about hidden settings.
- **During:** calm confirmation of what is resolved; this is a decision surface, so level 1 at most.
- **After:** trust that the season is comparable.
- **Peak and ending:** the receipt stamping "matches default" is the peak; the ending is a clean summary. Remove the nagging doubt about hidden settings.

## Juice and feedback moments

- **Flags resolve** (level 1): the resolved list settles with a check; reduced motion: static; sound: none.
- **Receipt matches** (level 2): a seal stamps "same as default"; reduced motion: static seal; sound: one soft tone, opt-in.
- **Receipt differs** (level 2): the seal splits amber with both values; reduced motion: static; sound: a low note, opt-in.

## Open questions

- Should explicit flags be visible to students at all, or only to instructors?
- Is a fingerprint meaningful to a student without an explainer?
- When NAV matches but the fingerprint differs, what should a student do next?
- Can a resolved configuration and a season fingerprint be published with the run, or will this remain a validity-only artifact?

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
- [ ] Every resolved setting is a labelled control with value, source and units; the ruleset is a radio card, never a free-text id.
- [ ] The receipt is visible before Start and remains as the season summary receipt.
- [ ] No internal flag name or ruleset id appears on the card; explicit flags read as plain sentences.
- [ ] At 360 px there is no horizontal overflow, switches are 44 px and axe is clean on setup.
- [ ] A test names the behaviour: toggling every explicit Standard flag leaves the fingerprint unchanged and the receipt says "matches default".

## Core dependencies (out of scope)

- Ruleset parsing, spatial config resolution, system order and hashing are engine-owned; the UI displays the resolved configuration only.
- Standard and Realism physics definitions are engine-owned; the UI never enables a system with a flag.
- The fingerprint function is engine-owned and is never recomputed by the UI.
- The Realism-parity sample is validity tooling output and is not served to the dashboard today.
