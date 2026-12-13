# Standard-flag-neutrality farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/07-standard-flag-neutrality-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the game no longer offers a Standard/Realism choice at all (one forced `realism_v1` config), yet the HUD still badges every run "Standard · scored"; a student cannot see the resolved ruleset, toggle explicit flags, compare with the default, read a season fingerprint, or compare NAV and fingerprint side by side.

## What the prompt asks for

- A Rules card in season setup showing the resolved ruleset, map detail and zones, each marked as resolved rather than suggested, with an Advanced toggle for explicit flags.
- A Comparability receipt carrying the season fingerprint, the flag set and a "matches default" stamp, copyable as text.
- An unknown-ruleset error that lists the valid rulesets instead of accepting free text.
- A Standard map note ("zones and cells are not simulated here") and a gated zone layer.
- A NAV comparability panel showing NAV and fingerprint columns for two runs with the sentence "equal NAV does not prove an equal run".
- A Season report evidence card with pass, fail or unavailable for resolution, hash neutrality, physics gating, system order and NAV comparability.
- Warn before commitment ("explicit Standard flags resolve to the same season as the default") and confirm after ("fingerprint 9f2a... matches the default run").

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Resolved ruleset and spatial settings visible | no | no | partial | `RunDetail.tsx:261` shows a `Ruleset` row from the manifest; the Guided HUD only prints a static badge at `farm-summary.tsx:39` |
| Choose explicit flags through the normal surface | no | no | no | `RunConfigSelection` has no ruleset or flag switch (`run-config.ts:23`); `GameScreen.tsx:648` offers only farm name, farmer, horizon, seed and blind seed |
| Unknown ruleset rejected with valid choices | no | no | no | No ruleset input exists anywhere, so there is no error surface; the engine guard is `invariants-advanced-systems.ts:413` |
| Explicit flags resolve like the default | no | no | no | Resolution happens silently in `resolveRunConfig` (`run-config.ts:241`); nothing shows resolved values |
| Season fingerprint shown / compared | no | no | partial | `stateHash` appears only in the manifest (`RunDetail.tsx:276`) and replay frames (`RunDetail.tsx:339`); no fingerprint in the game |
| Hash neutrality evidence | no | no | no | No surface relates a flag set to a fingerprint; `CompareScreen.tsx:124` charts NAV only |
| Physics neutrality (no rasters/zones) | no | no | no | No gating display; `SPATIAL_DEFAULTS` always enables zones and grid (`run-config.ts:85`) |
| Standard tick order | no | no | no | Not observable in the UI |
| NAV and fingerprint shown as two facts | no | no | partial | `CompareScreen.tsx:124` plots left/right NAV and cash; `:126` only notes seed match |
| Ruleset evidence card per guarantee | no | no | no | `SeasonRecap` has money and score sections only (`season-recap.ts:159`); no evidence rows |
| Standard map note / no zone overlay | no | no | no | `farm-board.tsx:118` draws acreage rectangles with no layer or zone concept |
| Comparability receipt | no | no | no | No component renders a flag set or match stamp |

Legend: yes = the mode can do this today; partial = a fragment exists but not the player-facing requirement; no = nothing in that mode.

## Gaps

- `src/farmbench/engine/run-config.ts:241` always resolves `rulesetId: 'realism_v1'`, and `SPATIAL_DEFAULTS` (`:85`) pins `cellM: 1` with zones and grid on - the Standard season the prompt describes no longer exists, so the report's "Standard" framing must become "the resolved realism configuration".
- `src/_astro/src/components/game/farm-summary.tsx:39` hardcodes the badge `Standard · scored`, which contradicts the engine's single realism mode. That is a trust defect: the badge is not derived from anything.
- `src/_astro/src/islands/GameScreen.tsx:648` season setup has no Rules card, no resolved run-config read, no advanced flags and no comparability receipt; the only start-surface inputs are name, participant, horizon, seed and blind seed.
- No season fingerprint is ever shown to the player. `stateHash` is visible only to the cockpit (`RunDetail.tsx:276`, `:339`), and the player has no way to compare two runs' identity.
- `src/_astro/src/islands/CompareScreen.tsx` compares NAV and cash by day and mentions seed commitment, but has no fingerprint column, no ruleset column and no "equal NAV does not prove an equal run" caption.
- The engine publishes `notices` (`observe.ts:1831`) and the UI drops them: `JournalPanel` has turns, inbox, alerts and deadlines tabs (`journal-panel.tsx:48`) and `records.ts:20` skips `notices` entirely.
- `src/_astro/src/game/glossary.ts` has no entry for ruleset, fingerprint or comparability, so the first-use explanation the prompt asks for has no home.

## Proposed UX

- **Rules card (season setup):** one card titled "How this season runs" with a single selected radio card, `Realism (only ruleset)`, and three resolved rows - "Map detail: 1 m per cell", "Zones: on", "Grid: on" - each with a small check and the word `resolved`. A muted line explains "These are the physics settings for the season." No dropdown of internal ids.
- **Advanced disclosure:** an "Advanced: explicit flags" details block listing each setting with its source (`default` or `explicit`) and a "Compare with default" button. Toggling a flag updates the resolved list live; a Realism-only flag is disabled with "This option needs zones and is always on here" rather than silently ignored.
- **Comparability receipt:** after compare, a receipt card shows a grouped fingerprint (four groups of four), the flag count, and a stamp: a seal icon plus the word `Same as default` in green or `Differs` in amber with both fingerprints stacked. A `Copy receipt` button copies the plain-text version.
- **Map note:** above the Farm map a one-line note: "This season simulates zones and 1 m cells; the map below is a field-level sketch." When the engine publishes no spatial data, it flips to "Whole-field view only - per-cell detail is unavailable this season" instead of a fake grid.
- **NAV comparability panel (Compare screen):** beside the NAV chart, two small columns per run - NAV today, fingerprint prefix, ruleset - with the caption "Equal NAV does not prove an equal run. Same fingerprint and same ruleset do." A mismatch highlights the fingerprint row, never the NAV row.
- **Season report evidence card:** a "Ruleset evidence" section in the season recap listing Resolution, Hash neutrality, Physics gating, System order and NAV comparability, each `pass`, `fail` or `unavailable` with a one-line detail and a link to the receipt.
- **Primary flow:** start farm -> Rules card shows `Realism` resolved -> optionally open Advanced and toggle explicit flags -> "Compare with default" stamps `Same as default` -> Start farming -> HUD badge reads `Realism · scored` -> play -> season recap shows the evidence card.

