# Observation surface - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/01-observation-surface-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md`. Static analysis only; no Playwright run.

## Verdict

The Farm Desk is a useful at-a-glance summary - it has a real freshness stamp, a prioritized "Needs you" queue, a labelled cash strip and a reconciled opportunity board - but the observation surface the prompt describes does not exist yet. There is no readiness slice, no per-slice source/stamp/drawer, no pin, no cached/live toggle and no coverage-gap reporting, and the domain strip actively tells the player that inactive domains are not reported even though the engine publishes the full coverage matrix. The desk's strongest trait is honesty about values it cannot see (committed cash, cash-flow absence, opportunity totals); its weakest is that missing or blocked things simply disappear instead of being shown as gaps.

## What the prompt asks for

- **See every actionable slice**: herd readiness, crew readiness, pending inputs, cash flow and each active domain on the desk, not only in engine state.
- **Act from what you see**: every slice names an enabling action before the player decides, or explicitly says that none exists.
- **Know how fresh it is**: a cached view is stamped with the phase it was built and never masquerades as live.
- **Cover the whole farm**: every active domain has a slice; a domain with no slice is shown as a gap, not silently omitted.
- **Stay honest about the unknown**: an unpublished value reads "not reported", never a guessed number.
- **Learn the shape of the farm**: the desk teaches which parts exist and which need the player today.
- **Controls**: refresh, open slice, jump to tool (entity preselected), pin, cached/live toggle, report a missing slice.
- **Modes**: the Guided Farm desk with queue, readiness, pending inputs, cash, domain strip, slice drawer, journal line and stale banner; the Manual observe form with herd/crew/input/domain pickers, a phase picker and a cached/live toggle; the AI cockpit job view with each observe call, slice counts, dropped state fields and phase stamps.
- **Trust**: estimates are labelled and visually distinct from settled values, every count expands to its rows, and the header total matches the visible rows.
- **Feedback**: a preview before commitment, an in-dialog receipt after, a journal line on every desk refresh, and an amber stale state that keeps old values readable.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Desk header with day, phase, cash and freshness | partial | no | no | Freshness stamp in the desk header (`farm-desk.tsx:484-501`); day/phase in the HUD (`farm-summary.tsx:240,336`), cash in the Cash block (`farm-desk.tsx:585-604`) |
| "Needs you" queue | yes | no | no | `needsYouRows` (`farm-desk.tsx:45-181`), rendered `503-583`; sources are carry-over orders, deadlines, alerts and actionable notices |
| Every row names an enabling action or says none exists | partial | partial | no | Verb button only when the action is available (`farm-desk.tsx:543-557`); a row without one says nothing |
| Herd readiness slice | no | no | no | `herdCare` is read only by the Animals desk (`animals-desk.tsx:3189,2243-2285`); the Farm Desk reads no readiness (`farm-desk.tsx:472-482`) |
| Crew readiness slice | partial | partial | no | Merged into `context.workers` (`observation.ts:5504-5514`) and shown on the People desk (`people-desk.tsx:291-414`); not on the desk |
| Pending inputs card | partial | partial | no | Raw id, unitless quantity, due day only, no action (`farm-desk.tsx:645-665`); generic `order_input` tool in Manual (`inputs.ts:158-164`) |
| Cash-flow strip with settled/estimate labels | yes | no | no | `cashStripRows` (`farm-desk.tsx:216-274`) rendered `585-604`; the estimate detail is hidden by `599` |
| Domain strip with active/inactive and gaps | partial | no | no | Active-only badges inside a collapsed details (`farm-desk.tsx:622-643`); full coverage is published (`protocol.ts:2737`) and rendered on the Integrity desk (`integrity-desk.tsx:1378-1383`) |
| Slice drawer with source badge and phase stamp | no | no | no | Entity links open the generic record page (`farm-desk.tsx:529-542` -> `office-dialog.tsx:1034`); no source, stamp, last-changed or "why this is here" |
| Pin a slice / cached-live toggle | no | no | no | No slice pinning; the client keeps only one latest context (`GameScreen.tsx:212-219`), so there is no cached view to toggle to |
| Refresh control and journal line | no | no | no | The stamp asks for a refresh (`farm-desk.tsx:200`) but refresh is session/action/SSE driven (`GameScreen.tsx:212-262`); the journal records turn results only (`GameScreen.tsx:527-536`) |
| Coverage-gap card and report action | no | no | no | No coverage-note concept on the desk; the Integrity desk marks findings (`integrity-desk.tsx:1300-1305`) |
| Honest "not reported" values | partial | partial | no | Committed and missing cash flow (`farm-desk.tsx:229-236,268-272`), opportunity totals (`442-447`); many fields are simply omitted |
| Manual observe form with entity/phase/cached controls | no | partial | no | `get_observation` is a generic tool with no schema fields (`sessions/tools.ts:43-46`; `observe.ts:312-362`); the tool browser and schema form exist (`PlayScreen.tsx:793-845`) |
| AI per-observe job detail | no | no | no | Transcript lists tool names only (`RunDetail.tsx:71-96,715-740`); no slice counts, dropped fields or phase stamps |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

