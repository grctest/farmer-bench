# Registry-visibility farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/13-registry-visibility-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the registry publishes every tool with its availability, phase and prerequisite, and Guided Farm already separates open chores from a collapsed locked list with a reason on each chip; but the action dock lists only two hand-mapped information tools, the tool drawer has no state badges or phase filter and prints raw tool names, and there is no phase banner or dead-tool report.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/13-registry-visibility-farmer.e2e.ts` · 8 expected · 4 unexpected · 0 flaky · 180 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every tool listed as ready runs and returns a real result | UNEXPECTED FAIL | TimeoutError: locator.click: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-030/extra-prompts-information--7da8d--and-returns-a-real-result-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-030/extra-prompts-information--7da8d--and-returns-a-real-result-/error-context.md) |
| Every locked tool names its phase or condition | UNEXPECTED FAIL | TimeoutError: locator.click: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-030/extra-prompts-information--4409f-mes-its-phase-or-condition-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-030/extra-prompts-information--4409f-mes-its-phase-or-condition-/error-context.md) |
| A usable information tool cannot be missing from the dock and drawer | gap holds | gap: the drawer lists the actions the server advertises, but nothing compares that set with the registry's declared callable tools, so a missing usable tool could not be detected - R4 shows the text tool list is capped at 200 names with no assertion that info tools survive, and R1 shows seven alias names are exported but filtered out of the provider view [assertion: Error: expect(locator).toBeVisible() failed] |
| The dock updates when the phase turns, with no stale lock | UNEXPECTED FAIL | Error: Timeout 15000ms exceeded while waiting on the predicate · 98 \| { timeout: 15_000 }, · 99 \| ) · > 100 \| .not.toBe(before.session.phase); (artifact: ux_playwright/.campaign/artifacts/chunk-030/extra-prompts-information--a2a9e-e-turns-with-no-stale-lock-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-030/extra-prompts-information--a2a9e-e-turns-with-no-stale-lock-/error-context.md) |
| No tool id, registry key or raw JSON appears in the dock or drawer; tools read as plain… | gap holds | gap: every drawer row prints the raw tool name in monospace beside the player label, so the registry key is on the player surface - R3 shows tool-name aliasing is split across findTool, enabling-tool hints and perturbation inversion with no single authority [assertion: Error: expect(locator).toHaveCount(expected) failed] |
| Pinned tools persist across phases and appear in the dock with their current lock state | gap holds | gap: there is no pin/star control on a tool row and no pinned section in the dock [assertion: Error: expect(locator).toBeVisible() failed] |
| Cost or time, when a tool has one, is unit-labelled on the row before use | verified | passed end to end |
| A listed-but-locked tool produces an error card with a report path and a working… | UNEXPECTED FAIL | TimeoutError: locator.click: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-030/extra-prompts-information--ca951-never-a-silent-dead-button-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-030/extra-prompts-information--ca951-never-a-silent-dead-button-/error-context.md) |
| At 360 px the dock and drawer have no horizontal overflow, targets are 44 px, and axe… | gap holds | gap: the drawer rows and Close button are below the 44 px target the prompt promises for dock chips and drawer rows [assertion: Error: every target is at least 44 px tall] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Every tool listed as ready runs and returns a real result` fails before its gap marker: TimeoutError: locator.click: Timeout 20000ms exceeded..
- **New truth** - `Every locked tool names its phase or condition` fails before its gap marker: TimeoutError: locator.click: Timeout 20000ms exceeded..
- **New truth** - `The dock updates when the phase turns, with no stale lock` fails before its gap marker: Error: Timeout 15000ms exceeded while waiting on the predicate · 98 | { timeout: 15_000 }, · 99 | ) · > 100 | .not.toBe(before.session.phase);.
- **New truth** - `A listed-but-locked tool produces an error card with a report path and a working…` fails before its gap marker: TimeoutError: locator.click: Timeout 20000ms exceeded..

<!-- test-run-evidence:end -->

## What the prompt asks for

- The action dock lists exactly the information tools callable in the current phase and state.
- A locked tool card says which phase or state unlocks it, and when that is.
- A listed tool always returns a real result, never a phase-lock rejection.
- A callable tool is always discoverable in the dock or the tool drawer.
- Tools are grouped by purpose (fields, market, records), not by internal name.
- The dock updates when the phase turns, with no stale lock.
- A tool drawer with Ready/Locked/Coming later badges and a phase filter.
- A phase banner explaining what the phase typically enables.
- A pinned-tool shortcut and a dead-tool report card.
- An empty state, cost/time on each row, and a result linked to the affected entity.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dock lists exactly callable information tools | partial | partial | no | The dock groups only catalogue verbs, excluding specialists (`GameScreen.tsx:304-308`); availability and reason are on each chip (`action-dock.tsx:56-92`) |
| Locked card names phase/state and when | partial | partial | no | `buildGameActions` gives "Not available in this phase" or "Requires ..." (`action-catalog.ts:2640-2648`); the chip and dialog print it (`action-dock.tsx:81-86`; `action-dialog.tsx:315-319,780-782`); the declared phase is never named |
| No dead buttons | partial | partial | no | Chips disable on `available` (`action-dock.tsx:60-70`); a phase rejection is explained by `outcome-banner.tsx:517-519,268-282`; the code itself has no plain text (`language.ts:3-371,377-392`) |
| No hidden tools | partial | partial | no | The drawer gets every catalogue-mapped action plus available specialists (`GameScreen.tsx:1252-1260`); a locked specialist is filtered out in `buildGameActions` (`action-catalog.ts:2656-2659`), placeholders never reach the client (`sessions/tools.ts:16-17`), and the dock hides specialists |
| Group by purpose | partial | partial | no | Intent tabs (`action-intents.ts:23-49`); the drawer filters by engine domain (`tool-index-dialog.tsx:71-83`); the Info desk counts kinds (`info-desk.tsx:34-40`) |
| No stale lock after a phase turn | partial | partial | no | The context refreshes per turn, but no "what changed" line or stale marker exists |
| Ready/Locked/Coming later badges | no | partial | no | The drawer has no state badge (`tool-index-dialog.tsx:98-121`); Manual shows an unavailable badge (`PlayScreen.tsx:767-780`) |
| Phase filter | no | no | no | Only a domain filter exists (`tool-index-dialog.tsx:71-83`; `PlayScreen.tsx:735-747`) |
| Phase banner explaining the phase | partial | partial | no | The phase strip marks the current phase (`farm-summary.tsx:29-65`) and the clock names the next boundary (`day-clock.tsx:25-51`); nothing says what the phase enables |
| Pin a tool | no | yes | no | Manual has favourites and recents (`PlayScreen.tsx:154-155,703-712,843`); Guided has none |
| Dead-tool report | no | no | no | No report path in any surface |
| Empty state | partial | no | no | "Nothing is available in this category right now" (`action-dock.tsx:274-279`); "No matching tools" (`tool-index-dialog.tsx:122-126`); the Manual tool browser has no empty text (`PlayScreen.tsx:749-799`) |
| Cost/time on the row | partial | partial | no | `costLine` prints "1 round" or "1 round · priced in preview" (`action-intents.ts:108-120`); owner hours and cash are not on the row |
| Result linked to the entity | partial | partial | no | Inbox entries can carry `entityRefs` (`protocol.ts:3223-3245`) and the journal renders them (`journal-panel.tsx:404-460`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- The dock shows only two information tools, and only because they were hand-mapped: `submit_forecast` (`action-catalog.ts:837-843`) and `get_advice` (`:845-850`) appear under "Run the business" through `grouped` (`GameScreen.tsx:304-308`), while `get_forecast_calibration`, `buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial`, `get_sensors` and `get_value_of_information` never appear in the dock and live only in the tool drawer or the Info desk quick actions (`info-desk.tsx:2178-2203`). A specialist that is locked is dropped from the drawer too (`action-catalog.ts:2656-2659`), so it is invisible everywhere in Guided Farm.
- The drawer is a flat list with a domain dropdown. It shows no Ready/Locked badge, no phase grouping and no phase filter (`tool-index-dialog.tsx:22-42,71-83`), and each row prints the raw tool name in a mono badge (`:106-108`), which the prompt forbids as a primary label.
- The lock reason is generic. `buildGameActions` knows only "Not available in this phase" or "Requires {prerequisite}" (`action-catalog.ts:2640-2648`) even though `ToolView` carries the declared `phase`, `prerequisite` and `available` flags (`protocol.ts:1004-1017`; `sessions/tools.ts:28-47`).
- A phase rejection has no plain-language code: `PHASE_NOT_ALLOWED` is missing from `CODE_TEXT` (`language.ts:3-371`), so `explainCode` falls back to "Phase not allowed." (`:377-392`) even though the dispatcher attaches the tool, phase and declared phase (`runner/dispatcher.ts:1181-1195`). The outcome banner explains `details.phase` when present (`outcome-banner.tsx:268-282`), but not `declaredPhase`.
- There is no phase banner: the strip marks the current phase (`farm-summary.tsx:29-65`) and the clock names the next boundary (`day-clock.tsx:25-51`), but nothing lists what unlocks next.
- No pin exists in Guided, no dead-tool report exists, and placeholder tools never reach the client (`sessions/tools.ts:16-17`), so a "Coming later" state cannot be shown at all.
- `src/farmbench/tools/registry.ts:1052-1060` declares `nonPlaceholderTools` twice, a source-level drift in the registry surface itself.

## Proposed UX

- **Action dock**: keep the intent tabs, and add an "Information" intent (or fold the information tools into "Run the business") that lists the ready ones first, followed by a "Locked (n)" disclosure that opens the full rack rather than hiding it. Each chip keeps its one-line consequence and adds "1 round · owner hours shown in preview".
- **Tool drawer**: sections for Fields, Market, Money, Records, People and Information; each row carries a state badge - Ready, Locked or Coming later - with the reason in plain words ("Opens in the evening - now morning", "Needs a planted field"). A phase filter sits beside search: Usable now / This phase / All.
- **Locked-tool card**: tapping a locked row opens a small card naming the unlocking phase or condition, the day when known, and a "Remind me" pin.
- **Phase banner** above the dock: the current phase, a one-line "what usually happens now" and the count of tools unlocking next phase; it updates in place when the phase turns, with a quiet "2 tools unlocked" line.
- **Dead-tool error card**: if a listed tool returns a phase-lock error, the card says "This tool was listed but could not run", names the tool and day, offers the nearest working alternative and a Report button that files a receipt id.
- **Pin**: a star on any drawer row keeps it in the dock across days; a pinned tool that becomes locked shows a lock rather than vanishing.
- **Primary flow:** scan the dock -> open the drawer -> read a locked card -> use a ready tool -> watch the phase turn -> confirm nothing usable is missing.
- **Empty state:** "No tools in this phase yet. The dock fills as the day advances."

## Data and server needs

- The client already receives the full tool picture (`protocol.ts:1004-1017`; `sessions/tools.ts:10-53`); no new projection is strictly needed for badges or a phase filter, but a `lockedUntilPhase` field per tool would make the lock card exact instead of inferred from `phase` and `prerequisite`.
- Placeholder tools are removed before the client (`sessions/tools.ts:16-17`); to show "Coming later" the server must publish them with a `placeholder: true` flag instead of dropping them.
- A dead-tool report needs a small server route or journal entry kind storing tool, phase, day and the error code.
- Pinning is a client preference (`ui-state.ts` already persists display preferences) and needs no server change.
- A "what changed" line needs the previous phase's tool set, which the client can diff between turns.

## Accessibility

- Lock state is a word plus an icon plus a colour; "Ready" and "Locked" are never conveyed by hue alone.
- The dock is a toolbar with roving focus and a visible focus ring.
- The drawer is a list with headings per purpose group, readable in order by a screen reader.
- Reduced motion: the dock updates without sliding; rows swap in place.
- Tool names are plain verbs first, with the technical name available only in a tooltip or developer view.
- The phase banner uses the same phase words everywhere in the game.
- "Phase" and "locked" are explained once in the glossary beside the four existing information terms (`glossary.ts:924-955`).
- At 360 px the dock wraps and drawer rows stack with no horizontal overflow; chips and rows are 44 px targets; axe reports no serious or critical violations with the drawer open, and accessible names match the visible tool words.

## Player mental model and learnability

- **Prerequisites:** a farming day has phases, and some actions belong to a phase.
- **Likely misconception:** "If a tool is not in the dock, it does not exist." The drawer shows locked catalogue tools too, though locked specialists and placeholders are still dropped today.
- **First success:** using one docked tool and getting a real result on the first try.
- **Teaching order:** what is ready -> what is locked -> why -> when it opens -> where to find everything.
- **Safe practice:** Practice runs with all phases unlocked and locks explained rather than enforced (`PlayScreen.tsx:398-405`).

## Usability risks

- **A listed tool is actually locked** - prevention: the dock is built from the same gating the engine uses (`src/farmbench/tools/registry.ts:1016-1050`); recovery: the error card offers a report and a working alternative.
- **A usable tool is missing from discovery** - prevention: the drawer must include every declared tool with its state (today locked specialists and placeholders are dropped: `action-catalog.ts:2656-2659`; `sessions/tools.ts:16-17`); recovery: search and the report path.
- **The lock reason is vague** - prevention: every lock names a phase or condition and a day when known; recovery: the card links to the phase banner.
- **Trust risk: the dock silently changes between days** - prevention: the phase banner explains the change and pinned tools persist; recovery: a "what changed" line on the dock.
- **A locked tool's card is disabled with no visible reason** - prevention: the reason is written on the card, not only in a tooltip; recovery: the phase banner and a reminder chip.

## Emotional experience and pacing

- **Before:** the morning scan of the tool rack.
- **During:** the small satisfaction of grabbing exactly the right tool without hunting.
- **After:** confidence that the rack told the truth.
- **Peak and ending:** the peak is a phase turn where the tool you needed appears exactly when promised; the ending is a dock you stop thinking about. Remove the frustration of dead buttons.

## Juice and feedback moments

- **Phase turns** (level 1): the dock reorders with a quiet shuffle; reduced motion: instant reorder; sound: none.
- **First use of a new tool** (level 2): the result card expands once with a short "what this does" line; reduced motion: static card; sound: a soft click, opt-in.
- **Locked tool explained** (level 1): the lock card opens with the phase named; reduced motion: same; sound: none.

## Open questions

- Should the dock show every ready tool, or only the contextually relevant ones?
- Is a "coming later" section helpful, or does it spoil progression?
- How much phase detail do students need before the lock reasons make sense?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every tool listed as ready runs and returns a real result.
- [ ] Every locked tool names its phase or condition.
- [ ] A usable information tool cannot be missing from the dock and drawer.
- [ ] The dock updates when the phase turns, with no stale lock.
- [ ] No tool id, registry key or raw JSON appears in the dock or drawer; tools read as plain verbs with a domain group.
- [ ] Pinned tools persist across phases and appear in the dock with their current lock state.
- [ ] Cost or time, when a tool has one, is unit-labelled on the row before use.
- [ ] A listed-but-locked tool produces an error card with a report path and a working alternative, never a silent dead button.
- [ ] At 360 px the dock and drawer have no horizontal overflow, targets are 44 px, and axe is clean with the drawer open.

## Core dependencies (out of scope)

- The tool registry, phase gating and dispatcher are engine-owned (`tools/registry.ts`, `runner/dispatcher.ts`); the UI displays the resulting available set and never decides on its own what is callable.
- Tool envelopes and phase-lock errors come from the engine; the UI reports them and never masks them.
- Publishing placeholder tools as "Coming later" is a server projection change.
- Any tool whose availability the engine does not publish keeps an honest "unknown" state instead of a UI guess.