## Data and server needs

- Add a typed `ruleset` block to `TurnContext` (or `SessionView`): `{ id, label, spatial: { cellM, zonesEnabled, gridEnabled }, fingerprint, defaultsMatch, flags: { key, value, source }[] }` sourced from the persisted run config, never recomputed in the UI.
- Publish `notices` on `TurnContext` (they exist in the observation at `observe.ts:1831` but are not forwarded) so downgrade and gating notices can be shown.
- Extend `CompareView` (`protocol.ts:355`) with `leftFingerprint`, `rightFingerprint`, `leftRuleset`, `rightRuleset` and `sameRuleset`, so the NAV panel can show both facts.
- Add a season-report route or projection with evidence rows `{ id, label, status: 'pass'|'fail'|'unavailable', detail, evidenceRef }`; if no route is added, compose the rows from existing manifest and score fields.
- Keep the fingerprint engine-owned: the UI displays a prefix and copies the full value; it never hashes state itself.
- No seed-bearing data is exposed; `rulesetId` is already allow-listed by `redact.ts:37`.

## Accessibility

- Ruleset options are radio cards with plain descriptions and a visible selected state, never a bare select of ids.
- Fingerprints are copyable, shown in short groups, and always accompanied by the word `same` or `differs`, not colour alone.
- The receipt stamp pairs an icon with a word; the amber difference state also uses a dashed border.
- Reduced motion swaps the seal stamp for a static stamp; sound is opt-in.
- Keyboard path: rules card -> advanced toggle -> compare -> receipt -> start; the receipt copy button is reachable and announces "Receipt copied" via `aria-live`.

## Player mental model and learnability

- **Prerequisites:** the student knows a season has physics settings and that a fingerprint identifies a run.
- **Likely misconception:** "Turning on every option adds realism." The Rules card must show that the flags are explicit spellings of the same defaults, and that Realism is the only ruleset.
- **First success:** toggling explicit flags and watching the receipt stamp `Same as default`.
- **Teaching order:** rules card, resolved values, advanced flags, receipt, map note, NAV comparison.
- **Safe practice:** a practice season where flags can be changed before start and the receipt updates live; nothing is committed until Start.

## Usability risks

- **The player believes explicit flags changed the season** - prevention: the resolved summary and the match stamp sit above Start; recovery: a `Reset to default` button in the receipt.
- **Equal NAV is read as equal runs** - prevention: the fingerprint column is always shown next to NAV; recovery: a `Mark for review` action that files both values.
- **Trust risk: the HUD says "Standard" while the run simulates zones and cells** - prevention: derive the badge from the resolved ruleset; recovery: the evidence card lists the label disagreement.
- **A mistyped ruleset id** - prevention: there is no free-text ruleset input; if one is ever added it must be a select; recovery: the inline error lists valid ids.

## Emotional experience and pacing

- **Before:** uncertainty about hidden settings and whether two seasons are comparable.
- **During:** calm confirmation as each setting resolves to a visible value.
- **After:** trust that the season and its comparison are honest.
- **Peak and ending:** the receipt stamping `Same as default` is the peak; the ending is a clean evidence card. Remove the nagging doubt about hidden settings.

## Juice and feedback moments

- **Flags resolve** (level 1): each resolved row settles with a check mark; reduced motion: static check; sound: none.
- **Receipt matches** (level 2): a seal stamps `Same as default` once; reduced motion: static seal; sound: one soft tone, opt-in.
- **Receipt differs** (level 2): the seal splits amber and both fingerprints stay on screen; reduced motion: static; sound: a low note, opt-in.

## Open questions

- Should explicit flags be visible to students at all, or only to instructors?
- Is a fingerprint meaningful to a student without an explainer, or should the receipt lead with the words "same settings"?
- When NAV matches but the fingerprint differs, what should a student do next - who reviews it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Rules card shows the resolved ruleset, detail and zones before Start, each marked resolved.
- [ ] Explicit flags resolve to the same settings as the implicit default, shown before Start with a match stamp.
- [ ] The season fingerprint is identical with and without explicit flags, and both are shown when they differ.
- [ ] The HUD ruleset badge is derived from the resolved config, never hardcoded.
- [ ] Equal NAV with different fingerprints is shown as two distinct facts.
- [ ] A Realism-only option is disabled with a reason, not silently ignored.
- [ ] The evidence card rows are pass, fail or unavailable.

## Core dependencies (out of scope)

- Ruleset parsing, spatial config resolution, system order and hashing are engine-owned (`run-config.ts`, `tick.ts`).
- The physics definitions behind zones and cells are engine-owned; the UI only displays the resolved configuration.
- The fingerprint function is engine-owned and is never recomputed by the UI.