Resolved since the last run: none of the previously raised Farm Desk gaps is fully closed in the current code. Two moved partway. Domain coverage is now on the wire - `DomainCoverageView` (`protocol.ts:2511-2536`) is served as `desks.domainCoverage` (`protocol.ts:2737`) and rendered by the Integrity desk (`integrity-desk.tsx:326-448,1378-1383`) - so the last report's "expose a domain coverage map" data need is resolved; the Farm Desk simply does not use it. The freshness rule also now has a named test for the stamp and the stale transition (`farm-desk.test.ts:50-74`), covering half of the final acceptance criterion; the refresh-failure half has nothing to test because there is no refresh control. Every other item - readiness off the desk, the dropped blocked verb, the six-row cap, no drawer/pin/toggle, raw pending inputs, active-only domains and no per-observe cockpit detail - still reproduces at the current line numbers.

- **[High] Readiness never reaches the desk.** The Farm Desk's locals are freshness, queue rows, cash rows, available tools and domains (`farm-desk.tsx:472-482`); it reads no readiness at all. Yet the herd slice already carries exactly what the prompt's readiness card wants: `readiness.herdCare` rows include `due`, `dueDay`, `enablingTool`, `blockedCapabilities`, `alternatives`, disease, bedding age and housing headroom (`herd-plan.ts:77-94`), and the Animals desk renders them (`animals-desk.tsx:2243-2285,3189`). Crew readiness is merged into `context.workers` (`observation.ts:5504-5514`) and shown on the People desk with blocked capabilities and alternatives (`people-desk.tsx:391-413`), though the parsed `dutyStatus` is never rendered (`crew-plan.ts:1008,1043`). A herd needing care or a blocked crew member therefore never enters "Needs you", because `needsYouRows` only reads carry-over orders, deadlines, alerts and notices (`farm-desk.tsx:45-181`).

- **[High] A blocked row silently loses its verb and reason.** The row's own doc comment promises that "a row without an enabling tool stays visible and says so" (`farm-desk.tsx:40-44`), but the render shows a button only when `row.tool` exists, the handler exists and `availableTools.has(row.tool)` (`farm-desk.tsx:543-557`, set built at `477-481`). There is no disabled verb, no reason and no alternative. A machine-breakdown work order is the concrete case: the engine's own guidance is repair first, then `activate_work_order` (`../farmbench/providers/prompt.ts:149`), while the desk hardcodes `activate_work_order` for every carry-over order (`farm-desk.tsx:87`). The deadline record's `replantTool` (`observe.ts:2087-2088`) is likewise never read.

- **[High] The domain strip omits inactive domains and tells the player they are not reported.** "Active domains" renders only `context.domains` - active enterprise names (`protocol.ts:4738`) - as badges and adds "only active domains are published; inactive ones are not reported" (`farm-desk.tsx:622-643`). That is false: `DomainCoverageView` publishes every enterprise with `active`, `state` (`present` / `missing` / `inactive`), a note, tool count and lever count (`protocol.ts:2511-2536`; built in `observation.ts:3185-3245`), and the Integrity desk renders the whole matrix (`integrity-desk.tsx:326-448`). The chips also carry no link to a slice or desk, so even an active domain gives the player nothing to open.

- **[Medium] The entity jump is a generic record page, and the verb does not preselect the entity.** The entity button opens the Office records dialog (`farm-desk.tsx:529-542` -> `GameScreen.tsx:1038-1041` -> `office-dialog.tsx:1034`), whose page prints raw engine field keys (`record-page.tsx:59-74`) and live metrics built from the same raw keys (`record-context.ts:57-67`) - not a slice drawer with source, phase stamp, last-changed day, enabling tool and a "why this is here" line. The verb calls `useToolByName`, which calls `openAction(action)` with no prefill or target (`GameScreen.tsx:504-507`), so the promised "matching guided form with the entity preselected" does not happen even when the button exists.

