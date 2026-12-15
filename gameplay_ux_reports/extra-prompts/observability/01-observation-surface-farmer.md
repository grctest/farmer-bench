# Observation surface - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/01-observation-surface-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Farm Desk now has a freshness stamp, a "Needs you" queue, a labelled cash strip, an active-domain strip, pending inputs and a reconciled opportunity board, but there is no readiness card, slice drawer, pin, cached/live toggle, coverage-gap card or explicit refresh, and several engine slices still never reach the desk.

## What the prompt asks for

- **See every actionable slice**: herd readiness, crew readiness, pending inputs, cash flow and each active domain on the desk, not only in engine state.
- **Act from what you see**: every slice names an enabling action before the player decides, or says none exists.
- **Know how fresh it is**: a cached view is stamped with the phase it was built and never masquerades as live.
- **Cover the whole farm**: every active domain has a slice; a domain without one is shown as a gap, not silently omitted.
- **Stay honest about the unknown**: an unpublished value reads "not reported", never a guessed number.
- **Learn the shape of the farm**: the desk teaches which parts exist and which need the player today.
- **Controls**: refresh, open slice, jump to tool, pin, cached/live toggle, report a missing slice.
- **Stale-phase banner** above the desk when the cached view predates the current phase.
- **Estimates** are labelled and visually distinct from settled values.
- **Trust**: every desk count expands to the rows it came from and the header total matches the visible rows.
- **Journal line** whenever the desk refreshes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Desk header with day, phase, cash and freshness | partial | no | no | Freshness stamp only in the desk header (`farm-desk.tsx:472-489`); day/phase in the HUD and cash in the Cash section (`577-590`) |
| "Needs you" queue | yes | no | no | `needsYouRows` (`farm-desk.tsx:44-173`), rendered `491-571` from work orders, deadlines, alerts and actionable notices |
| Every row names an enabling action | partial | no | no | Verb button rendered only when the action is available (`farm-desk.tsx:531-545`); no "no tool yet" line |
| Herd readiness slice | no | partial | no | `readiness.herdCare` is published (`observe.ts:4647-4656`) and read only by the Animals desk (`animals-desk.tsx:2873-2875`); nothing on the Farm Desk |
| Crew readiness slice | partial | partial | no | `readiness.crew` is merged into `context.workers` (`observation.ts:4489-4600`) and shown in Crew > People (`people-desk.tsx:300-430`), not on the desk |
| Pending inputs card | partial | partial | no | `farm-desk.tsx:631-651` lists raw product id, quantity and due day; `get_inventory` is the Manual read (`observe.ts:420-445`) |
| Cash-flow strip with settled/estimate labels | yes | no | no | `cashStripRows` (`farm-desk.tsx:208-266`): cash and debt settled, payables/runway estimate, committed explicitly unavailable |
| Domain strip with active/inactive chips | partial | no | no | Active domains only, inside a collapsed details (`farm-desk.tsx:608-629`); no per-domain slice or gap |
| Slice drawer with source badge and phase stamp | no | no | no | Rows are plain list items with no detail, source or "why this is here" (`farm-desk.tsx:501-547`) |
| Pin a slice | no | no | no | No pinning concept on the desk |
| Cached / live toggle | no | no | no | One latest context is served (`GameScreen.tsx:209-216`); no alternate view |
| Refresh verb | no | no | no | Copy says "refresh for live values" (`farm-desk.tsx:190-193`) but refresh is SSE-driven only (`GameScreen.tsx:245-254`) |
| Coverage-gap card and report action | no | no | no | No coverage concept in the frontend |
| Honest "not reported" values | partial | partial | no | Cash committed row and opportunity footer do it (`farm-desk.tsx:260-264`, `428-443`); many rows simply omit a field |
| Journal line on desk refresh | no | no | no | Journal entries come from actions (`language.ts`), not desk refreshes |
| AI job view of observe calls | no | no | no | Run detail lists tool names only (`RunDetail.tsx:667-668`); no slice counts, dropped fields or phase stamps |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- Herd and crew readiness are absent from the Farm Desk: `desks.readiness` is typed `unknown` (`protocol.ts:2431`), herd care is consumed only by the Animals desk (`animals-desk.tsx:2873-2875`), and crew readiness by the Crew tab (`observation.ts:4489-4600`).
- A blocked "Needs you" row loses its verb and reason: `farm-desk.tsx:531-545` renders the button only when `availableTools.has(row.tool)`, so a disabled action is silently dropped instead of shown with its reason and alternative.
- The queue caps at six rows and the "more waiting" list drops due day, entity and tool (`farm-desk.tsx:463-465`, `550-570`).
- The freshness stamp can tell the player to refresh, but there is no refresh control; the context only updates when an SSE event triggers `refresh` (`farm-desk.tsx:185-194`, `GameScreen.tsx:209-254`).
- There is no slice drawer: no field list, source badge, last-changed day, enabling tool or "why this is here" (`farm-desk.tsx:501-547`).
- The domain strip lists only active domains and says inactive ones are not reported; there is no slice link per domain and no gap marker (`farm-desk.tsx:608-629`).
- Pending inputs show raw `productId` and a unitless quantity with no ordering action (`farm-desk.tsx:631-651`), against the UI standard that a player surface never shows a raw id.
- No pin, no cached/live toggle, and no coverage note; the desk can only offer what the last context happened to contain.
- Cash rows cannot be expanded to their underlying rows; only the payable total is a projection (`farm-desk.tsx:197-266`).
- The AI run view has no per-observe-call detail - no slices returned, dropped fields or phase stamp (`RunDetail.tsx:667-668`).

