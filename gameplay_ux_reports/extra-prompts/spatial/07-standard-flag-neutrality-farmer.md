# Standard-flag-neutrality farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/07-standard-flag-neutrality-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the engine now has a single `realism_v1` ruleset and no Standard mode or flag model to be neutral about (`advanced-systems-state.ts:17-18`, `run-config.ts:241`), so the Rules card, explicit-flag toggle, comparability receipt and fingerprint comparison cannot be built from the current run surface; only a ruleset badge and a post-hoc mixed-ruleset warning exist (`farm-summary.tsx:276-286`, `CompareScreen.tsx:134-150`).

## What the prompt asks for

- Season setup's Rules card showing the resolved ruleset, map detail and zones as resolved values, with an Advanced toggle for explicit Standard flags.
- A Comparability receipt carrying the season fingerprint, the flag set, a "matches default" stamp and a copy action, shown before Start and kept as the summary receipt.
- Identical resolution for explicit Standard flags and the implicit default, plus hash neutrality (same fingerprint) and physics neutrality (no rasters, zones or cell physics).
- Realism-only options disabled with a visible reason under Standard, and an unknown ruleset rejected with the valid list rather than a free-text guess.
- A Standard map note ("zones and cells are not simulated here") and no zone overlay in a Standard season.
- A NAV comparability panel showing NAV and fingerprint for two runs side by side, with "equal NAV does not prove an equal run".
- A Season report Ruleset evidence card with pass, fail or unavailable rows for resolution, hash neutrality, physics gating, system order and NAV comparability.
- An AI cockpit job view showing the resolved ruleset, flags passed and the season fingerprint.
- Safe practice: flags can change before Start and the receipt updates live; reset restores "matches default".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Resolved ruleset in season setup | no | no | no | The start screen offers only farm name, farmer, horizon, seed and blind seed (`start-farm-screen.tsx:90-140`); `CreateSessionRequest` has no ruleset, difficulty or spatial field (`protocol.ts:966-981`) |
| Explicit Standard flags | no | no | no | `RulesetId` is the single literal `'realism_v1'` (`advanced-systems-state.ts:17-18`); `RunConfigSelection` flags exist only engine-side (`run-config.ts:23-53`) |
| Ruleset visible on the season summary | yes | partial | partial | HUD "Run details" badge (`farm-summary.tsx:276-286`), History desk row (`history-desk.tsx:609-610`), run manifest row (`RunDetail.tsx:288`) |
| Unknown ruleset rejected with valid list | no | no | no | There is no ruleset input to reject; the type admits one value (`advanced-systems-state.ts:18`) |
| Realism-only option disabled with a reason | no | no | no | No option surface exists anywhere in the dashboard |
| Compare current settings with default | no | no | no | No comparability receipt; the closest artifact is the copyable catalog pin chip (`farm-summary.tsx:308-321`) |
| Season fingerprint | partial | partial | partial | Manifest `stateHash` (`RunDetail.tsx:303`), journal state hash (`integrity-plan.ts:417-423`), but `SessionView` carries no fingerprint (`protocol.ts:1001-1035`) |
| NAV comparability panel | partial | partial | no | NAV in the HUD (`view-model.ts:357-363`), NAV residual card (`integrity-desk.tsx:1004-1024`), mixed-ruleset alert on Compare (`CompareScreen.tsx:134-150`); no fingerprint column |
| Standard map note and no zone overlay | no | no | no | FarmBoard is a card grid with no zone layer (`farm-board.tsx:481-585`); no ruleset note is rendered |
| Season report Ruleset evidence card | no | no | no | Spatial evidence rows cover LOD, day close and strips only (`season-recap.ts:589-759`) |
| AI job view with ruleset, flags, fingerprint | no | no | partial | Manifest card shows ruleset, catalog and state hash in Runs detail (`RunDetail.tsx:277-305`); `JobView` carries none (`protocol.ts:833-846`) |

Legend: yes = the mode can do this today; partial = a fragment exists but not the player-facing requirement (a raw tool read or an evidence row counts as partial); no = nothing in that mode.

## Gaps