- **[Medium] The cash strip hides its own estimate details and cannot expand.** `cashStripRows` attaches real warnings - "Exceeds cash on hand in the window" and "Engine projection, not settled cash" (`farm-desk.tsx:237-245`) - but the render prints `row.value ?? row.detail ?? 'not published'` (`farm-desk.tsx:599`), so as soon as a value exists its detail is never shown. `CashFlowView` carries only the five totals (`protocol.ts:4339-4345`), so there is nothing to expand to either, even though the prompt's trust rule wants the rows behind each figure. The explicit Committed row (`farm-desk.tsx:268-272`) is the honest half that works.

- **[Medium] No refresh control, no cached snapshot, no pin and no journal line.** The stamp says "refresh for live values" (`farm-desk.tsx:200`) but there is no refresh button; `refresh()` is called only on session load, after a turn and on an SSE event (`GameScreen.tsx:212-219,250,260,632-728`). There is no cached context to toggle to, no pinning of a slice, and no journal line for a desk refresh - journal entries come only from turn results (`GameScreen.tsx:527-536`). Old values do survive a refresh because `setDetail` runs after the await (`GameScreen.tsx:212-219`), which is the one part of the desired behavior that already holds. The closest feedback is the HUD's boundary receipt of cash/alert/deadline deltas (`farm-summary.tsx:379-390`; `day-clock.tsx:85-121`), not a desk-level journal line.

- **[Medium] The queue cap and alert grouping lose actionable context.** Only six rows render; the rest go into "N more waiting" (`farm-desk.tsx:474-475,562-582`), and that overflow list drops due day, entity link and verb - so the seventh-most-urgent item is less actionable than the sixth. Alerts sharing an enabling tool are merged into one row (`farm-desk.tsx:124-165`): the label and entity belong to the first alert only, and "+N more" cannot be expanded. The heading count is the full total while six rows are visible (`farm-desk.tsx:505`), and the empty state does not say when the next check is.

- **[Medium] Pending inputs show a raw id, a unitless number and no action.** The card prints `productId` in mono, `quantity` with no unit, and "due day N" without the year index its key knows (`farm-desk.tsx:645-665`; `PendingInputView` at `protocol.ts:4331-4336`). The enabling tool exists: `order_input` is in the registry (`inputs.ts:158-164`), the shop's inputs tab already opens it with the product prefilled (`shop-dialog.tsx:693-697`), and product names can be resolved from `context.products` (`action-catalog.ts:1716-1731`; the market desk shows the pattern at `market-desk.tsx:1020-1042`). "No supplier yet" has no data behind it either - `PendingInputView` carries no supplier.

- **[Medium] The Manual observe form is a bare read.** In Manual, `get_observation` is just another tool in the browser (`PlayScreen.tsx:793-825`) with a `SchemaForm` (`PlayScreen.tsx:838-845`). The registry entry declares no `inputSchema` (`observe.ts:312-362`), so `listToolViews` falls back to `{ type: 'object', additionalProperties: true }` (`sessions/tools.ts:43-46`) and the form renders no herd/crew/input/domain pickers, no phase picker and no cached/live toggle. The dispatcher even supports `mode: 'delta'` (`dispatcher-transcript.ts:48-55`) and the tool reads `includeProvenanceGapReport` (`observe.ts:323-329`), but neither argument is declared, so a player cannot reach them.

- **[Medium] The AI cockpit has no per-observe view.** The job view is RunDetail: transcript rows show tick, phase, round, error code and a comma-joined list of tool names (`RunDetail.tsx:71-96`; panel `715-740`). There is no slice count, no dropped-field list and no phase stamp per call. The observability projection already adds a level/notes block to read results (`observability.ts:461-475`), and the manifest shows the run level (`RunDetail.tsx:369-372`), but none of that is joined to an observe call.

- **[Low] "Live" is decided from day and phase only.** `freshnessState` compares `builtAt.day`/`builtAt.phase` with the session's (`farm-desk.tsx:188-203`), although `builtAt` also carries a tick (`protocol.ts:4676-4680`) and `SessionView` has no tick field (`protocol.ts:1072-1106`). A context built at morning tick 3 and read at morning tick 9 still says "· live". It always prints the build stamp, so it does not fully masquerade - but the word "live" is a stronger claim than the check supports.

