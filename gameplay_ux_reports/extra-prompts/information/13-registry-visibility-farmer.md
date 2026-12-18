# Registry-visibility farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/13-registry-visibility-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported. The engine already publishes the full tool picture to the client - each `ToolView` carries `available`, `phase` and `prerequisite` (`protocol.ts:1108-1120`) - and Guided Farm has improved the honesty around it: the dock separates open chores from a collapsed locked list with a visible reason (`action-dock.tsx:145-146,312-327`), the night card explains what stays open (`GameScreen.tsx:900-941`), the Farm Desk stamps stale context (`farm-desk.tsx:187-203`), a phase rejection now has plain language and a reopening phase (`language.ts:852-853`; `outcome-banner.tsx:266-280`), and the Info desk derives its quick actions from every information-matching action (`info-desk.tsx:1201-1212`). What is still missing is the heart of the prompt: a locked tool never names its declared phase or the day it opens, because `GameActionView` drops the phase the server already sent (`types.ts:83-99`); the tool drawer has no Ready/Locked/Coming later state and no phase filter (`tool-index-dialog.tsx:20-57,145-157`); and the drawer prints the raw registry name in monospace beside the player label (`tool-index-dialog.tsx:41-43`). There is no pin in Guided Farm and no report path for a listed-but-locked tool. The registry rack is visible, but it still cannot tell the farmer which shelf is open.

## What the prompt asks for