- The Standard ruleset no longer exists: `run-config.ts:241` hard-codes `rulesetId: 'realism_v1'`, `sessions/manager.ts:1238` does the same for sessions, and `run-manifest.ts:65` writes it into every manifest. The prompt's neutrality guarantees have no subject until a ruleset model returns.
- No rules card or flags form exists in Guided Farm, Manual or the Office. The start screen (`start-farm-screen.tsx:90-140`) and `CreateSessionRequestSchema` (`protocol.ts:966-981`) expose no ruleset, difficulty or spatial setting, so a player cannot express an explicit flag at all.
- No season fingerprint reaches the game surface. `TurnContext.session` publishes `rulesetId`, `difficulty`, `observability`, `catalogHash` (`protocol.ts:1001-1035`) but no state or config fingerprint, so the receipt and the NAV comparison have nothing to compare.
- The only comparability guard is retrospective: Compare warns "These runs were played under different rulesets ... not comparable as a ranking" after two runs are chosen (`CompareScreen.tsx:141-150`), with no fingerprint beside NAV (`CompareScreen.tsx:153-201`).
- The HUD badge prints the raw id `realism_v1 · standard` (`farm-summary.tsx:280-285`), which reads as an internal token, not "the physics settings for the season".
- The NAV residual card states that opening NAV and settled deltas are not published, so it "can only check the identity, not tie out to a season summary" (`integrity-desk.tsx:1020-1024`). Equal NAV with a different fingerprint cannot be surfaced.
- No zone layer or Standard note exists on the farm map (`farm-board.tsx:481-585`), so the "no zones in Standard" guarantee is invisible rather than explained. `spatial.zonesEnabled` is a config field (`advanced-systems-state.ts:26`) with no player-facing read.
- `glossary.ts` has no entry for "ruleset", "fingerprint" or "cell size", so first use has no explainer.

## Proposed UX

- **Rules card (season setup, one layer down from the start form):** two radio cards, "Realism" and "Standard", each with a plain sentence ("Standard: whole-field physics, no zones or cells"; "Realism: 1 m cells, zones and variable rate"). Under the chosen card, a resolved list: map detail (`1 m`), zones (`on`/`off`), livestock detail, difficulty and observability, each with a value, a source chip (`default` or `explicit`) and a unit. An `Advanced` disclosure reveals the explicit flags as switches.
- **Comparability receipt:** pinned above the Start button. Shows the short season fingerprint in groups of four, the flag count, and a stamp `matches default: yes` (seal) or `differs` (split amber). A `Copy receipt` action copies plain text: ruleset, flags, fingerprint. Start is enabled with a differing receipt but the stamp stays amber and the button reads `Start anyway`.
- **Standard map note:** on the Farmstead board when zones are off, a one-line note under the header: "Standard seasons keep whole-field physics. Zones and cells are not simulated here." with a `Switch to Realism` link.
- **NAV comparability panel (Compare):** two columns per run with NAV, fingerprint prefix and ruleset; the sentence "equal NAV does not prove an equal run" appears whenever the fingerprints differ, and both values stay visible with no combined rank.
- **Ruleset evidence card (Season report):** rows `Resolution`, `Hash neutrality`, `Physics gating`, `System order`, `NAV comparability`, each `pass`, `fail` or `unavailable` with one-line detail; a capped notice slice is disclosed.
- **Primary flow:** open season setup -> Rules card shows Standard resolved -> toggle every explicit flag -> receipt still says "matches default" with the same fingerprint -> Start -> summary keeps the receipt -> Compare two runs shows equal NAV with different fingerprints as two facts -> the evidence card records the drift.

## Data and server needs

- A ruleset/flag selection on `CreateSessionRequest` (`protocol.ts:966-981`) that feeds `RunConfigSelection` (`run-config.ts:23-53`); today no route passes it and sessions pin `realism_v1` (`sessions/manager.ts:1238`).
- A resolved-config projection on `SessionView` or `TurnContext`: `{ rulesetId, label, flags: [{ key, label, value, source, unit }], fingerprint, matchesDefault }`, computed engine-side.
- An engine-owned season fingerprint (a canonical hash over resolved config plus seed) surfaced read-only; the UI must never recompute it.
- `spatial.zonesEnabled` and the resolved `cellM` on the session payload so the map note and the Rules card agree with the run (`advanced-systems-state.ts:26-30`).
- A ruleset evidence slice in the season report feed, following the existing `season-recap.ts` row contract (`pass | fail | unavailable`).
- Compare needs the fingerprint and ruleset per side in `CompareView` beside NAV (`CompareScreen.tsx:134-150`).
- If Standard returns, the engine must publish the gating decision per field (`zones off`, no rasters) rather than the UI inferring it.

