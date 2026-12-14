# Registry-visibility farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/13-registry-visibility-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the tool registry publishes every tool with availability, phase and prerequisite, and Manual lists locked tools with a reason, but Guided Farm hides unlisted locked tools from the drawer, has no lock card or phase filter, and offers no dead-tool report.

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
- Empty state, cost/time on each row, and a result linked to the affected entity.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dock lists exactly callable tools | partial | partial | no | The dock maps a fixed catalog plus available specialists (`action-catalog.ts:1183-1264`); `uncoveredTools` is computed but shown only in Developer mode (`GameScreen.tsx:277,966-987`) |
| Locked card names phase/state and when | partial | yes | no | Mapped locked actions get "Not available in this phase" or "Requires ..." (`action-catalog.ts:1227-1245`), shown under "More chores" (`GameScreen.tsx:866-879`); Manual shows the prerequisite (`PlayScreen.tsx:785-799`) |
| No dead buttons | partial | partial | no | Buttons disable on `available` (`GameScreen.tsx:884-892`); no error card distinguishes a listed-but-locked tool |
| No hidden tools | no | partial | no | The drawer receives actions that exclude unavailable specialists (`GameScreen.tsx:1065-1075`), and its subtitle claims "Every tool available in this phase" (`tool-index-dialog.tsx:52-55`) |
| Group by purpose | partial | partial | no | Chores group by verb (`action-catalog.ts:1374-1384`); the drawer groups by engine domain, not player purpose (`tool-index-dialog.tsx:22-40`) |
| No stale lock after phase turn | partial | partial | no | Context refreshes per turn, but no "what changed" line or stale marker exists |
| Ready/Locked/Coming later badges | no | partial | no | Manual shows an "unavailable" badge (`PlayScreen.tsx:769-780`); the drawer has no state badge |
| Phase filter | no | no | no | Only a domain filter exists (`tool-index-dialog.tsx:69-81`; `PlayScreen.tsx:735-747`) |
| Phase banner explaining the phase | no | no | no | Header shows a phase badge only (`GameScreen.tsx:755-765`) |
| Pin a tool | no | yes | no | Manual has favorites and recents (`PlayScreen.tsx:153,306-313`); Guided has none |
| Dead-tool report | no | no | no | No report path in either surface |
| Empty state | no | partial | no | Manual's list can be empty; the Guided dock has no empty explanation |

Legend: yes = the surface fully supports it; partial = some support or only in one mode; no = absent. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- The server publishes the complete picture: `ToolView` carries `available`, `prerequisite` and `phase` (`protocol.ts:602-614`), and `listToolViews` returns every non-placeholder tool with those flags (`sessions/tools.ts:10-52`). The Guided drawer throws most of it away.
- `buildGameActions` (`action-catalog.ts:1183-1264`) only knows a hand-written `DEFINITIONS` list plus *available* specialist tools; a locked specialist tool disappears entirely instead of appearing as a locked card.
- `partitionActionGroups` (`action-catalog.ts:1386-1398`) moves every group with no available action into a collapsed "More chores" details block (`GameScreen.tsx:866-879`), which is the opposite of the prompt's visible lock rack.
- `ToolIndexDialog` filters by domain and text only (`tool-index-dialog.tsx:22-40,69-81`) and claims to show every available tool while omitting locked ones (`:52-55`).
- There is no phase banner: the phase badge is one word (`GameScreen.tsx:755-765`) and nothing explains what the phase enables or which locks will lift.
- There is no pin in Guided, no state badge in the drawer, no dead-tool report, and no "what changed" line when the dock reorders.
- Manual does better - it lists all tools, sorts available first (`PlayScreen.tsx:222-243`) and prints the prerequisite (`:785-799`) - but still uses raw tool names and has no phase filter.

## Proposed UX

- **Action dock** at the top of "What will you do?": the most relevant ready tools as icon+verb buttons, followed by a "Locked (n)" disclosure that opens the full rack rather than hiding it.
- **Tool drawer** ("All tools"): sections for Fields, Market, Records, People and Money; each row carries a state badge - Ready, Locked, or Coming later - with the phase or condition in plain words ("Opens in the evening", "Needs a planted field"). A phase filter sits beside the search: "Usable now", "This phase", "All".
- **Locked-tool card**: tapping a locked row opens a small card naming the unlocking phase or condition, the day when known, and a "Remind me" pin.
- **Phase banner** above the dock: the current phase, a one-line "what usually happens now", and the count of tools unlocking in the next phase; it updates in place when the phase turns.
- **Dead-tool error card**: if a listed tool returns a phase-lock error, the result card says "This tool was listed but could not run", names the tool and day, offers the nearest working alternative and a "Report" button.
- **Pin**: a star on any drawer row keeps it in the dock across days; pinned tools that become locked show a lock rather than vanishing.
- **Primary flow:** scan the dock -> open the drawer -> read a locked card -> use a ready tool -> watch the phase turn -> confirm nothing usable is missing.
- **Empty state:** "No tools in this phase yet. The dock fills as the day advances."