- The action dock lists exactly the information tools callable in the current phase and state, grouped by purpose (fields, market, records) rather than by internal name.
- A locked tool card states which phase or condition unlocks it and when - "opens in the evening", "needs a planted field" - before the player taps.
- Every listed tool returns a real result; a listed-but-locked tool produces an error card with a report path and a working alternative, never a silent dead button.
- Every callable tool is discoverable in the dock or the tool drawer; the drawer shows Ready / Locked / Coming later badges and a phase filter, and the dock updates without a stale lock when the phase turns.
- A phase banner says what the current phase typically enables, a pin keeps a tool in the dock across phases, and an empty state explains when the dock fills.
- Cost or time is unit-labelled on the row; the result names the tool, the day and a link to the affected entity.
- Lock state is a word plus an icon plus a colour, the dock is a roving-focus toolbar, the drawer is a headed list, Escape closes the drawer, targets are 44 px at 360 px, and axe is clean with the drawer open.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dock lists exactly callable information tools | partial | partial | no | Specialists are filtered out of the dock (`GameScreen.tsx:312-316`); only `submit_forecast` and `get_advice` are catalog-mapped (`action-catalog.ts:841-854`); the drawer caps at 200 rows (`tool-index-dialog.tsx:104`) |
| Locked card names phase/state and when | partial | partial | no | Generic reason at `action-catalog.ts:2682-2684`; no phase on the action view (`types.ts:83-99`); `ToolView` has phase and prerequisite (`protocol.ts:1108-1120`) |
| No dead buttons | partial | partial | no | Locked chips are disabled (`action-dock.tsx:61-71`); a phase rejection is explained (`outcome-banner.tsx:266-280,518-520`); the dispatcher conflates state locks with `PHASE_NOT_ALLOWED` (`dispatcher.ts:1297-1325`) |
| No hidden tools | partial | partial | no | Dock drops specialists (`GameScreen.tsx:312-316`); locked specialists are dropped from actions (`action-catalog.ts:2693-2696`); placeholders are filtered by the server (`sessions/tools.ts:17-18`); aliases are not in `listTools()` (`registry.ts:1019-1021`) |
| Group by purpose | partial | partial | no | Intent tabs (`action-intents.ts:19-45`); Office domain tabs (`office-dialog.tsx:169-173`); the drawer has only a domain dropdown, no sections (`tool-index-dialog.tsx:145-157`) |
| Stay current on a phase turn | partial | partial | no | Event-stream refresh (`GameScreen.tsx:253-262`) and awaited refresh after advance (`:692-699`); stale-context stamp only in the Farm Desk (`farm-desk.tsx:187-203`) |
| Ready / Locked / Coming later badges | no | partial | no | Drawer rows have no state (`tool-index-dialog.tsx:20-57`); Manual shows an unavailable badge (`PlayScreen.tsx:811-813`) |
| Phase filter | no | no | no | Only domain filters (`tool-index-dialog.tsx:145-157`; `PlayScreen.tsx:773-792`); the server route accepts a phase query the UI never uses (`sessions.ts:162-179`) |
| Phase banner explaining the phase | partial | partial | no | Phase stamp and "Next: evening." (`farm-summary.tsx:204-241`); the phase strip is inside Run details (`:267-340`); the night card explains night only (`GameScreen.tsx:900-941`) |
| Pin a tool | no | yes | no | Manual favourites, recents and Pin/Unpin (`PlayScreen.tsx:164,348-352,737-754,879`); nothing in Guided |
| Dead-tool report | no | no | no | No report affordance in the dock or outcome banner; journal categories are client-local (`language.ts:5`) |
| Empty state | partial | partial | no | "Nothing is available in this category right now." (`action-dock.tsx:271-276`); "No matching tools." (`tool-index-dialog.tsx:184-188`); the Manual browser has no empty text (`PlayScreen.tsx:793-825`) |
| Cost/time on the row | partial | partial | no | "1 round" / "1 round · priced in preview" (`action-intents.ts:109-116`; `action-dock.tsx:88-92`); cash and owner hours only in the preview |
| Result linked to the entity | partial | partial | no | Inbox entries carry `entityRefs` and render links (`journal-panel.tsx:661-676`); the receipt has no day or entity link (`action-dialog.tsx:1043-1108`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

Resolved since the last run: `PHASE_NOT_ALLOWED` now has dedicated plain-language text (`language.ts:852-853`) and the outcome banner explains a phase lock with the current phase and a reopening phase when one is published (`outcome-banner.tsx:266-280,518-520`) - the earlier report said the code fell back to a generic string. The duplicate `nonPlaceholderTools` declaration in the registry is gone; it is declared once (`registry.ts:1091-1093`). A stale-context marker now exists: the Farm Desk compares `context.builtAt` with the live session and warns "the farm has moved since; refresh for live values" (`farm-desk.tsx:187-203,492-500`), and the per-turn delta announces a phase change (`feedback.ts:77-80`). A developer-only coverage card now compares catalog actions against the available set (`GameScreen.tsx:318-328,1043-1059`), though players never see it.

No Critical finding: the core chore loop still runs and settles. The failures below are about telling the truth around it.

- **[High] A locked tool never says which phase unlocks it, or when - and the reason can be wrong.** `buildGameActions` labels any unavailable tool "Not available in this phase" when `prerequisite` is undefined (`action-catalog.ts:2682-2684`), even though many information tools declare phase `'*'` (`info-economy.ts:278,433,472,631,868,1367`) and can be locked by `available(state)`, cash or crew instead (`registry.ts:1062-1078`). Conversely `manage_consultation` really is phase-gated to `M/A/E` (`consultation.ts:66`) and the UI still cannot say "opens in the morning". The action view has no `phase` or `prerequisite` field (`types.ts:83-99`) although `ToolView` carries both (`protocol.ts:1108-1120`). A `PHASE_NOT_ALLOWED` rejection does attach `declaredPhase` (`dispatcher.ts:1178-1191`), but the banner reads only `phase`, `lockedUntilPhase` and `clearingPhase` (`outcome-banner.tsx:266-280`).
- **[High] The tool drawer is state-blind.** `ToolRow` renders label, raw name, domain, field count and description (`tool-index-dialog.tsx:20-57`) - no availability, no reason, no phase. Its only controls are search, domain and "Guided chores only" (`:137-165`); there is no phase filter. Locked specialists never enter the list (`action-catalog.ts:2693-2696`) and placeholders are dropped by the server (`sessions/tools.ts:17-18`), so a "Coming later" state cannot be represented. The 200-row cap is honestly labelled (`:104,166-169`) but nothing guarantees an information tool survives it. Worse, "Guided chores only" hides every specialist (`:89-93,158-165`; specialist ids are `tool:<name>` at `action-catalog.ts:2701`), which is most information tools.
- **[High] Raw tool names still reach player surfaces.** The drawer prints the registry key in a mono badge (`tool-index-dialog.tsx:41-43`); the outcome banner prints "Next step: {enablingTool}" or "Open {enablingTool}" (`outcome-banner.tsx:552-560`), which for a phase lock is `advance_one_day` (`dispatcher.ts:1186`); receipt detail rows include `Tool` because `tool` is not in `NARRATED_DETAIL_KEYS` (`outcome-banner.tsx:158-172,596-608`); Manual rows print `tool.name` (`PlayScreen.tsx:803`); and the run timeline joins raw call names (`RunDetail.tsx:90-92`). `tool-labels.ts:62-68` declares itself "the one tool-name map used by player surfaces", and the receipt does use it (`action-dialog.tsx:1000`), so this is inconsistency, not absence.
- **[High] A listed-but-locked tool has no error card, report path or working alternative.** A locked chip is a disabled button with a title (`action-dock.tsx:61-63,73-87`); it cannot be opened, and neither the chip nor the outcome banner offers a Report action. There is no report kind or route: journal categories are `'crops' | 'animals' | 'money' | 'other'` (`language.ts:5`) and telemetry is a fixed event set (`telemetry.ts:124-131`). The only recovery is the player guessing another chore.
- **[Medium] The dock carries only two hand-mapped information tools.** `submit_forecast` and `get_advice` are the only information tools in `DEFINITIONS` (`action-catalog.ts:841-854`); everything else arrives as a specialist (`:2693-2717`) and `grouped` filters specialists out of the dock (`GameScreen.tsx:312-316`). The Info desk's quick actions show up to 14 (`info-desk.tsx:1201-1212`) and the drawer has the available ones, but the dock - the prompt's primary rack - never shows `get_market_prices`, `get_fields`, `get_sensors`, `buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial`, `get_forecast_calibration` or `get_value_of_information` (all names exist in the registry: `observe.ts`, `info-economy.ts`, `info-value.ts`).
- **[Medium] No pin in Guided Farm.** Manual has `favoriteToolsStore`, a Pinned row and a Pin/Unpin button (`PlayScreen.tsx:164,348-352,737-754,879`). Guided has no star on dock chips or drawer rows and no pinned row.
- **[Medium] There is no phase banner that says what the phase enables.** The phase stamp shows the current phase and day (`farm-summary.tsx:204-214`), the boundary line says only "Next: evening." (`day-clock.tsx:35-41`, rendered at `farm-summary.tsx:239-241`), and the four-segment strip lives inside "Run details" (`farm-summary.tsx:267-340`). The night card is the only phase that explains itself (`GameScreen.tsx:900-941`). `phase-style.ts` holds gradients and glyphs only (`:1-51`), so no shared "what this phase usually enables" table exists.
- **[Medium] Alias names are invisible to the player.** `TOOL_NAME_ALIASES` is the alias authority (`registry.ts:936-945`), aliases are provider-visible (`:968-970`) and `findTool` resolves them (`:1002-1006`), but `listTools()` returns only canonical entries (`:1019-1021`) and the client has no alias map. A player searching `get_field_weather` or `request_consultation` (`input-schema-fallbacks.ts:16-23`; `consultation.ts:32-34`) will not find the row unless the canonical description happens to contain those words. Enabling-tool hints are matched by exact `toolName` in `consultAction` (`info-desk.tsx:245-247`), so an alias hint degrades to "the matching action is not available in this phase" with no button.
- **[Medium] Lock state is not a word plus an icon plus a colour.** On a locked dock chip the only signals are `disabled`, `opacity-60` and warning-coloured reason text (`action-dock.tsx:61-87`); there is no "Locked" word or lock icon on the chip, and the chip cannot be opened to read a card. The night card does use the word "locked" (`GameScreen.tsx:920-926`), but the drawer has no state at all (`tool-index-dialog.tsx:20-57`).
- **[Medium] Escape does not close the drawer, and there is no roving focus.** `ToolIndexDialog` has no key handler and relies on `useFocusTrap`, which only traps Tab and restores focus on unmount (`use-focus-trap.ts:34-57`). The global Escape handler clears the action dialog, preview and help - not the tool index (`GameScreen.tsx:751-761`). The dock's intent tabs are a proper tablist (`action-dock.tsx:219-247`), but the chore chips are a plain button grid without roving focus (`:278-299`).
- **[Low] 44 px targets.** The drawer Close button is `size="sm"` = `h-7` (28 px) (`tool-index-dialog.tsx:133-135`; `button.tsx:25`), and drawer rows are `px-3 py-2 text-sm` (`tool-index-dialog.tsx:38`), not `min-h-11`. Manual defines `TOUCH_TARGET = 'min-h-11 min-w-11'` for some controls (`PlayScreen.tsx:59`), so the standard exists but is not applied here. Horizontal overflow and axe are `unverified static` - the spec was not run.
- **[Low] The drawer is not reachable from the dock.** The dock has no "All tools" control; the drawer opens from the header utility row's "More tools" (`GameScreen.tsx:842-849`) or a section footer in the Office (`office-dialog.tsx:1050-1075`). A player scanning the dock sees no path to the full rack.
- **[Low] The AI cockpit has no visible tool list.** `RunDetail` shows tool calls inside timeline entries (`RunDetail.tsx:90-92`) but no list of the run's tools beside the registry's declared set; `AIScreen` has no tool surface. The cockpit requirement is brief, but it is absent.

## Proposed UX

- **Action dock:** keep the intent tabs; add an "Information" strip (or intent) built from the same predicate as `INFO_TOOL` (`info-desk.tsx:30-31`) listing ready tools first, then a `Locked (n)` disclosure whose chips read `Locked · opens in the evening` using the `DAY_PHASES` words. Add an `All tools` button in the dock header, and a Pinned row above the tabs.
- **Tool drawer:** sections with headings - Fields, Market, Money, Records, People, Information - reusing the Office tab vocabulary (`office-dialog.tsx:169-173`). Each row shows `toolLabel(name)` as its primary text, a state badge (Ready / Locked / Coming later), a one-line reason and the round cost; the registry key moves to a tooltip or a Developer disclosure. Add a `Usable now / This phase / All` segmented filter beside search, defaulting to the current phase, and rename or remove "Guided chores only" so it never silently hides specialists.
- **Locked-tool card:** clicking a locked row opens a small card with the plain description, `Why:` (declared phase or prerequisite), `When:` ("Opens in the evening · now morning", "After planting", or "The farm has not published why"), a `Remind me` pin, and a link to the phase banner. Never invent a phase when the engine only sent `available: false`.
- **Phase banner:** promote the phase strip and the boundary line into the farm summary header, add a one-line purpose per phase, and on a turn show `2 tools unlocked · 1 locked` by diffing action ids before and after; `FarmDelta` already knows `phaseChanged` (`feedback.ts:14-22`).
- **Dead-tool error card:** when a listed action is rejected with `PHASE_NOT_ALLOWED` or an unavailable-tool code, show "This tool was listed but could not run", the `toolLabel`, the day and phase, a `Try instead:` button for the nearest available action in the same domain, and `Report`, which appends a journal entry (category other) with a receipt id.
- **Pin:** a star toggle on every drawer row and locked card, persisted like `favoriteToolsStore`, shown in a Pinned row with its current lock badge so a pinned-but-locked tool stays visible.
- **Empty state:** the dock's exact copy "No tools in this phase yet. The dock fills as the day advances."; the drawer's "No tools match this filter" with a Clear filters action.
- **Primary flow:** scan the dock -> open the drawer -> read a locked card -> use a ready tool -> watch the phase turn and the unlocked count -> reopen the drawer and confirm nothing usable is missing.

## Data and server needs

- Frontend: extend `GameActionView` with `phase`, `prerequisite` and a `lockKind` from `ToolView` (`protocol.ts:1108-1120`), populated in `buildGameActions` (`action-catalog.ts:2626-2692`). No server change; the context already carries them.
- Frontend: one label and alias authority. Apply `toolLabel` (`tool-labels.ts:62-68`) in `ToolRow`, `outcome-banner`, Manual rows and `RunDetail`; resolve alias names in `consultAction` (`info-desk.tsx:245-247`) by mirroring `TOOL_NAME_ALIASES` or receiving `aliases` on `ToolView`.
- Server: include a human `lockedUntilPhase` or `declaredPhaseLabel` in `PHASE_NOT_ALLOWED` details. Today the phase branch sends `phase`, `declaredPhase` and `enablingTool` (`dispatcher.ts:1178-1191`), while the state-unavailable branch sends only `{ tool, phase }` (`:1297-1325`).
- Server: publish placeholder tools with an explicit `placeholder` flag instead of dropping them (`sessions/tools.ts:17-18`); the registry already projects placeholder visibility (`registry.ts:1130-1135`).
- Server: a dead-tool report route or journal entry kind storing tool, day, phase, code and a receipt id. Telemetry is local-only (`telemetry.ts:89-117`), so it cannot carry a report for review.
- Client: pin state through `ui-state` (the `favoriteToolsStore` pattern at `PlayScreen.tsx:164`); no server change.
- Client: the "what changed" line comes from diffing action ids across contexts; `FarmDelta` already tracks `phaseChanged` (`feedback.ts:14-22`).

## Accessibility

- Lock state needs a word, an icon and a colour: add a `Locked` badge with a lock glyph and the phase word to drawer rows and dock chips; today it is disabled + opacity + warning text (`action-dock.tsx:61-87`), and the drawer shows nothing (`tool-index-dialog.tsx:20-57`).
- The dock should be a toolbar with roving focus and a visible ring. The intent tabs are a tablist (`action-dock.tsx:219-247`), the chips are not (`:278-299`), and the focus ring exists globally (`global.css:183-186`).
- The drawer should be a list with a heading per purpose group, readable in order. Today it is a flat virtualised `ul` sorted by domain with no headings (`tool-index-dialog.tsx:99-103,171-183`); keep `aria-posinset` correct if headings are added outside the virtual list.
- Reduced motion: the global CSS disables animations and transitions (`global.css:216-236,263-281`). The dock reorders without animation today; any new "quiet shuffle" or unlocked-count animation must degrade to an instant swap.
- Tool names should be plain verbs first with the technical name in a tooltip. `toolLabel` exists (`tool-labels.ts:62-68`); the drawer currently prints both inline (`tool-index-dialog.tsx:40-43`).
- The phase banner must use the same phase words everywhere (`DAY_PHASES` in `phase-style.ts:15`); the outcome banner currently capitalises raw engine text (`outcome-banner.tsx:260-279`).
- Keyboard path: dock toolbar -> tool -> result; drawer -> locked card -> phase banner; Escape closes the drawer. Escape does not today (`GameScreen.tsx:751-761`; `use-focus-trap.ts:34-52`), though focus return on unmount is implemented (`use-focus-trap.ts:54-57`).
- At 360 px the dock wraps (`action-dock.tsx:222,278`) and drawer rows wrap (`tool-index-dialog.tsx:38`), but the Close button is 28 px and rows are below 44 px (`button.tsx:25`). Axe results are `unverified static`; the dialog has `aria-modal` and a label (`tool-index-dialog.tsx:119-124`), but the zero-row virtual list and the nested select need a real audit.

## Player mental model and learnability

- **Prerequisites:** the player knows a farming day has phases and rounds. The dock already teaches the round rule: "Each confirmed chore uses one round of the day" (`action-dock.tsx:163-165`).
- **Likely misconception:** "If a tool is not in the dock, it does not exist." The drawer is the answer, but it hides locked specialists and placeholders and gives no state (`GameScreen.tsx:312-316`; `action-catalog.ts:2693-2696`; `sessions/tools.ts:17-18`).
- **First success:** the recommended chore is always available and the coach points at it (`recommendation.ts:23-34,65-81`; `action-dock.tsx:168-217`), so the first use is likely to succeed.
- **Teaching order:** ready -> locked -> why -> when it opens -> where to find everything. Today the chain breaks at why (generic, sometimes wrong) and when (absent).
- **Safe practice:** practice runs exist but are started from Manual (`PlayScreen.tsx:435`); Guided only shows the badge (`farm-summary.tsx:298`). No all-phases-unlocked, locks-explained practice variant is visible - `unverified static`.

## Usability risks

- **A drawer row looks ready but is locked** - prevention: a state badge on the row before the tap; recovery: a locked card naming the phase and the next boundary.
- **A working tool is missing because it is a locked specialist, a placeholder or an alias** - prevention: list every declared tool with its state and make search alias-aware; recovery: the report path.
- **The lock reason is wrong** - "phase" for a phase-`'*'` tool locked by state or cash - prevention: the engine publishes the reason kind, and until then the UI says "why not published"; recovery: the phase banner link.
- **Trust risk: the dock changes silently between phases** - prevention: the phase banner, an unlocked count, and pinned tools that persist; recovery: a "what changed" line on the dock.

## Emotional experience and pacing

- **Before:** the morning scan of the tool rack. The recommended chore already leads the dock (`action-dock.tsx:194-217`), which is the right first beat.
- **During:** grabbing exactly the right tool. The state-blind drawer and raw registry names turn this into a hunt instead of a reach.
- **After:** confidence that the rack told the truth. A generic or wrong lock reason erodes exactly that.
- **Peak and ending:** the peak is a phase turn where the tool you needed appears exactly when promised; the ending is a dock you stop thinking about. Remove the dead-button and hidden-tool frustration rather than adding spectacle.

## Juice and feedback moments

- **Phase turn** (level 1): a quiet "N tools unlocked" line and a ready-first reorder (`action-dock.tsx:39-47` already sorts available first); reduced motion: instant reorder (`global.css:216-236,263-281`); sound: none.
- **First use of a new tool** (level 2): the receipt expands once with the "what this does" hint (`action-dialog.tsx:1111-1125`); reduced motion: static card; sound: a soft click, opt-in (`sfx.ts:44-49`).
- **Locked tool explained** (level 1): the lock card opens with the phase word and the next boundary; reduced motion: same; sound: none.

## Open questions

- Should the dock show every ready tool, or only the contextually relevant ones?
- Is a "coming later" section helpful, or does it spoil progression?
- How much phase detail do students need before the lock reasons make sense?
- Should a locked specialist appear in the dock's locked list, or only in the drawer?

## Acceptance criteria

- [x] A student can complete the core task without reading JSON or a tool name. - met on the dock path: chips show the label and a consequence line (`action-dock.tsx:73-87`), and the receipt maps names through `toolLabel` (`action-dialog.tsx:1000`); the drawer still prints raw names (`tool-index-dialog.tsx:41-43`).
- [x] Every expensive or irreversible action has a preview and a confirmation. - met: preview stage and receipt (`action-dialog.tsx:115,477-497`); irreversible actions require acknowledgement (`:219,834-836`).
- [x] The result is visible in the journal/inbox and can be inspected. - met: `recordTurnResult` writes the journal (`GameScreen.tsx:527-583`), details are expandable (`journal-panel.tsx:403-428`), and inbox entries link entities (`:661-676`).
- [ ] Every tool listed as ready runs and returns a real result. - unverified static end to end; by construction chips are enabled only when `action.available` (`action-dock.tsx:61-63`), which comes from `tool.available` (`action-catalog.ts:2668`), but this report has no runtime proof.
- [ ] Every locked tool names its phase or condition. - unmet: generic reason (`action-catalog.ts:2682-2684`); the declared phase is discarded (`types.ts:83-99`).
- [ ] A usable information tool cannot be missing from the dock and drawer. - unmet: specialists are excluded from the dock (`GameScreen.tsx:312-316`), locked specialists from the drawer (`action-catalog.ts:2693-2696`), and alias names from `listTools` (`registry.ts:1019-1021`).
- [x] The dock updates when the phase turns, with no stale lock. - met in code: event-stream refresh (`GameScreen.tsx:253-262`) and awaited refresh after advance (`:692-699`); the stale stamp lives in the Farm Desk (`farm-desk.tsx:187-203`), not the dock.
- [ ] No tool id, registry key or raw JSON appears in the dock or drawer. - unmet for the drawer (`tool-index-dialog.tsx:41-43`); the dock itself is clean (`action-dock.tsx:73-87`).
- [ ] Pinned tools persist across phases and appear in the dock with their current lock state. - unmet in Guided; Manual has a pin (`PlayScreen.tsx:879`).
- [x] Cost or time, when a tool has one, is unit-labelled on the row before use. - met for the round cost (`action-intents.ts:109-116`; `action-dock.tsx:88-92`); cash and owner hours are not on the row.
- [ ] A listed-but-locked tool produces an error card with a report path and a working alternative, never a silent dead button. - unmet: a disabled chip with a title (`action-dock.tsx:61-63`), no report, no alternative.
- [ ] At 360 px the dock and drawer have no horizontal overflow, targets are 44 px, and axe is clean with the drawer open. - unmet on 44 px: the Close button is `h-7` (`button.tsx:25`) and rows are `py-2` (`tool-index-dialog.tsx:38`); overflow and axe are `unverified static`.

## Core dependencies (out of scope)

- The tool registry, phase gating and dispatcher are engine-owned (`tools/registry.ts`, `runner/dispatcher.ts`); the UI displays the resulting available set and never decides on its own what is callable.
- Tool envelopes and phase-lock errors come from the engine; the UI reports them and never masks them. The dispatcher currently returns `PHASE_NOT_ALLOWED` for state-unavailable tools too (`dispatcher.ts:1297-1325`), so the UI cannot always tell a phase lock from a state lock until the engine publishes the reason kind.
- Placeholder flags and the alias tables are engine-owned (`registry-types.ts:88`; `registry.ts:936-945`); the server projection can only choose what to forward (`sessions/tools.ts:17-18`).
- A player-facing guarantee that every declared tool is listed needs the registry's declared set: today only `providerVisibleTools()` (`registry.ts:967-970`) knows it, while the server forwards `listTools()` (`registry.ts:1019-1021`) through `ToolView` (`sessions/tools.ts:29-49`).