## Accessibility

- Ruleset options are radio cards with sentences, never a dropdown of ids; the selected card is announced with its resolved list.
- Fingerprints are copyable, shown in short groups with the full value in `title` and an accessible name; a prefix is enough for the comparison view.
- "Matches default" carries an icon and the words; the stamp's accessible name is the full sentence, not a checkmark.
- Reduced motion: the receipt stamp is static and Start's state change is instant; sound is opt-in.
- At 360 px the rules cards and NAV columns stack with no horizontal overflow; flag switches are 44 px targets.
- Axe-clean on season setup and the receipt; the NAV comparison table has a caption naming both runs.

## Player mental model and learnability

- **Prerequisites:** the student knows a season has settings and that two runs can be compared.
- **Likely misconception:** "Turning on every option adds realism." The Rules card corrects it: under Standard the options are explicit defaults, and Realism is a separate card.
- **First success:** toggling every explicit flag and watching the receipt stay on "matches default".
- **Teaching order:** rules card, resolved list, receipt stamp, map note, comparison.
- **Safe practice:** a practice season; flags can change before Start and the receipt updates live.

## Usability risks

- **The player believes explicit flags changed the season** - prevention: the resolved list and match stamp; recovery: `Reset to default`.
- **Equal NAV hides fingerprint drift** - prevention: both columns are always shown together; recovery: mark the run for review.
- **Trust risk: zone overlays appear under Standard** - prevention: the gated layer plus the map note; recovery: switch ruleset.
- **A disabled Realism-only flag gives no reason** - prevention: the reason sits under the switch; recovery: a link switches the ruleset.
- **A truncated fingerprint makes two runs look equal** - prevention: prefix plus length, full value on demand; recovery: the comparison shows both full values.

## Emotional experience and pacing

- **Before:** uncertainty about settings that are not on screen.
- **During:** calm confirmation as each resolved value settles.
- **After:** trust that the season is comparable or clearly not.
- **Peak and ending:** the receipt stamping "matches default" is the peak; the ending is a clean summary that keeps the receipt. Remove the nagging doubt about hidden settings.

## Juice and feedback moments

- **Flags resolve** (level 1): the resolved list settles with a check; reduced motion: static; sound: none.
- **Receipt matches** (level 2): a seal stamps "same as default"; reduced motion: static seal; sound: one soft tone, opt-in.
- **Receipt differs** (level 2): the seal splits amber with both values; reduced motion: static; sound: a low note, opt-in.
- **Comparison drift** (level 1): the two fingerprint columns tint apart once; reduced motion: static tint; sound: none.

## Open questions

- Should explicit flags be visible to students at all, or only to instructors?
- Is a fingerprint meaningful to a student without an explainer, or should it be a "season id" in plain words?
- When NAV matches but the fingerprint differs, what should a student do next?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Explicit Standard flags resolve to the same settings as the implicit default, shown before Start.
- [ ] The season fingerprint is identical with and without explicit Standard flags.
- [ ] No zone or cell overlay appears in a Standard season, and the reason is visible.
- [ ] A Realism-only option is disabled with a reason under Standard.
- [ ] Equal NAV with different fingerprints is shown as two distinct facts.
- [ ] An unknown ruleset is rejected with the valid choices.
- [ ] Every resolved setting is a labelled control with its value, source and units; the ruleset is a radio card, never a free-text id.
- [ ] The receipt (resolved ruleset, fingerprint, matches-default stamp) is visible before Start and remains as the season summary receipt.
- [ ] No internal flag name or ruleset id appears on the card; explicit flags read as plain sentences.
- [ ] At 360 px there is no horizontal overflow, switches are 44 px, and axe is clean on setup.
- [ ] A test names the behaviour: toggling every explicit Standard flag leaves the fingerprint unchanged and the receipt says "matches default".

## Core dependencies (out of scope)

- Ruleset parsing, spatial config resolution, system order and hashing are engine-owned (`run-config.ts`, `systems.ts`, `tick.ts`).
- The Standard and Realism physics definitions are engine-owned; the UI may only display the resolved configuration.
- The fingerprint function is engine-owned and is never recomputed by the UI.
- Reintroducing a second ruleset (or a flag model) is an engine/architecture decision, not a dashboard one.