## Data and server needs

- No engine change is needed for the rack: `TurnContext.tools` already includes every tool with `available`, `prerequisite` and `phase` (`protocol.ts:602-614`, `sessions/tools.ts:10-52`).
- A dead-tool report needs a small route or journal entry kind storing tool name, day, phase and error code; `errors.ts` already has the envelope shape.
- The "what changed" line can be computed client-side by diffing consecutive `TurnContext.tools` sets; no server field is required.
- Pin state can persist in local storage like Manual's favorites (`PlayScreen.tsx:153`), or in `SessionView` if it should follow the farm across devices.
- The phase banner copy belongs in `language.ts`/`glossary.ts` so the same phase words appear everywhere.

## Accessibility

- Lock state is a word plus an icon plus a colour; Ready and Locked are never conveyed by hue alone.
- The dock is a toolbar with roving focus and a visible focus ring; the drawer is a list with headings per domain, readable in order.
- Reduced motion: the dock reorders in place without sliding; rows swap without animation.
- Tool entries lead with a plain verb and keep the technical name in a tooltip or secondary line, so a student never has to parse `submit_forecast`.
- The phase banner uses the same phase vocabulary as the header badge and the journal.

## Player mental model and learnability

- **Prerequisites:** a farming day has phases, and some actions belong to a phase.
- **Likely misconception:** "If a tool is not in the dock, it does not exist." The drawer must show locked and future tools too.
- **First success:** using one docked tool and getting a real result on the first try.
- **Teaching order:** what is ready -> what is locked -> why -> when it opens -> where to find everything.
- **Safe practice:** Manual mode's practice checkbox (`PlayScreen.tsx:400`) with locks explained rather than enforced; Guided Farm has no practice mode, so the drawer itself must teach the lock states.

## Usability risks

- **A listed tool is actually locked** - prevention: the dock is built from the same availability the engine uses; recovery: the error card offers a report and a working alternative.
- **A usable tool is missing from discovery** - prevention: the drawer includes every declared tool with its state; recovery: search and the report path.
- **The lock reason is vague** - prevention: every lock names a phase or condition and a day when known; recovery: the card links to the phase banner.
- **Trust risk: the dock silently changes between days** - prevention: the phase banner explains the change and pinned tools persist; recovery: a "what changed" line on the dock.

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
- Is a "Coming later" section helpful, or does it spoil the progression?
- How much phase detail do students need before the lock reasons make sense?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every tool listed as ready runs and returns a real result.
- [ ] Every locked tool names its phase or condition.
- [ ] A usable information tool cannot be missing from the dock and drawer.
- [ ] The dock updates when the phase turns, with no stale lock.

## Core dependencies (out of scope)

- The tool registry, phase gating and dispatcher are engine-owned; the UI displays the resulting available set and never decides on its own what is callable.
- Tool envelopes and phase-lock errors come from the engine; the UI reports them and never masks them.
- Phase-banner copy and the dead-tool report route are frontend/server work, not engine work.
- Any tool whose availability the engine does not publish keeps an honest "unknown" state instead of a UI guess.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The server publishes the complete picture: `ToolView` carries `available`, `prerequisite` and `phase` (`protocol.ts:602-614`), and `listToolViews` returns every non-placeholder tool with those flags (`sessions/tools.ts:10-52`). The Guided drawer throws most of it away.
  - `buildGameActions` (`action-catalog.ts:1183-1264`) only knows a hand-written `DEFINITIONS` list plus *available* specialist tools; a locked specialist tool disappears entirely instead of appearing as a locked card.
  - `partitionActionGroups` (`action-catalog.ts:1386-1398`) moves every group with no available action into a collapsed "More chores" details block (`GameScreen.tsx:866-879`), which is the opposite of the prompt's visible lock rack.
  - `ToolIndexDialog` filters by domain and text only (`tool-index-dialog.tsx:22-40,69-81`) and claims to show every available tool while omitting locked ones (`:52-55`).
  - There is no phase banner: the phase badge is one word (`GameScreen.tsx:755-765`) and nothing explains what the phase enables or which locks will lift.
  - There is no pin in Guided, no state badge in the drawer, no dead-tool report, and no "what changed" line when the dock reorders.
  - Manual does better - it lists all tools, sorts available first (`PlayScreen.tsx:222-243`) and prints the prerequisite (`:785-799`) - but still uses raw tool names and has no phase filter.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