## Proposed UX

- **Desk header**: day, phase, cash with units and a freshness stamp ("Built at morning, day 12"), amber once the phase moves, plus a free Refresh button beside it; refreshing keeps old values visible until the new ones arrive.
- **"Needs you" queue**: each row keeps source, entity, plain state, due point and verb; when a tool is unavailable the row prints the reason and the working alternative, and "no tool yet" when none exists.
- **Readiness card**: a herd row and a crew row - ready / busy / blocked with a reason, the due chore and day, and the alternative that still works - both reading the same published fields the Animals and Crew tabs use.
- **Pending inputs**: human product names, quantity with its unit, needed-by day, and an Order action that opens the input form preselected; "no supplier yet" plus the unlock when there is none.
- **Cash strip**: keep the settled/estimate distinction, add an expander per figure that lists the rows behind it, and keep "Committed - not published" as an explicit row.
- **Domain strip**: every domain chip, inactive ones greyed with "not active yet", active ones linking to their slice or reading "not reported" with what is known.
- **Slice drawer**: opening a row shows its fields, a Live / Cached at phase N badge, last-changed day, enabling tool and a one-line "why this is here"; actions preview cost and expected result before jumping to the tool.
- **Pin and toggle**: pin keeps a slice at the top across phases; cached/live is a two-option group with the current choice announced, defaulting to cached.
- **Coverage-gap card**: "The engine does not report [slice] for [domain] yet." with what is known and a report action that files a note.
- **Primary flow**: open the desk -> scan the queue -> open one slice -> read source and enabling tool -> press the verb -> preview and confirm in the action dialog -> the slice updates and a journal line records it.

## Data and server needs

- Type `readiness` on `DeskViews` (`protocol.ts:2431`) and project herd care and crew readiness as first-class slices with `due`, `dueDay`, `enablingTool`, `blockedCapabilities` and `alternatives`.
- Add per-slice metadata: `source: 'live' | 'cached'`, `builtPhase`, `builtDay`, `lastChangedDay` and a `whyHere` reason.
- Add an explicit refresh path (`GET /api/sessions/:id` is already re-fetched by `refresh`, `GameScreen.tsx:209-216`) plus a cached snapshot if the toggle is to be real.
- Expose a domain coverage map from `observe.ts` so the strip can show a gap instead of omitting an inactive domain.
- Project `pendingInputs` with product label and unit, and an enabling order tool (`PendingInputView`, `protocol.ts:3822-3827`).
- Carry `cashFlow` rows with their underlying obligations so an estimate can be expanded (`CashFlowView`, `protocol.ts:3830-3836`).
- Keep `redactSeeds` unchanged; none of these fields carry seed keys.

## Accessibility