- **[Low] Raw engine names leak onto the desk.** The entity button reads `{kind}: {id}` (`farm-desk.tsx:540`), the verb's `title` is the raw tool (`farm-desk.tsx:550`), the opportunity board's "Why this card?" prints "Engine tool: {tool}" (`farm-desk.tsx:413`), and its footer tells the player to "open get_profit_levers" (`farm-desk.tsx:448`). The label module explicitly promises a raw engine id never reaches the player (`tool-labels.ts:45-49,62-68`), so these are exceptions rather than the standard.

- **[Low] The desk header is not the observation header the prompt describes.** It shows the title, a one-line description and the freshness stamp (`farm-desk.tsx:484-501`); day, phase and cash live in the HUD and the Cash block below (`farm-desk.tsx:585-604`). There is no stale banner above the desk - the amber state is the stamp itself.

## Proposed UX

- **Desk header**: day, phase and cash with units beside the freshness stamp ("Built at morning, day 12"), amber once the phase moves, plus a free Refresh button that reuses the existing `refresh` and keeps old rows visible until the new context lands; a two-option Cached / Live group with the current choice announced, defaulting to Cached.
- **Readiness card**: a herd row and a crew row - Ready / Busy / Blocked with the reason, due chore and day, and the alternative that still works - reading `herdCareRows(context.desks?.readiness)` and `context.workers`, both of which already exist on other desks. Blocked outranks Ready, and each row's jump button opens the tool with the herd/worker preselected.
- **"Needs you" queue**: every row keeps a verb; when it is unavailable, show the disabled verb with its reason and the working alternative, and "no tool yet" when none exists. Keep the overflow rows' due point, entity and verb, let an alert group expand to its members, and make the empty state name the next check.
- **Slice drawer**: open a row into a drawer with its fields in plain language, a Live / Cached at phase N badge, last-changed day, enabling tool and a one-line "why this is here"; the action previews cost and expected result before jumping, and the row can be pinned to the top across phases.
- **Domain strip**: drive it from `DomainCoverageView` instead of the active-only list - every enterprise chip visible, inactive ones greyed "not active yet", an active domain with `state: missing` marked as a gap, and each chip linking to its Office desk or slice. Delete the "inactive ones are not reported" sentence.
- **Pending inputs**: human product name, quantity with its unit, due date with year, and an Order button that opens `order_input` prefilled like the shop already does; when no supplier is known, say "no supplier yet" and what would unlock one.
- **Cash strip**: keep the settled/estimate distinction, print each row's detail under its value, and add an expander that lists the underlying rows where the engine publishes them - "not published" otherwise.
- **Coverage gap card**: "The engine does not report [slice] for [domain] yet", what is known, and a Report action that files a local coverage note (the Integrity desk's finding store is the existing pattern).
- **Manual observe form**: declare the observe arguments (`mode` full/delta, entity ids, phase) or add a dedicated observe form that uses the served context as pickers, with an explicit Cached / Live choice.
- **AI cockpit**: one transcript row per observe call with the tool, the slice keys returned, the observability level/notes, the phase stamp and a link to the result payload.

## Data and server needs

- Type `readiness` on `DeskViews` (`protocol.ts:2814`) or add a `ReadinessDeskView` with herd-care and crew rows; the payload already exists and is read as `unknown` by the Animals and People desks.
- Per-slice metadata: `source: 'live' | 'cached'`, `builtPhase`, `builtDay`, `lastChangedDay` and `whyHere` - or at least a per-desk stamp. A cached snapshot is also needed on the client for the toggle to be real (`GameScreen.tsx:212-219` holds one latest context).
- `CashFlowView` needs the underlying obligations if a cash figure is to expand (`protocol.ts:4339-4345`).
- `PendingInputView` needs a product label/unit and a supplier join (`protocol.ts:4331-4336`).
- Domain coverage needs no server work: `DomainCoverageView` is already served (`protocol.ts:2737`); the desk just has to read it.
- Manual observe needs a declared schema on `get_observation` (`observe.ts:312-362`) or a frontend adapter that builds pickers from the context; `mode: 'delta'` is already handled server-side (`dispatcher-transcript.ts:48-55`).
- The AI cockpit needs a per-call summary in the transcript entry or job event; `TranscriptEntryView` today carries only `toolCalls` (`RunDetail.tsx:71-96`).
- A refresh journal line can be client-side, like the existing boundary receipt (`day-clock.tsx:85-121`).
- Keep `redactSeeds` unchanged - readiness, cash and pending-input fields carry no seed keys (`observation.ts:255-278`).

## Accessibility

- Each desk section should be a landmark; the queue should be a list with roving focus - arrows move, Enter opens, Escape returns to the row - and the refresh control must be reachable from the header. Today the desk is plain `div`s (only opportunity groups use `<section aria-label>`, `farm-desk.tsx:383`) with no keyboard list behaviour.
- Ready / busy / blocked / stale must be icon plus text, never colour alone. The stamp is text plus amber (`farm-desk.tsx:492-500`), which is good, but its name never says "stale".
- Numbers use tabular figures (the cash `dd` does, `farm-desk.tsx:597`) and units come from `money` (`format.ts:2-9`); estimates use a dotted underline plus "(estimate)" (`farm-desk.tsx:278,594`), which is the right pattern to extend.
- 360 px: the strips must wrap or stack with no horizontal overflow. Rows use `flex-wrap` (`farm-desk.tsx:517,571,654`), but the 360 px layout and an axe pass are `unverified static`.
- Queue rows and every control must be 44 px. Today the verb button is `h-6` (24 px) and the entity button is roughly 18 px (`farm-desk.tsx:531-556`).
- Reduced motion: there is no row highlight or count-up on the desk to disable today; when they are added, the "updated" tag must remain. Sound stays opt-in and never the only channel.
- Copy stays at an 8th-grade level: explain "cached" as "a saved copy from earlier" and give domain jargon a first-use tooltip. The current "only active domains are published" line is both jargon-heavy and wrong.

## Player mental model and learnability

- **Prerequisites:** a day has phases and the farm keeps changing between them.
- **Likely misconception:** "If it is not on the desk, nothing is happening." The current domain strip actively teaches the wrong version of this - it equates "not on the strip" with "not reported". The desk should say it shows what needs the player, that the full inventory is one layer down, and that an empty queue never means an unchanged farm.
- **First success:** spotting one blocked chore and jumping from its row to the tool that clears it. Today the jump exists but loses the entity prefill, and a blocked chore loses its verb entirely.
- **Teaching order:** cash -> herd readiness -> pending inputs -> domain strip -> cached versus live -> coverage gaps, each introduced when it first has content.
- **Safe practice:** practice mode, pinned slices and a refresh that costs nothing - the player can explore without moving the clock.

## Usability risks

- **A cached slice is read as live** - prevention: a phase stamp on every slice and an amber stale state; recovery: a one-click refresh that keeps old values until the new ones arrive. Today there is one context-level stamp and no refresh control.
- **A "ready" badge hides a blocked capability** - prevention: blocked outranks ready and names the missing capability plus an alternative; recovery: the alternative is one jump away. Today the blocked row's verb disappears with no reason (`farm-desk.tsx:543-557`).
- **An active domain silently has no slice** - prevention: the domain strip lists every active domain and marks gaps; recovery: a coverage note with what is known. Today the strip is active-only and says inactive domains are not reported, while `DomainCoverageView` proves otherwise.
- **Trust risk: projected cash looks settled** - prevention: the estimate label, dotted underline and a calculation tooltip; recovery: expand to the underlying rows and dates. Today the label and underline exist but the warning text is suppressed by `row.value ?? row.detail` (`farm-desk.tsx:599`) and there is no expander.
- **A missing slice is read as zero activity** - prevention: a gap reads "not reported", never "0"; recovery: the domain chip links to whatever the engine does expose. The pending-input card and the absent readiness card currently just omit.
- **A merged alert row hides the other alerts** - prevention: keep the group expandable and show every entity it covers; recovery: open the underlying alert list. Today "+N more" is inert (`farm-desk.tsx:124-165`).

## Emotional experience and pacing

- **Before:** a morning scan with mild vigilance - what changed while I slept? The stale stamp supports this; the missing readiness slice does not.
- **During:** quick triage, each row a small legible decision rather than a hunt through menus. Dropped verbs and unprefilled jumps turn triage into a hunt.
- **After:** confidence that nothing actionable is hiding, even when the queue is not empty. The active-only domain strip undermines that confidence.
- **Peak and ending:** the peak is catching a blocked chore before it costs anything; the ending is the evening beat when the desk reconciles. Remove the feeling of digging through the machinery to find out what is wrong.

## Juice and feedback moments

- **Desk refresh** (level 1): changed rows settle with a short highlight and an "updated" tag while the amber stamp clears; reduced motion: the tag alone; sound: none.
- **Blocked chore cleared** (level 2): the row leaves the queue and the count drops; reduced motion: instant removal; sound: soft tick, opt-in.
- **Season coverage summary** (level 3): every domain that was active appears once with a check or a gap; reduced motion: static list; sound: quiet chime, opt-in.

## Open questions

- How many slices fit on the desk before it becomes a second full inventory the player stops reading?
- Should the morning desk lead with money or with readiness, given that students check one and ignore the other?
- What is the right freshness threshold - one phase, one day, or "until the underlying entity changes" - given that the client cannot see a tick?
- Is the "Needs you" queue meant to be the carry-over rail only, or should queued work orders blocked on crew or machines appear there too?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. - **unmet**: labels are humanized (`tool-labels.ts:62-68`), but raw ids and tool names still show (`farm-desk.tsx:413,448,540,656`).
- [x] Every expensive or irreversible action has a preview and a confirmation. - **met**: the shared dialog shows a risk label (`action-dialog.tsx:302-346`), a Review stage with dry-run preview (`471-588`) and a receipt (`1043-1134`); a tool that cannot dry-run says so (`518-521`).
- [x] The result is visible in the journal/inbox and can be inspected. - **met** for actions: turn results are appended to the journal (`GameScreen.tsx:527-536`) and the Journal tab renders it (`1074-1090`); a desk refresh itself is not journaled.
- [ ] Every actionable slice on the desk names an enabling action, or explicitly states that none exists. - **unmet**: the verb is silently dropped (`farm-desk.tsx:543-557`), there is no "no tool yet" line, and herd care never enters the queue.
- [ ] Cached slices show the phase they were built and are visually distinct from live ones. - **unmet**: there is only one context-level stamp (`farm-desk.tsx:188-203`); there is no per-slice source and no cached view.
- [ ] Every active domain appears in the domain strip, with a slice link or a visible gap. - **unmet**: chips only, no link, no gap (`farm-desk.tsx:622-643`).
- [x] A value the engine does not publish shows an honest "not reported" state instead of a UI estimate. - **met** for the values rendered: Committed (`farm-desk.tsx:268-272`), absent cash flow (`229-236`) and opportunity totals (`442-447`). Missing slices are omitted rather than marked, which is criteria 4 and 6.
- [ ] Readiness, pending inputs and cash flow each appear with units and settled/estimate labels. - **unmet**: readiness is absent and pending inputs are unitless (`farm-desk.tsx:657`); cash flow is labelled (`239-267`).
- [ ] The desk header count always matches the visible rows. - **unmet**: "Needs you (N)" is the full total while six rows render (`farm-desk.tsx:505,474-475`); the rest sit behind a details.
- [ ] Every slice action ends in an in-dialog receipt with the changed fields and the new phase stamp. - **unmet**: the receipt shows fate, lines and cash (`action-dialog.tsx:1043-1134`) but no new phase stamp and no "Back to the desk" (only "Do another", `1127-1131`).
- [ ] Entity jump targets are pickers with state, and cached/live is an explicit two-option choice; no typed id is required. - **unmet**: the observe form has no fields (`sessions/tools.ts:43-46`), there is no cached/live toggle, and the desk's entity links are buttons to record pages.
- [ ] At 360 px the strips stack without overflow, targets are 44 px, and axe is clean for serious/critical issues on the desk and drawer. - **unmet**: verb and entity targets are about 24 px and 18 px (`farm-desk.tsx:531-556`); wrapping classes exist but 360 px overflow and axe are `unverified static`.
- [ ] A test names the freshness rule: a cached slice built in the morning shows its stamp and turns stale when the phase advances, while a live refresh replaces values without blanking the old ones on failure. - **unmet (half)**: `farm-desk.test.ts:50-74` covers the stamp, the stale transition and the unpublished case; there is no test for the refresh-failure half because no refresh control exists.

## Core dependencies (out of scope)

- The observation contract decides which state fields exist and which carry an enabling tool; the UI displays them and never recomputes them.
- Cache keys, invalidation and per-phase freshness are engine-owned; `ContextBuiltAtView` is all the desk reads (`protocol.ts:4676-4680`).
- Herd and crew readiness, pending inputs and cash-flow figures are engine settlement outputs (`protocol.ts:2814,4331-4345`).
- Per-slice source/last-changed metadata is not published today; if it stays unprojected, that is an engine fix, not a UI estimate.
