# Observability-fidelity farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/10-observability-fidelity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported - the dashboard can show a run's observation fidelity in the Guided Farm HUD and in a run manifest, but it has no player-facing detail control, no before/after proof that the farm did not move, no mismatch banner or report path, and no player payload viewer. The prompt also quietly conflates two different things: a *view detail* setting (how much the screen shows, which must never change a tool result) and the benchmark's *observation fidelity* (noisy/delayed/missing readings, which exists precisely to change what read tools and the model report). The product currently has only the second, and only partially.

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
| Choose a detail level for the view | no | no | partial | Only the AI job form has a run-level observation select (`AIScreen.tsx:522-544`); no view-detail store exists (`ui-state.ts:39-95`); the Settings row is read-only server config (`SettingsScreen.tsx:129-132`) |
| Explain "view only, farm unchanged" | partial | no | no | The HUD badge title and withheld-record warning exist (`farm-summary.tsx:292`, `:371-377`); no view-only note, and the warning describes run observation, not a display setting |
| Verify summary, tools and cash unchanged | no | no | no | Nothing captures a before/after snapshot; the HUD renders per turn (`farm-summary.tsx:187-394`); the journal witness is per dispatched call (`GameScreen.tsx:556-581`) |
| Catch and flag a leak | partial | partial | partial | Local mismatch states exist (`settlement-desk.tsx:590`, `farm-desk.tsx:439`, `lens-library.tsx:21`) and the integrity desk reconciles NAV (`integrity-desk.tsx:1003-1017`), but there is no fidelity mismatch banner or report path |
| Revert to the default view | no | no | partial | The AI select can be cleared before launch (`AIScreen.tsx:537-542`); display preferences have no reset (`SettingsScreen.tsx:169-212`) |
| Quiet comfort setting | partial | no | partial | Display preferences are plain toggles (`SettingsScreen.tsx:169-212`); no fidelity preference exists |
| Manual fidelity select | no | no | no | The start form has participant, days, practice, seed, blind seed (`PlayScreen.tsx:411-458`); the API accepts `observability` (`protocol.ts:1033-1048`) but the form never sends it (`PlayScreen.tsx:317-325`) |
| Tool payload viewer labelled with tool and day | partial | partial | partial | The journal opens last-turn details (`journal-panel.tsx:403-428`); the inbox shows text/raw/details (`inbox-card.tsx:123-163`) but no day (`protocol.ts:3731-3750`); journal raw stays developer-only (`journal-panel.tsx:583-591`); the cockpit transcript lists call names only (`RunDetail.tsx:71-92`) |
| Cockpit labels the model's view separately | no | no | partial | A manifest row only (`RunDetail.tsx:369-372`), and the job summary prints the CLI flags, `--observability <level>` among them when set (`live-output.tsx:93`); no prompt view |
| Selector is a labelled radio group with the current stop in text | no | no | no | No selector; the shared `Choice` is a row of buttons, not radios (`SettingsScreen.tsx:710-742`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`/HUD; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

Resolved since the last run: the Guided Farm no longer applies the session-only `missing` level while the HUD badge reads `full` - the server drops `missing` from the run config, the tool session and the day options (`manager.ts:1351-1354`, `manager.ts:593-595`, `manager.ts:963-965`), so the old "badge can read full while records are omitted" finding no longer reproduces there. Raw tool output is also no longer developer-only everywhere: the last turn's per-call details open in the journal without dev mode (`journal-panel.tsx:403-428`), and the Manual inbox shows `raw` for every entry (`inbox-card.tsx:142-151`). The HUD warning is more specific too - it now says "A missing value is not zero" (`farm-summary.tsx:373-377`). The rest of the old findings still reproduce, and the label problem survives in the AI cockpit in a different form (second finding below).

**[High] No mismatch banner or report path exists, and the UI already tells the player to report mismatches it cannot file.**
`coverage-receipt.tsx:221-234` renders "Progress is unchanged - report this" as plain text with no button, and there is no mismatch or report route under `src/_elysia/app/src/routes` (the "report" routes are run/season artifacts, `runs.ts:655`). The journal is browser-local (`language.ts:1235-1268`), so a "receipt" today would not leave the machine. Worse for this feature: in a noisy or delayed session the player can see two values for the same thing - the canonical dashboard (`observation.ts:5470-5476`) and a projected read-tool result (`dispatcher-transcript.ts:72-80`) - and no surface distinguishes "expected at this level" from "a real leak". The settlement and farm-board mismatch badges (`settlement-desk.tsx:590`, `farm-desk.tsx:439`) are local verdicts, not reports.

**[High] The cockpit's fidelity label can name a different level than the model saw.**
`AIScreen.tsx:537-542` offers `missing`; the season path keeps `missing` out of the run config (`attempt.ts:473-485`) but passes it to the prompt session (`attempt.ts:511-523`). The manifest row the cockpit renders is derived from the run config (`run-provenance.ts:65-75`, `run-manifest.ts:83-97`, `RunDetail.tsx:369-372`, `runs.ts:120-122`), so RunDetail can read "Observability: full" for a run whose prompt and read-tool payloads were masked at `missing`. `buildAttemptProvenance` also omits `missing` from the result provenance (`attempt.ts:409-411`). This is the "never hide a leak" rule applied to the benchmark's own label.

**[High] Guided Farm and Manual have no player-facing detail control; the only fidelity control is buried in the AI job form.**
There is no view-detail store (`ui-state.ts:39-95`); the HUD's Run details only displays (`farm-summary.tsx:267-296`); the game tray has no Settings panel (`GameScreen.tsx:1016-1154`); the Settings page's Observability row is read-only server config (`SettingsScreen.tsx:129-132`); and the Play and Start-farm forms never send observability (`PlayScreen.tsx:317-325`, `start-farm-screen.tsx:44-55`) even though `CreateSessionRequest` accepts it (`protocol.ts:1033-1048`). The prompt's "Settings drawer" does not exist inside the game at all.

**[High] There is no before/after proof and no "what changed" card.**
The HUD shows the values (`farm-summary.tsx:187-394`) and the Office KPI header shows settled cash, debt and NAV (`office-dialog.tsx:314-331`), but nothing snapshots them when a setting changes; the journal witness is per dispatched call (`GameScreen.tsx:556-581`); and no component lists view-only changes. The integrity desk's advisory ledger is the only "state before = after" witness (`integrity-plan.ts:585-626`, `integrity-desk.tsx:983-991`), and it is unrelated to fidelity.

**[Medium] The HUD fidelity surface is hidden, and its warning describes a degraded view the human player does not have.**
The badge sits inside a collapsed Run details popover (`farm-summary.tsx:267-296`), and the warning (`farm-summary.tsx:371-377`) says records are withheld, noisy or delayed - yet the human TurnContext is built from the canonical observation (`observation.ts:5470-5476`). Only read-tool results (`dispatcher-transcript.ts:72-80`) and the AI prompt (`prompt.ts:540-543`) are projected. The warning should name the channel and say that the dashboard itself shows the farm record.

**[Medium] The engine's honest notes never reach the player.**
`applyObservability` writes level-specific notes ("Field moisture, temperature, GDD and herd readings carry published noise bands", "Current-day postings and events are withheld", "N record(s) are missing from this report") at `observability.ts:202-209`, `:231-238` and `:266-273`, but neither `TurnContext` (`protocol.ts:4723-4788`) nor `SessionView` (`protocol.ts:1072-1106`) carries them. The frontend renders only the generic HUD warning (`farm-summary.tsx:371-377`).

**[Medium] The create-session API accepts `missing`, but Guided Farm silently ignores it.**
`CreateSessionRequest` allows it (`protocol.ts:1039`), yet HumanSession drops it from the run, the tool session and the day options (`manager.ts:1351-1354`, `:593-595`, `:963-965`), after which the HUD reports the run config, which is `full` (`manager.ts:641`, `:674`). The catalog has no `missing` level (`modes.json:32-60`) and `FALLBACK_OBSERVABILITY` has no entry for it (`run-config.ts:167-196`). An API client that asks for Missing gets Full with no notice - and if the Play form ever offers it, the same silent drop would apply.

**[Medium] Manual has no fidelity surface at all, even for a session created through the API.**
The header badges (`PlayScreen.tsx:481-500`) list autonomy, status, day, rounds, seed, cash, debt and NAV - not observability - and the form (`PlayScreen.tsx:411-458`) cannot set it. A session created with `noisy` gives the Manual player projected read results with no label.

**[Medium] Difficulty silently changes the observation level in the AI form.**
Difficulty and Observability sit side by side in Advanced (`AIScreen.tsx:589-604`, `:522-544`) with no helper text; a blank observability takes the tier default (`run-config.ts:214-215`, `modes.json:10,19,28`). Choosing "hard" therefore yields noisy readings without saying so - the "a harder tier changes reporting, not the farm" explanation the prompt asks for is absent.

**[Low] Raw ids and CLI text leak on the fidelity-adjacent surfaces, and fidelity is not in the glossary.**
The guard strip prints `lock.tool` (`farm-summary.tsx:123`, pinned by `farm-summary.test.ts:270-296`); the journal inbox prints `entry.tool` (`journal-panel.tsx:533`); Manual's Last turn prints `result.name` (`PlayScreen.tsx:682-684`); the cockpit job summary prints the CLI flags, `--observability <level>` among them when set (`live-output.tsx:93`, `kinds.ts:63-66`). Neither `glossary.ts` nor `language.ts` has a fidelity or observability entry.

**[Low] There is no one-action revert, and the existing choice buttons are below the 44 px target.**
Display preferences have no reset (`SettingsScreen.tsx:169-212`); the only Reset is Ollama-specific (`SettingsScreen.tsx:599-603`). The shared `Choice` buttons are `px-2 py-1 text-xs` (`SettingsScreen.tsx:730`), and dock buttons are similarly small (`action-dock.tsx:67`), so a new radio group cannot simply reuse them.

## Proposed UX

- **Two named concepts, never one badge.** "Your view" is a display preference (Concise / Standard / Detailed). "Model view" is the run's observation fidelity (full / noisy / delayed / missing) and belongs in the HUD's Run details and the cockpit, not in display settings.
- **Where the view control lives:** Settings > Display preferences gets a "View detail" fieldset with a legend and three real radio inputs - Concise, Standard, Detailed - each with a one-line description ("Concise hides secondary units and help text; Detailed adds bands, basis chips and raw results"). The current stop is named in text. Standard is the default and the "Reset view" button is one action away. The HUD's Run details popover mirrors the same radio group under a "View" heading so the player does not have to leave the farm.
- **A bounded scope for each stop, listed before the change:** Concise hides HUD secondary lines, weather detail, badge titles, help text and the journal's raw block; Standard is today's view; Detailed adds confidence bands where the engine publishes them, basis chips, the per-call witness and the payload viewer. No stop ever changes a canonical number, a tool result, a work order or cash.
- **What changed card:** after a stop change, a small card under the HUD lists only view elements that moved ("Map labels now show units", "Confidence band hidden - value unchanged at Detailed") and ends with a bold "Farm state unchanged". It is plain text, not a celebration.
- **Summary strip:** while the selector is open, pin a compact table with headers - Field, Cash, Debt, Work orders, Animals - read from `context`/`session` (`farm-summary.tsx:187-394`, `office-dialog.tsx:314-331`). Snapshot on open and compare on change. If a value changes while the panel is open for an unrelated reason, label it "changed by the farm at day N, not by the view" so the proof is not a lie.
- **Payload viewer:** from any journal or inbox card, "Open result" opens a labelled panel - tool in farmer words, day, phase, level - with "as reported" and, where the canonical record has the same field, "farm record" side by side. The footer "same at every level" is shown only when both values come from the stored canonical payload; for projected read results it says "reported at <level>" instead. Escape and a visible Close return focus to the card; at 360 px it is a bottom sheet.
- **Mismatch banner:** classify rather than cry wolf. If the level is not full and the two values differ only where that level is designed to project (noise, delayed current-day records, omitted ids), show a quiet "View at <level> - not the farm record" note. If the level is full, or the value is a settled one (cash, NAV, work orders), show "This view shows a different value from the farm record" with both unit-labelled values, the field, an icon plus words, and one "Report this" button. The report writes a receipt to the journal (field, both values, level, day, receipt id) and posts it; the banner becomes "reported" without blocking the view.
- **Manual brief:** a "Readings" select on the start form next to Practice and Seed - "Full (default)", "Noisy", "Delayed" - with the helper "Changes what read tools report, not the farm"; omit Missing until the server applies it. After start, a header badge repeats the level.
- **AI cockpit brief:** a "Model view" card beside the transcript panel showing the applied level (including `missing`), the engine notes, the prompt budget the transcript endpoint already returns (`protocol.ts:616-670`, `runs.ts:840-845`) and the recorded tool calls. Label the reviewer's own view separately ("Your view: Standard"). In Guided Farm, the History desk's existing "Advisor view" tab (`history-desk.tsx:38-44`, `:429-499`) is the natural home for the same card.
- **Primary flow:** open Settings -> read "this changes what you see, not what is true" -> switch to Concise -> watch cards re-render while the strip stays put -> open a payload -> switch back to Standard -> Reset.
- **Empty state:** "No comparison yet. Change the detail level to see what does - and does not - move."
- **Quiet by design:** no sound, no count-up, no confetti. One short cross-fade when motion is allowed, otherwise an instant swap.

## Data and server needs

- **Type and publish the applied level.** `SessionView.observability` is a bare `string` (`protocol.ts:1101`); type it as `ObservabilityLevel` (`protocol.ts:74`) and add the source: run config, session-only prompt mask, or not applied. Keep the run-config level and the prompt level separate so a `missing` run cannot render as `full` (`manager.ts:641`, `:674`; `run-provenance.ts:65-75`).
- **Carry the observation notes into `TurnContext`.** `applyObservability` already builds them (`observability.ts:202-209`, `:231-238`, `:266-273`); add a bounded `fidelity` field (level, source, notes) to `TurnContext` (`protocol.ts:4723-4788`) or fold them into the notice slice, which the Journal already renders.
- **Give inbox entries a day and a level.** `InboxEntryView` has only `at` (`protocol.ts:3731-3750`); add `day`, `phase` and the level that produced the entry so the payload viewer can be labelled without parsing a timestamp.
- **Expose the exact tool result.** `ToolEnvelopeSummary` carries `details` but no bounded payload (`protocol.ts:4790-4814`); add a payload reference or bounded payload so a viewer can show the same bytes the model/player received, plus the canonical counterpart where it exists.
- **A mismatch report endpoint.** e.g. `POST /api/runs/:runRef/mismatches` with `{ field, viewValue, recordValue, level, day, phase, note }`, persisted beside the run manifest and answered with a receipt id; the journal's local receipt can mirror it (`language.ts:1235-1268`). No such route exists today.
- **Per-turn fidelity in the cockpit.** `TranscriptEntryView` (`protocol.ts:607-614`, built at `runs.ts:830-839`) carries no level and no payload; add the applied prompt level per turn, and expose the recorded prompt text if the provider-turn payload stores it (unverified static - the store keeps `payload_json`, `run-store.ts:787-801`, but the dashboard only projects budget fields).
- **Manifest honesty.** Write the applied prompt fidelity as its own manifest field next to the run-config level (`run-manifest.ts:83-97`), instead of deriving the only label from the config (`run-provenance.ts:65-75`).

## Accessibility

- A real `fieldset`/`legend` radio group with text labels and the current stop in text - not a slider, and not the existing button-row `Choice` (`SettingsScreen.tsx:710-742`).
- Detailed mode adds to the plain-language summary and never removes it; contrast holds at every stop, and the mismatch banner pairs an icon with words, not colour alone.
- The summary strip is a `<table>` with `<th scope>` headers and tabular figures; every value keeps its unit (`money()` for cents).
- The mismatch banner is announced through `aria-live="polite"` and stays in the DOM after "reported" so a screen reader can re-read it.
- Reduced motion: reuse `useReducedMotion` (`use-reduced-motion.ts:11-21`) and the `data-motion` switch (`PreferencesApplier.tsx:41-45`, `global.css:263-279`); the cross-fade snaps when reduced, and the strip never animates.
- "Fidelity" is explained once as "how much detail the run reports", with a glossary entry; the view stop is explained as "how much detail the screen shows".
- Keyboard path: Settings -> View detail radio group (arrow keys) -> summary strip -> Reset; the payload viewer closes with Escape and returns focus to its card (the existing `useFocusTrap` pattern, `office-dialog.tsx:643`).
- At 360 px the radio group, what-changed card and strip stack in one column with no horizontal overflow; stops and Report are 44 px targets; axe must report no serious or critical violations with the payload viewer open. The current small buttons (`SettingsScreen.tsx:730`, `action-dock.tsx:67`) show this needs deliberate sizing.

## Player mental model and learnability

- **Prerequisites:** a display setting should not change the game; and a harder difficulty or an observation level may reduce what read tools report.
- **Likely misconception:** "More detail gives me an advantage" - and its inverse, "the fidelity badge means my dashboard is incomplete". The card says the farm and the tool results are unchanged for the view setting, and the HUD says the badge is the model's view, not the player's.
- **First success:** switching to Concise and seeing the summary strip stay exactly the same.
- **Teaching order:** what the control does -> what changes -> what does not -> how to check -> how to revert.
- **Safe practice:** Practice sessions (`PlayScreen.tsx:432-439`) and the Settings page are safe places to toggle; the view preference is local and reversible, and nothing is charged.

## Usability risks

- **The player assumes a detail level changes outcomes** - prevention: the view-only note and the pinned strip; recovery: the comparison shows identical state.
- **A hidden confidence band is mistaken for a missing value** - prevention: "hidden at this level - value unchanged", with where to see it; recovery: switch to Detailed.
- **A real leak is dismissed as a display quirk** - prevention: the banner names the field, both values, the level and the day; recovery: one report files it.
- **Trust risk: the model's view is mistaken for the player's view** - prevention: separate "Model view" and "Your view" labels; recovery: the run detail shows both, including `missing`.
- **The payload viewer becomes a dialog trap on mobile** - prevention: Escape, a visible Close, a bottom sheet at 360 px; recovery: focus returns to the opening card.
- **A report button that leads nowhere** - prevention: do not show Report until the route exists; recovery: a local receipt with a copyable id.
- **A "missing" choice that silently does nothing** - prevention: do not offer it, or say "applies to the advisor's readings only"; recovery: the HUD states what was applied.

## Emotional experience and pacing

- **Before:** mild curiosity about a settings knob, or unease that turning detail down might change the game.
- **During:** the quiet satisfaction of a change exactly as big as promised, with the farm visible and unchanged beside it.
- **After:** confidence - the farm feels stable under the glass, and the fidelity badge stops feeling like a warning about the player's own view.
- **Peak and ending:** the peak is the before/after strip proving nothing moved; the ending is a setting the player forgets because it is trustworthy. Remove both worries: that the view changes the farm, and that the benchmark is hiding something from the person reading it.

## Juice and feedback moments

- **Level changed** (level 1): the view settles with a small cross-fade; reduced motion: instant; sound: none.
- **Summary confirmed identical** (level 1): the "unchanged" row ticks once; reduced motion: a static check; sound: none.
- **Mismatch reported** (level 2): the banner stamps "reported" with a receipt id; reduced motion: a static stamp (the existing `fb-stamp` with its reduced-motion override, `global.css:174-175`, `:265`); sound: none.

## Open questions

- Should players ever control the run's observation fidelity, or is it an operator setting that Guided Farm only explains? The prompt's "view detail" and the benchmark's "observability" are currently different things.
- Does a "what changed" card reduce confusion for a comfort setting, or is it noise?
- Should the payload viewer show the model's projected result, the canonical farm record, or both side by side - and who is allowed to see the canonical side in a scored run?
- How should a mismatch be reported without alarming a student who cannot fix it, and who triages the report?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. - **Unmet.** The only fidelity control is in the AI Advanced form (`AIScreen.tsx:522-544`); the journal inbox prints the raw tool id (`journal-panel.tsx:533`) and Manual's Last turn prints `result.name` (`PlayScreen.tsx:682-684`).
- [ ] Every expensive or irreversible action has a preview and a confirmation. - **Not applicable/partial.** Changing a view should be reversible and needs no confirmation, but "Report a mismatch" would be an action and has no preview, confirmation or receipt today (`coverage-receipt.tsx:221-234`).
- [ ] The result is visible in the journal/inbox and can be inspected. - **Partial.** Last-turn details open in the journal (`journal-panel.tsx:403-428`) and the inbox shows raw (`inbox-card.tsx:142-151`), but there is no per-call viewer labelled with tool and day.
- [ ] Changing the detail level never changes cash, fields, work orders or tool results. - **Unmet (untestable).** No view-detail control exists. Note the criterion as written conflicts with run observation: `applyObservability` is designed to change read-tool results (`dispatcher-transcript.ts:72-80`) while never touching farm state (`observability.ts:1-8`, `:185-190`). Split the criterion: a view setting must not change tool results; a run fidelity does, by design.
- [ ] The "what changed" card lists view changes only. - **Unmet.** No such card exists.
- [ ] A mismatch between view and farm record is surfaced, not hidden. - **Unmet.** Local mismatch badges exist (`settlement-desk.tsx:590`, `farm-desk.tsx:439`) but no fidelity banner, and the `missing` label mismatch in the cockpit is hidden (`RunDetail.tsx:369-372`).
- [ ] The player can revert to the default view in one action. - **Unmet.** No view setting and no reset (`SettingsScreen.tsx:169-212`).
- [ ] No call id, tool name or raw JSON appears on the settings surface; the payload viewer opens from a card and is labelled in farmer words. - **Unmet.** No settings surface or payload viewer; raw tool names appear in the HUD guard strip (`farm-summary.tsx:123`), the journal inbox (`journal-panel.tsx:533`) and Manual Last turn (`PlayScreen.tsx:682-684`).
- [ ] The selector is a labelled radio group with the current stop in text and the default one action away. - **Unmet.** No selector; the existing `Choice` is a button row (`SettingsScreen.tsx:710-742`).
- [ ] A hidden value at a lower level is announced as hidden and unchanged, with the path to see it at Detailed. - **Unmet.** The engine notes are not in the protocol (`observability.ts:202-273`; `protocol.ts:4723-4788`) and the HUD warning is generic (`farm-summary.tsx:371-377`).
- [ ] A mismatch report carries the field, both unit-labelled values, the level and the day in its receipt. - **Unmet.** No report path or receipt kind exists; the journal is local (`language.ts:1235-1268`).
- [ ] At 360 px the selector and summary strip have no horizontal overflow, targets are 44 px, and axe is clean with the payload viewer open. - **Unmet.** No selector, strip or viewer to measure; existing choice and dock buttons are below 44 px (`SettingsScreen.tsx:730`, `action-dock.tsx:67`).

## Core dependencies (out of scope)

- The fidelity transform is engine-owned: hard-coded magnitudes and a fixed 0.2 omission threshold (`observability.ts:104-116`, `:157`, `:167`, `:414`) ignore the catalog's `noise_pct`, `delay_hours`, `missing_record_pct` and `ambiguous_alert_pct` that `run-config.ts:291-294` resolves, so a level's label and its behaviour can disagree. Fixing that is an engine change.
- `missing` has no catalog level (`modes.json:32-60`) or fallback entry (`run-config.ts:167-196`), so it is session-only by design (`attempt.ts:473-474`). Whether it should exist in the run config at all is an engine/product decision.
- The observation notes are produced by the engine (`observability.ts`); the UI can only display them if the server passes them through.
- Canonical state, tool payloads and settlement are engine-owned; the UI compares and displays them but must not recompute them.
- Any change to what the provider stores or exposes (prompt text, per-turn payloads) is runner/persistence-owned (`run-store.ts:787-801`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