- Each desk section is a landmark; the queue is a list with roving focus - arrows move, Enter opens, Escape returns focus to the row - and the refresh control is reachable from the header.
- Ready / busy / blocked / stale are icon plus text plus a number, never colour alone; the stale row's accessible name includes the word "stale".
- Numbers use tabular figures with units; estimates keep a dashed underline and an "estimate" word in the accessible name.
- 360 px: domain chips wrap, the cash strip stacks, and no row overflows; queue rows and the refresh button are 44 px; axe clean on the desk and with the drawer open.
- Reduced motion removes row highlights and count-ups; the "updated" tag remains; sound is opt-in and never the only channel.
- Copy stays at an 8th-grade level: "cached" is explained as "a saved copy from earlier", and domain jargon gets a first-use tooltip.

## Player mental model and learnability

- **Prerequisites:** a day has phases and the farm keeps changing between them.
- **Likely misconception:** "If it is not on the desk, nothing is happening." The empty state and the domain strip must say the desk shows what needs the player, not the whole farm.
- **First success:** spotting one blocked chore and jumping from its row to the tool that clears it.
- **Teaching order:** cash -> herd readiness -> pending inputs -> domain strip -> cached versus live -> coverage gaps, each introduced when it first has content.
- **Safe practice:** practice mode, pinned slices, and a refresh that costs nothing - the player can explore without moving the clock.

## Usability risks

- **A cached slice is read as live** - prevention: a phase stamp on every slice and an amber stale state; recovery: one-click refresh that keeps old values until the new ones arrive.
- **A "ready" badge hides a blocked capability** - prevention: blocked outranks ready and names the missing capability plus an alternative; recovery: the alternative is one jump away.
- **An active domain silently has no slice** - prevention: the domain strip lists every active domain and marks gaps; recovery: a coverage note with what is known.
- **Trust risk: projected cash looks settled** - prevention: estimate label, dashed underline and a calculation tooltip; recovery: expand to the underlying rows and dates.
- **A missing slice is read as zero activity** - prevention: a gap reads "not reported", never "0"; recovery: the domain chip links to whatever the engine does expose.

## Emotional experience and pacing

- **Before:** a morning scan with mild vigilance - what changed while I slept?
- **During:** quick triage, each row a small legible decision rather than a hunt through menus.
- **After:** confidence that nothing actionable is hiding, even when the queue is not empty.
- **Peak and ending:** the peak is catching a blocked chore before it costs anything; the ending is the evening beat when the desk reconciles. Remove the feeling of digging through the machinery to find out what is wrong.

## Juice and feedback moments

- **Slice refresh** (level 1): changed rows settle with a short highlight and an "updated" tag; reduced motion: the tag alone; sound: none.
- **Blocked chore cleared** (level 2): the row leaves the queue and the count drops; reduced motion: instant removal; sound: soft tick, opt-in.
- **Season coverage summary** (level 3): every domain that was ever active appears once with a check or a gap; reduced motion: static list; sound: quiet chime, opt-in.

## Open questions

- How many slices fit on the desk before it becomes a second full inventory the player stops reading?
- Should the morning desk lead with money or with readiness, given that students check one and ignore the other?
- What is the right freshness threshold - one phase, one day, or "until the underlying entity changes"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every actionable slice on the desk names an enabling action, or explicitly states that none exists.
- [ ] Cached slices show the phase they were built and are visually distinct from live ones.
- [ ] Every active domain appears in the domain strip with a slice link or a visible gap.
- [ ] A value the engine does not publish shows an honest "not reported" state instead of a UI estimate.
- [ ] Readiness, pending inputs and cash flow each appear with units and settled/estimate labels.
- [ ] The desk header count always matches the visible rows.
- [ ] Every slice action ends in an in-dialog receipt with the changed fields and the new phase stamp.
- [ ] Entity jump targets are pickers with state, and cached/live is an explicit two-option choice; no typed id is required.
- [ ] At 360 px the strips stack without overflow, targets are 44 px, and axe is clean for serious/critical issues on the desk and drawer.
- [ ] A test names the freshness rule: a cached slice built in the morning shows its stamp and turns stale when the phase advances, while a live refresh replaces values without blanking the old ones on failure.

## Core dependencies (out of scope)

- The observation contract decides which state fields exist and which carry an enabling tool; the UI displays them and never recomputes them.
- Cache keys, invalidation and per-phase freshness are engine-owned.
- Herd and crew readiness, pending inputs and cash-flow figures are engine settlement outputs.
- If a state field never reaches the observation, that is an engine fix, not a UI estimate.
