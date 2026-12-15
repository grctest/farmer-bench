# Registry-visibility farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/13-registry-visibility-farmer.md`. Focus: the Guided Farm experience of always knowing which information tools are usable right now, seeing locked ones with a reason, and never meeting a dead button or a hidden working tool.

## Player fantasy

You are the farmer standing at the tool shed door at dawn. You want the rack to show exactly what you can use today - the soil probe, the market line, the scout - and the things you cannot use yet to be visible with a note: "after planting", "opens in the evening". What you cannot stand is reaching for a tool that looks ready and finding it locked, or knowing a tool exists and never being able to find it.

## Goals

- **See what is usable now:** the action dock lists exactly the information tools callable in the current phase and state.
- **Understand locks:** a locked tool card says which phase or state unlocks it, and when that is.
- **No dead buttons:** a listed tool always returns a real result, never a phase-lock rejection.
- **No hidden tools:** a callable tool is always discoverable in the dock or the tool drawer.
- **Group by purpose:** tools are grouped by domain (fields, market, records) rather than by internal name.
- **Stay current:** when the phase turns, the dock updates without a stale lock.

## Where it appears

- **Guided Farm:** the action dock on the farm desk, the tool drawer grouped by domain, the locked-tool card and the phase banner.
- **Manual:** the tool index with a phase filter - brief.
- **AI cockpit:** the visible tool list for the run beside the registry's declared set - brief.

## Core loop

1. **Notice** the action dock at the start of the phase: available tools first.
2. **Open** the tool drawer and read the grouped list, including locked cards.
3. **Tap** a locked tool and read why it is locked and when it opens.
4. **Use** an available information tool and get a real result.
5. **Watch** the phase turn and see the dock update.
6. **Check** the drawer again: nothing usable is missing.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Use a tool | Action dock | Tool | Runs it and shows the real result |
| Open the drawer | Dock > All tools | - | Grouped list with available and locked tools |
| Inspect a lock | Locked tool card | Tool | Shows the phase or state that unlocks it |
| Filter by phase | Tool drawer | Phase | Narrows the list to what is usable now |
| Pin a tool | Tool drawer | Tool | Keeps it in the dock for quick use |
| Report a dead tool | Tool error card | Tool, day | Files the inconsistency for review |

- **Control specificity:** the phase filter is a segmented control with the current phase preselected; pinning is a star toggle on a row with an unpin action in the dock; the report form is pre-filled from the error card with an optional note.
- **Bounds, units, defaults:** tool cost and time are display-only with their units (rounds, cash), the drawer defaults to the current phase, and the report's day comes from the error rather than from the player.
- **Picker over id:** tools read as plain verbs grouped by domain, and the reported tool comes from the error card, so no tool id or registry key is typed or shown.

## Screens and panels

- **Action dock:** a row of the most relevant available tools, each with its domain icon and a one-word verb.
- **Tool drawer:** sections for Fields, Market, Records and People; each tool row shows a state badge (Ready, Locked, Coming later).
- **Locked-tool card:** "Opens during the evening phase" or "Needs a planted field", with the day or condition named.
- **Phase banner:** the current phase and what it typically enables, so the dock's changes are expected.
- **Tool error card:** "This tool was listed but could not run" with a report button and the tool's name.
- **Empty state:** "No tools in this phase yet. The dock fills as the day advances."

## Feedback and consequences

- **Before commitment:** a tool row shows its cost or time if it has one, and its lock state.
- **After commitment:** the result appears with the tool name, the day and a link to the affected entity.
- **Warnings:** "This tool is listed but returned a phase-lock error" - a defect surfaced, not swallowed.
- **Never hide:** a locked tool, the reason for the lock, or a tool that is callable but missing from the dock.
- **In-dialog receipt:** a tool run keeps its result card - tool name, day, affected entity link, cost - and a dead-tool report returns a receipt id in the journal while the error card stays visible.
- **The deal is visible before commitment:** a tool row states its cost or time and its lock state on its face, and a locked card states the phase or condition and the day it opens before the player taps.

## Progression and unlocks

- **New player:** the dock shows two tools, both ready, so the pattern is simple.
- **Early:** the first locked card appears with a phase reason.
- **Mid:** tools are grouped by domain and the phase filter matters.
- **Later:** pinning and a full registry view let the player audit their own dock.

## Failure and recovery

- "This tool opens during the evening phase." -> the card names the phase and offers a reminder.
- "This tool is not available on this field." -> the field picker greys the field and says why.
- "This tool was listed but is locked." -> a report button and a fallback to the nearest working tool.
- "A tool is working but not listed." -> the drawer's search finds it and the report records the gap.
- Every rejection stays in the journal with its plain-language reason.

## Workers and automation

- Crew can use only the tools the dock exposes to them; a locked tool is locked for crew too.
- An automation's plan shows the tools it will call and their phase, so a scheduled job cannot hit a lock.
- The phase banner is the shared source of truth for both the player and the crew's schedule.

## Accessibility and comfort

- Lock state is a word plus an icon plus a colour; "Ready" and "Locked" are never conveyed by hue alone.
- The dock is a toolbar with roving focus and a visible focus ring.
- The drawer is a list with headings per domain, readable in order by a screen reader.
- Reduced motion: the dock updates without sliding; rows swap in place.
- Tool names are plain verbs first, with the technical name available in a tooltip.
- The phase banner uses the same phase words everywhere in the game.
- Keyboard path: dock toolbar (roving focus) -> tool -> result; drawer -> locked card -> phase banner; Escape closes the drawer back to the dock.
- At 360 px the dock wraps and the drawer rows stack with no horizontal overflow; dock chips and drawer rows are 44 px targets; axe reports no serious or critical violations with the drawer open, and accessible names match the visible tool words.

## Player mental model and learnability

- **Prerequisites:** the student knows a farming day has phases and that some actions belong to a phase.
- **Likely misconception:** "If a tool is not in the dock, it does not exist." The drawer shows locked and future tools too.
- **First success:** using one docked tool and getting a real result on the first try.
- **Teaching order:** what is ready -> what is locked -> why -> when it opens -> where to find everything.
- **Safe practice:** Practice mode with all phases unlocked and locks explained rather than enforced.

## Usability risks

- **A listed tool is actually locked** - prevention: the dock is built from the same gating the engine uses; recovery: the error card offers a report and a working alternative.
- **A usable tool is missing from discovery** - prevention: the drawer includes every declared tool with its state; recovery: search and the report path.
- **The lock reason is vague** - prevention: every lock names a phase or a condition and a day when known; recovery: the card links to the phase banner.
- **Trust risk: the dock silently changes between days** - prevention: the phase banner explains the change and pinned tools persist; recovery: a "what changed" line on the dock.
- **A locked tool's card is disabled with no visible reason** - prevention: the reason is written on the card (phase or condition plus the day), not only in a tooltip; recovery: the phase banner and a reminder chip.
- **A tool missing from the dock is read as nonexistent** - prevention: the drawer lists every declared tool with Ready / Locked / Coming later; recovery: search and the report path record the gap.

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

- The tool registry, phase gating and dispatcher are engine-owned; the UI displays the resulting available set and never decides on its own what is callable.
- Tool envelopes and phase-lock errors come from the engine; the UI reports them and never masks them.
- Any tool whose availability the engine does not publish keeps an honest "unknown" state instead of a UI guess.
