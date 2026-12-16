# Observability-fidelity farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/10-observability-fidelity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - observation fidelity is a real, deterministic, prompt-only transform and Guided Farm already names the active level and warns that records may be withheld, but there is no player-facing detail control in Guided or Manual, no before/after proof that the farm did not move, no payload viewer outside developer mode, and no mismatch report.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/10-observability-fidelity-farmer.e2e.ts` · 12 expected · 0 unexpected · 0 flaky · 198 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Changing the detail level never changes cash, fields, work orders or tool results | gap holds | gap: Guided Farm has no View detail control, no summary strip and no way to change a detail level, so the invariance cannot be exercised [assertion: Error: expect(locator).toBeVisible() failed] |
| The "what changed" card lists view changes only | gap holds | gap: there is no "what changed" card and no fidelity change to describe - the only fidelity mention is the observation fidelity badge in the farm summary [assertion: Error: expect(locator).toBeVisible() failed] |
| A mismatch between view and farm record is surfaced, not hidden | gap holds | gap: no mismatch banner exists; the view is rendered directly from the turn context with no comparison against the farm record - F6 shows the missing level can even leave counts and basis ids pointing at dropped records [assertion: Error: expect(locator).toBeVisible() failed] |
| The player can revert to the default view in one action | gap holds | gap: there is no fidelity setting to revert and no "Revert to default" action [assertion: Error: expect(locator).toBeVisible() failed] |
| No call id, tool name or raw JSON appears on the settings surface; the payload viewer… | gap holds | gap: there is no settings surface and no tool payload viewer - tool results are not openable as labelled payloads; F5 shows paid get_advice is exempt from projection anyway and F8 reports it as read-only in ToolView [assertion: Error: expect(locator).toBeVisible() failed] |
| The selector is a labelled radio group with the current stop in text and the default… | gap holds | gap: no View detail radio group exists (no Concise / Standard / Detailed stops) [assertion: Error: expect(locator).toBeVisible() failed] |
| A hidden value at a lower level is announced as hidden and unchanged, with the path to… | gap holds | gap: the engine injects honest notes ("N records are missing", "Alerts may be ambiguous", observability.ts:190-209, 231-238) but they never reach the player, and no "hidden at this level - value unchanged" note exists [assertion: Error: expect(locator).toBeVisible() failed] |
| A mismatch report carries the field, both unit-labelled values, the level and the day… | gap holds | gap: there is no mismatch report control and no receipt carrying a field, two values, a level and a day [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the selector and summary strip have no horizontal overflow, targets are 44… | gap holds | gap: there is no selector, summary strip or payload viewer to measure, and the dock controls are below 44 px [assertion: Error: every target is at least 44 px tall] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- A fidelity control that lets the player pick a detail level for the view.
- A one-line note: "this changes what you see, not what is true".
- After a change, the farm summary, tool results and cash verifiably identical.
- A leak - a level that changes a payload, alert or settled value - flagged, not hidden.
- One-action revert to the default view.
- The feature stays quiet: a comfort setting, not a minigame.
- A three-stop selector (Concise, Standard, Detailed) with the current stop named in text.
- A "what changed" card listing view elements only, and a pinned summary strip.
- A tool payload viewer labelled with tool and day, identical at every level.
- A mismatch banner with both values, a report button and a journal receipt.
- Manual and cockpit briefs, with the cockpit labelling which view the model saw.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Choose a detail level | no | no | partial | Only the AI job form has an observability select (`AIScreen.tsx:683-700`); Settings shows a read-only server row (`SettingsScreen.tsx:91-94`); `StartFarmScreen.tsx:45-62` and `PlayScreen.tsx:283-301` never send it |
| Explain "view only, farm unchanged" | partial | no | no | The HUD badge and warning exist (`farm-summary.tsx:287-300,373-380`); the AI select has no helper text |
| Verify summary, tools and cash unchanged | no | no | no | Nothing captures a before/after snapshot; the HUD is a per-turn render (`farm-summary.tsx:196-250`) |
| Catch and flag a leak | no | no | no | No mismatch banner or report path exists in `src/_astro` |
| Revert to the default view | no | no | partial | The AI select can be reset to "default" before starting (`AIScreen.tsx:693-699`); no post-run revert |
| Quiet comfort setting | partial | no | partial | Display preferences exist (`SettingsScreen.tsx:111-148`); fidelity is a read-only config row, not a preference |
| Manual fidelity select | no | no | no | The Play form has practice, seed, blind seed and days only (`PlayScreen.tsx:376-429`) |
| Payload viewer per call | no | partial | no | Inbox entries can hold `raw` and `details` (`protocol.ts:3223-3245`) but the raw block is developer-only (`journal-panel.tsx:456-470`); `EvidenceDrawer` shows structured evidence, not tool payloads |
| What changed card | no | no | no | No component lists view-only changes |
| Cockpit labels the model's view | no | no | partial | `RunDetail.tsx:290-293` shows the manifest level as a row, not beside the prompt or payloads |
| Mismatch receipt in journal | no | no | no | No report action or receipt |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- The engine contract is strong: `runner/observability.ts:1-8` documents a deterministic, read-only, seed-addressed transform that never includes or mutates farm state; `applyObservability` returns the input unchanged at `full` (`:185-190`), and `applyAgentObservability` (`:342-366`) is applied only to agent-facing read data (`runner/dispatcher-transcript.ts:72`).
- The level's published knobs are stored but never used: `noisePct`, `delayHours`, `missingRecordPct` and `ambiguousAlertPct` are resolved into the run config (`engine/run-config.ts:298-302`), yet the transform uses hard-coded magnitudes and a fixed 0.2 omission threshold (`observability.ts:104-116,158,380-382`). The label and the applied behaviour can therefore disagree.
- The HUD badge reads `context.session.observability`, which comes from the run config (`sessions/manager.ts:642,675`; `protocol.ts:997`). A session created with `observability: 'missing'` - accepted by the request schema (`protocol.ts:825-830,939`) - drops that value from the run (`manager.ts:1344-1347`) while still applying it as prompt masking (`manager.ts:590-592`), so the badge can read "full" while records are being omitted.
- Difficulty silently sets the level - standard `full`, hard `noisy`, stress `delayed` (`runner/difficulty.ts:49,60,72`) - and no screen explains that a harder tier changes the reporting, not the farm.
- The honest notes the transform injects ("Alerts may be ambiguous", "N records are missing") never reach the player (`observability.ts:190-209,231-238,266-273`); the HUD warning is generic (`farm-summary.tsx:373-380`).
- Guided Farm and Manual have no control at all; the Settings row is server configuration, not a view control (`SettingsScreen.tsx:42-104`).
- There is no comparison surface and no mismatch path; the payload viewer is developer-only, and no tool result carries the fidelity level that produced it.

## Proposed UX

- **Settings > Display preferences > View detail**: a radio group of three stops - Concise, Standard, Detailed - described as "how much the screen shows", not as the run's fidelity. Concise hides secondary units and long help, Standard is today's view, Detailed adds bands, sources and raw values. Below it, a fixed note: "This changes what you see, not what is true. Fields, cash and work orders stay identical."
- **A separate, read-only "Observation fidelity" line** where the HUD badge lives: "This run reports at noisy fidelity - readings carry noise bands and some records may be missing. The farm is unchanged." The level is engine-owned and never presented as a player preference.
- **Pinned farm summary strip** while the selector is open: fields, cash, work orders and animals as a small table with headers, staying fixed as the detail level changes so identical values are visible in place.
- **What changed card** after a switch: "Map labels now show units · confidence band hidden. Farm state unchanged." with the unchanged line in bold.
- **Tool payload viewer**: from any inbox entry or result card, "View result" opens a labelled panel (tool in farmer words, day, fidelity level) showing the payload exactly as returned, with the footer "The same result at every detail level."
- **Mismatch banner**: when a rendered value disagrees with the turn context, a banner with an icon and words shows both values ("Screen says cash $12,400; farm record says $12,410") plus "Report this". A report files a journal receipt with a reference id and leaves the view usable.
- **Primary flow:** open Settings -> read the note -> switch to Concise -> watch cards re-render while the strip stays put -> open a payload -> switch back to Standard.
- **Empty state:** "No comparison yet. Change the detail level to see what does - and does not - move."
- **Cockpit:** "Model view: noisy" beside the prompt and payloads, with a separate "Your view: Standard" label so the two are never conflated.

## Data and server needs

- Type `SessionView.observability` as the published union plus `'missing'` (`protocol.ts:997`) and report the level actually applied to the turn, not only the run config (`manager.ts:590-592,642-675`).
- Surface the `observability` notes from the observation (`observability.ts:190-209,231-238,266-273`) in the notice area instead of dropping them.
- Use the catalog's `noisePct`, `delayHours`, `missingRecordPct` and `ambiguousAlertPct` (`run-config.ts:298-302`) in the transform, or remove them from the run config so the label matches behaviour.
- A mismatch report needs a small server route or journal entry kind storing level, field, view value and canonical value.
- A per-run fidelity label is already persisted (`persistence/run-manifest.ts:19-29`; `RunDetail.tsx:290-293`); add it to the transcript entry view so each call can be attributed.

## Accessibility

- The selector is a labelled radio group with the current stop in text, not a slider.
- Detailed mode adds to the plain-language summary and never removes it; contrast holds at every level.
- The mismatch banner pairs an icon with words and is announced through a polite live region.
- The summary strip is a table with headers so a screen reader can compare rows; values keep units and tabular figures.
- Reduced motion: switching levels snaps or cross-fades only when the OS setting allows; the strip never animates.
- "Fidelity" is explained once as "how much detail the view shows", with a glossary entry.
- At 360 px the selector, what-changed card and strip stack in one column with no horizontal overflow; stops and Report are 44 px targets; axe reports no serious or critical violations with the payload viewer open.

## Player mental model and learnability

- **Prerequisites:** a display setting should not change the game, and a harder difficulty may reduce what is reported.
- **Likely misconception:** "More detail gives me an advantage." The card says the opposite: the farm and the tool results are identical.
- **First success:** switching to Concise and seeing the summary strip stay exactly the same.
- **Teaching order:** what the control does -> what changes -> what does not -> how to check -> how to revert.
- **Safe practice:** Practice runs (`PlayScreen.tsx:398-405`) let a student toggle freely; in a scored run the toggle is safe because it is view-only.

## Usability risks

- **The player assumes a detail level changes outcomes** - prevention: the view-only note and the pinned strip; recovery: the comparison shows identical state.
- **A hidden confidence band is mistaken for a missing value** - prevention: a note says "hidden at this level - value unchanged" with where to see it; recovery: switch to Detailed.
- **A real leak is dismissed as a display quirk** - prevention: the mismatch banner is prominent and names the field; recovery: one report files it with the level and both values.
- **Trust risk: the model's view is mistaken for the player's** - prevention: separate labels for the run's fidelity and the reviewer's view; recovery: the run detail shows both.

## Emotional experience and pacing

- **Before:** mild curiosity about a settings knob, or unease that detail changes the game.
- **During:** the quiet satisfaction of a change exactly as big as promised.
- **After:** confidence - the farm feels stable under the glass.
- **Peak and ending:** the peak is the before/after strip proving nothing moved; the ending is a setting the player forgets because it is trustworthy. Remove the worry that changing the view could change the farm.

## Juice and feedback moments

- **Level changed** (level 1): the view settles with a small cross-fade; reduced motion: instant; sound: none.
- **Summary confirmed identical** (level 1): the "unchanged" row ticks once; reduced motion: static tick; sound: none.
- **Mismatch reported** (level 2): the banner stamps "reported" with a reference id; reduced motion: static stamp; sound: none.

## Open questions

- Should players ever control the run's fidelity in a scored run, or is it an operator setting that Guided Farm merely explains?
- Does a "what changed" card reduce confusion, or is it noise for a comfort setting?
- How should a mismatch be reported without alarming a student who cannot fix it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Changing the detail level never changes cash, fields, work orders or tool results.
- [ ] The "what changed" card lists view changes only.
- [ ] A mismatch between the view and the farm record is surfaced, not hidden.
- [ ] The player can revert to the default view in one action.
- [ ] The run's observation fidelity is labelled with what it withholds, separately from the player's own view detail.
- [ ] The payload viewer opens from a result card and is labelled in farmer words with the day and the same result at every level.
- [ ] At 360 px the selector and strip have no horizontal overflow, targets are 44 px, and axe is clean with the payload viewer open.

## Core dependencies (out of scope)

- Fidelity transformation is engine-owned (`runner/observability.ts`) and applies to the prompt view; the UI reflects the level it is given and never applies its own perturbation.
- Canonical state, tool payloads and settlement are engine-owned; the UI compares and displays them but does not recompute them.
- Persisting the mismatch report needs a small server route; the audit trail belongs beside the run manifest.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
