# Every enterprise you own is really on - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/10-activated-domain-invariants-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported. The Integrity desk can tell an honest per-enterprise story about state and levers - one row per engine capability domain, an explicit `present` / `missing` / `not active` state, a phase-scoped tool count, a lever count, and a footnote that names `checked` and `overnight chores` as unpublished with the engine's reasons (`integrity-desk.tsx:326-448`; `observation.ts:3190-3245`). The Farm desk also carries the engine's opportunity slice as a domain-grouped board (`farm-desk.tsx:305-324, 351-457`), and the season recap repeats one Engine coverage row per domain-bearing enterprise (`game/season-recap.ts:832-848`). What the dashboard does not do is the heart of the prompt: there is no Checked or Night work column, the matrix is not on the Farm board, a gap has no detail, enabling action or report, and Night still runs without a per-enterprise preview. A player who adds a hive gets Apiary and Bees chips under Active domains and a hive-attention count in the Apiary desk, but from the Farm board cannot tell whether anything checks, offers or services it overnight.

## What the prompt asks for

- **Honest coverage per active enterprise:** a check, an opportunity and a night behaviour - or the UI says exactly which one is missing, never a silent pass.
- **No invisible enterprise:** stored state that is never checked, offered or serviced must surface as Needs attention, not as healthy.
- **Opportunities that refresh:** a newly active enterprise's chances appear with a "new" word and a day stamp; stale ones say why they expired; values are bounded bands with a currency unit and an estimate label.
- **Night work visible before advancing:** a checkbox-style list of per-enterprise rules with a one-line effect, disabled rules carrying a text reason and a link to settings.
- **Real domains only:** farm, livestock, apiary, bees, machinery, storage, manure, aquaculture - no invented enterprise.
- **Conditional, not generic:** the audit is per active domain, not "the game is broken".
- **Surfaces:** Enterprise health matrix on the Farm board, a gap detail drawer, an opportunities list, a Night preview, a journal grouping, and an empty state.
- **Feedback:** the activation preview and receipt include coverage ("Checked: yes - Opportunity: none yet - Night work: none yet"); a gap is amber and says "not fully serviced yet"; a report ends in a receipt with reference, enterprise, column and day.
- **Accessibility:** icon + word cells, a keyboard grid with in-place row expansion and focus return, stacked cards at 360 px, 44 px targets, axe-clean, names like "Bees, Night work: None yet".
- **Progression:** crops only -> first optional enterprise -> planning across several -> comparing a full-coverage season with a gappy one.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Every active enterprise listed | partial | no | no | The Integrity table lists capability domains (`integrity-desk.tsx:377-400`) from `enterpriseCapabilityReport` (`active-domains.ts:123-152`); the Farm desk shows only active-domain chips (`farm-desk.tsx:622-643`); `/play` and `/ai` have no per-enterprise surface (the AI run detail groups tool calls by domain only - `decision-trace-panel.tsx:265-269, 348-380`) |
| Checked column | no | no | no | No `checked` field in `DomainCoverageView` (`protocol.ts:2510-2536`); the server names it unpublished (`observation.ts:3232-3237`); the table columns are Enterprise, Active, State, Tools, Levers (`integrity-desk.tsx:357-374`) |
| Opportunity column | partial | no | no | Per-row `Levers` count (`integrity-desk.tsx:393-398`) and the ranked list (`420-436`); the Farm Opportunity board groups by domain with a Pursue action (`farm-desk.tsx:305-324, 351-457`); `OpportunityView` has no value band or day stamp (`protocol.ts:4024-4033`) |
| Night work column | no | no | no | `DomainCoverageView` has no night field; the server says automation is not grouped by enterprise (`observation.ts:3238-3242`); rules carry field/herd/asset ids only (`protocol.ts:2164-2176`); the rule catalogue lives in the equipment desk (`equipment-desk.tsx:2454-2583`) |
| No enterprise shown as healthy when unserviced | no | no | no | `State` reports state evidence only; an active enterprise with no check or night rule shows `present` with no warning (`integrity-desk.tsx:383-392`); alerts fire only when an enabled domain's state is absent (`observe-alerts.ts:1844-1852`); the apiary's own Needs attention badge is colony health, not coverage (`apiary-desk.tsx:872-876`) |
| Gap shown as Needs attention with reason and action/report | partial | no | no | A `domain:` engine alert reaches the Office and Farm queues for unconfigured domains (`office-dialog.tsx:951-989`; `farm-desk.tsx:128-165`), with `get_action_capacity` as its enabling tool; no per-enterprise drawer or report exists for coverage rows (`integrity-desk.tsx:377-409`) |
| Opportunities refresh with day/new/expiry | partial | no | no | The context is rebuilt each turn; there is no day stamp, "new" word or expiry reason (`protocol.ts:4024-4033`; `farm-desk.tsx:450-453`) |
| Night preview before advancing | no | no | no | The sleep dialog lists phase and day only (`day-clock.tsx:128-268`); the Night card lists locked actions (`GameScreen.tsx:900-942`); the recap is after the fact (`day-recap-dialog.tsx:92-140`) |
| Morning result per enterprise | partial | no | no | Last-night executions are listed per asset with ran / did-not-run and reason (`day-recap-dialog.tsx:92-140`); `nightClose` is a finance summary, not per enterprise (`day-recap-dialog.tsx:142-247`) |
| Real enterprises only | yes | yes | yes | `activeDomains` (`active-domains.ts:11-35`) and the capability map (`49-107`), pinned by `domain-coverage.test.ts:30-83` |
| Coverage conditional per domain | partial | no | no | Each row carries its own state and note (`integrity-desk.tsx:377-400`), but there is no per-domain check or night piece |
| Activation preview and receipt with coverage | partial | partial | no | Shop cards show species housing/cycle/units or machine prices (`shop-dialog.tsx:337-380, 500-575`); a preview and receipt stage exist (`action-dialog.tsx:115, 470-489, 1043-1090`) but no coverage line; the preview-details projection has no domain field |
| Plain language | partial | partial | no | The Farm board humanises tools (`tool-labels.ts:62-94`); the Integrity list prints raw tool ids (`integrity-desk.tsx:424, 431`) and engine notes |
| Accessibility: icon + word, keyboard grid, 360 px cards, 44 px | partial | partial | partial | A semantic table with row headers (`integrity-desk.tsx:352-402`), but no expandable rows, grid keyboard path or drawer; `size="sm"` targets are 28 px (`integrity-desk.tsx:1360-1367`; `button.tsx:25`); no responsive card layout |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent.

## Gaps

Resolved since the last run: none of the prior findings is fully resolved. The parts that have moved: the Integrity desk renders the server's `unpublished` entries under the table, naming `checked` and `overnight chores` instead of leaving the absence unexplained (`integrity-desk.tsx:403-409`; `observation.ts:3232-3243`); a server test pins the eight real domains, active-row presence and both unpublished fields (`src/_elysia/app/tests/domain-coverage.test.ts:30-83`); the Farm desk presents the opportunity slice as a domain-grouped board with a Pursue action (`farm-desk.tsx:305-324, 351-457`); and the season recap carries a per-enterprise Engine coverage row (`game/season-recap.ts:832-848`; `components/game/season-recap.tsx:75-101`). The matrix itself remains Office-only, without Checked or Night work columns, without a gap action and without a Night preview.

- **[Critical] The two columns that make coverage real are absent.** The table's columns are Enterprise, Active, State, Tools, Levers (`integrity-desk.tsx:357-374`); there is no Checked and no Night work cell per row (`integrity-desk.tsx:377-400`). The server explains why - the shared invariant hub publishes no per-domain pass row and automation rules are not grouped by enterprise (`observation.ts:3232-3243`) - and the footnote is honest, but a player scanning a hive's row sees `present` and no warning, which reads as "on".
- **[Critical] A gap has no detail, no enabling action and no report.** The State cell prints the engine note (`integrity-desk.tsx:383-392`); there is no row expansion, drawer, action or report form for coverage. The only Needs-attention path for a domain is the engine's `domain:` alert, which fires only when an enabled domain's state is absent and whose enabling tool is `get_action_capacity` - a crew/capacity readout (`observe-alerts.ts:1841-1853`; `scheduler.ts:194-200`) - not a setup action. The Integrity "Findings" report covers probe findings (NAV residual, cash difference, duplicates) and only copies to the clipboard (`integrity-desk.tsx:1277-1305, 1977-1987`).
- **[High] The Farm board has no enterprise health; the matrix is one tab among 30.** `TABS` has 30 desks and Integrity is one (`office-dialog.tsx:205-209`, rendered at `282`). The Farmstead board shows fields, herds, buildings and an apiary card with a hive-attention count (`farm-board.tsx:359-402, 480-584`), and the Farm desk's only per-enterprise status element is the collapsed Active domains badge list (`farm-desk.tsx:622-643`), which lists active domains with no state.
- **[High] Night runs without a preview.** The sleep dialog shows phase, day, sleep length and an interrupt choice (`day-clock.tsx:128-268`); the Night card lists locked actions and a Wake button (`GameScreen.tsx:900-942`); the only per-rule view is the equipment desk Rule catalogue (`equipment-desk.tsx:2454-2583`), which shows enabled/paused and a target but gives no reason for a paused rule and no "will run tonight" determination. `AutomationRuleDeskView` carries `fieldId`, `herdId`, `assetId` and no enterprise (`protocol.ts:2164-2176`). The last-night list in the day recap is after the fact (`day-recap-dialog.tsx:92-140`).
- **[High] Opportunities have no value band, unit, day stamp or expiry.** `OpportunityView` is id, label, tool, requires, enablingTool, available, rank (`protocol.ts:4024-4033`); the board states that value, effort, distance and expiry are not published (`farm-desk.tsx:408-417, 450-453`). There is no refresh control either - the list changes only when the turn context is rebuilt. The Integrity list shows a raw tool id instead of an enterprise tag and a value band (`integrity-desk.tsx:420-436`). A refreshed offer is indistinguishable from yesterday's.
- **[High] The activation preview and receipt say nothing about coverage.** The shop shows species housing/cycle/units/products (`shop-dialog.tsx:337-380`) or machine price rows (`500-575`), and the purchase wizard has Details -> Review -> Receipt (`action-dialog.tsx:115, 470-489, 1043-1090`), but the preview-details projection has no domain or coverage field and the receipt is the generic ToolReceipt. The dialog does show the tool's domain badge (`action-dialog.tsx:329-335`): the enterprise is named, its coverage is not.
- **[Medium] An active but unserviced enterprise is not shown as Needs attention.** `domainCapabilityMap` only compares activation against state presence (`active-domains.ts:49-107`), so an enterprise with no validator, no lever and no night rule raises nothing; `enterpriseAlerts` iterates only enabled-but-absent capabilities (`observe-alerts.ts:1844-1852`). The matrix repeats this: `present` is the only health word.
- **[Medium] The table is not scoped to active enterprises and speaks in state-model jargon.** `enterpriseCapabilityReport` returns the union of active domains and every capability domain (`active-domains.ts:123-132`), so a crops-only farm sees seven rows - including apiary, livestock, manure and aquaculture - with notes such as "no herd state (legacy)" (`active-domains.ts:59, 65, 77, 95`). There is no empty state. Apiary and Bees are two rows for one hive operation (`active-domains.ts:16-18, 148`), and Bees can show Tools 0 / Levers 0 while its note says hive work is served by apiary.
- **[Medium] Tools and Levers are phase-dependent counts with no direction.** `tools` counts available tools in the current phase and `opportunities` counts visible levers (`observation.ts:3193-3214`), and the footnote says the basis includes the phase (`observation.ts:3231`). A count that drops at evening reads as the enterprise breaking rather than as a tool being out of phase.
- **[Medium] The season recap coverage row is neutral text for a missing enterprise and covers only three domains.** `domainCoverageEntry` always uses state `reported` and prints `${row.state} · N tool(s) · N lever(s)` (`game/season-recap.ts:832-848`), and `RecapRowView` distinguishes only `estimated` (`components/game/season-recap.tsx:20-46`); a `missing` row has no warning. Only animals, apiary and equipment map to a domain (`game/season-recap.ts:810-817, 901-911`), so storage, manure, aquaculture, bees and farm never appear in the recap coverage.
- **[Medium] The matrix does not meet the 360 px / keyboard standard.** It stays a five-column table with long notes inside cells (`integrity-desk.tsx:352-402`) with no card layout at small widths; rows cannot expand; there is no grid arrow navigation or drawer focus return; the nearby Try it control is `size="sm"` = 28 px (`button.tsx:25`) not 44 px (`integrity-desk.tsx:1360-1367`). Whether the Office pane actually overflows at 360 px is `unverified static`. Cell accessible names come only from table semantics; there is no "Bees, Night work: None yet" pattern.
- **[Low] Gap copy is audit language, not reassurance.** The only words for a gap are "missing" (`integrity-desk.tsx:386-390`) and the footnote's "shared invariant hub", "registry domain tag" (`observation.ts:3231-3237`; rendered `integrity-desk.tsx:403-409`). Nowhere does it say the prompt's line: "Nothing is wrong with your farm - this enterprise just isn't fully serviced yet."

## Proposed UX

- **Enterprise health on the Farm board, not only in the Office.** A compact strip under the Farmstead board (or at the top of the Farm desk) with one row per active enterprise and three cells: Checked, Chances to profit, Overnight chores. Cells are icon + word: `Yes`, `None yet`, `Waiting for an asset`, `Not published`. Rows expand in place; no new full-screen table.
- **Gap detail drawer.** Opening a row names the enterprise, the column, what it means in play ("Hives are active but no overnight check runs, so colony health won't update"), the enabling action (Bind an automation rule, Hire a worker, Open the Apiary desk) and a Report button. It separates "Nothing is wrong with your farm" from the missing piece.
- **Night preview in the Sleep dialog.** Before "Sleep" or "Next phase", list every enabled rule by enterprise with a one-line effect, a "waiting for an asset" row for a rule with no serviced target, and a line for enterprises with no rules. The same list with actual outcomes and reasons becomes the wake receipt, matching today's day-recap shape (`day-recap-dialog.tsx:92-140`).
- **Opportunity entries that age.** Each card keeps its enterprise group and adds a day stamp, a "new" word on the first day, an estimate band with unit (`$1,200-$1,800 est.`) when the engine publishes one, and an expiry line when it does not. Until the server publishes a band, the card keeps today's honest "value, effort, distance and expiry are not published" (`farm-desk.tsx:408-417`).
- **Activation preview and receipt with a coverage block.** In the ActionDialog review step, after the engine's settlement preview, show the enterprise that will activate and the coverage it will and will not get; the receipt repeats the block and links to the refreshed row. Because the receipt turn may not carry the new row, the link is the honest fallback.
- **Report flow with a real receipt.** Row menu -> Report opens a small form with the enterprise and column preselected, optional free text, and a submit that ends in a receipt such as "Finding FB-123 · Bees · Overnight chores · day 42". It needs a server endpoint; the current Findings report only copies to the clipboard (`integrity-desk.tsx:1298-1305`).
- **Plain words and an empty state.** "checked for problems", "chances to profit", "overnight chores"; a crops-only farm sees "No enterprises beyond crops yet. Activate one to see its coverage." instead of seven rows saying "legacy".

## Data and server needs

- `DomainCoverageView` today carries only `domain`, `active`, `state`, `note`, `tools`, `opportunities`, `activeCount`, `toolsBasis` and `unpublished` (`protocol.ts:2510-2536`). The matrix needs per-row `checked` (state + reason), `overnight` (rule ids/kinds, enabled/disabled, reason), an `enablingTool`, and opportunity band/day/expiry fields.
- The Checked column needs engine-owned per-domain validator results; the shared invariant hub publishes no per-domain pass row (`observation.ts:3232-3237`). Until then the cell must say "not published" per row rather than be omitted.
- The Night work column needs an enterprise tag on standing rules and executions: `AutomationRuleDeskView` has `fieldId`, `herdId`, `assetId` only (`protocol.ts:2164-2176`), and `lastNight.executions` carries rule id, kind, applied and reason (`protocol.ts:2196-2205`). A server join from asset/field/herd to enterprise is the minimum; an engine tag is better.
- `OpportunityView` has no value band, unit, estimate basis, day stamp or expiry (`protocol.ts:4024-4033`; mapping `observation.ts:6023-6046`). These are new server fields; the UI must not invent a band.
- The activation receipt needs the post-purchase coverage row in the turn result; today the preview-details projection has no domain field and the receipt is the generic ToolReceipt (`action-dialog.tsx:984-1008, 1043-1090`).
- A report needs a server channel and a finding reference with day; `FindingsCard`'s report is a clipboard copy plus local storage (`integrity-desk.tsx:1277-1305, 1977-1987`).
- Keep the matrix reading `context.desks.domainCoverage` (`observation.ts:3743`; `integrity-desk.tsx:1378-1383`) rather than re-deriving a domain from farm state - the current source is the right one.

## Accessibility

- The semantic table is a good base: caption, `scope="col"` headers and `scope="row"` enterprise names (`integrity-desk.tsx:352-402`). Keep it and add the missing controls rather than replacing it with divs.
- A cell's accessible name must be enterprise + column + visible word ("Bees, overnight chores: None yet"). Today the name is only table semantics, with no per-cell state word.
- Rows must expand with Enter and the drawer must trap focus and return it to the row on close; there is no row control at all today (`integrity-desk.tsx:377-400`).
- At 360 px the matrix must collapse to one card per enterprise with three stacked rows and no horizontal overflow. Today it stays a five-column table with long notes in the State cell (`integrity-desk.tsx:352-402`); actual overflow at 360 px is `unverified static` without a browser.
- Targets must be 44 px. The Try it button is `size="sm"` = `h-7` (28 px) (`integrity-desk.tsx:1360-1367`; `button.tsx:25`), and the table has no targets at all.
- Icon + word, never colour alone: the `missing` cell already prints the word in warning colour (`integrity-desk.tsx:386-390`) - keep that pattern for amber gap cells.
- Reduced motion: no row slide; the refresh control, when added, shows a static "updated" word. Axe cleanliness with the drawer and Night preview open is `unverified static` until run.

## Player mental model and learnability

- **Prerequisites:** the student knows enterprises differ and that the farm has an overnight part; the Apiary desk and Active domains chips teach the first, the Night card the second.
- **Likely misconception:** "if it is under Active domains, it is fully on." The Farm board lists only active domain badges with no state (`farm-desk.tsx:622-643`), and the coverage matrix is 30 tabs away (`office-dialog.tsx:205-209`), so nothing corrects the assumption where the enterprise appears.
- **First success:** there is no completion moment today - no row turns all-ticked, no receipt says the enterprise is covered. The season recap's Engine coverage row is the only end-of-run echo (`game/season-recap.ts:832-848`).
- **Teaching order:** active enterprise -> checked -> chance to profit -> overnight chore -> gap report is not taught; the matrix opens with five technical columns and a footnote about a shared invariant hub.
- **Safe practice:** Practice mode exists at session start (`PlayScreen.tsx:436-438`, badge at `502`), but there is no cheap-enterprise scenario and no model of "a gap costs nothing here".

## Usability risks

- **An enterprise is silently unserviced** - prevention: a Farm-board row per active enterprise with an amber gap; recovery: the drawer names the missing piece and an enabling action. Today there is no row, no alert for a serviced-state enterprise (`observe-alerts.ts:1844-1852`) and no drawer.
- **Coverage is assumed from activation** - prevention: independent columns, never filled by buying; recovery: a hover explains which action fills which column. Today the `present` cell and the Tools/Levers counts invite exactly that reading (`integrity-desk.tsx:383-398`).
- **Levers read as guarantees** - prevention: a band with a unit and an estimate tag; recovery: a history of realised values. Today there is only a count and `available now` (`integrity-desk.tsx:420-433`), and the board says values are not published (`farm-desk.tsx:450-453`).
- **Trust risk: the Night runs a rule the player did not expect** - prevention: a preview derived from enabled rules and their serviced assets; recovery: the morning recap records the actual result with a no-execution reason. The recap half exists (`day-recap-dialog.tsx:92-140`); the preview half does not.
- **An amber gap is read as a broken farm** - prevention: "not fully serviced yet" and a drawer that separates "nothing is wrong" from the missing piece; recovery: the enabling action or the report. Today only "missing" exists (`integrity-desk.tsx:386-390`).
- **A paused night rule has no visible reason** - prevention: "waiting for an asset" in text beside the disabled checkbox; recovery: a link to that enterprise's automation settings. Today the catalogue shows `paused` with no reason (`equipment-desk.tsx:2520-2526`).
- **A report with no receipt** - prevention: a reference, enterprise, column and day on the receipt; recovery: the finding stays listed. Today Report copies to the clipboard and marks local storage silently (`integrity-desk.tsx:1298-1305`).

## Emotional experience and pacing

- **Before:** the pleasure of expanding, with a faint worry that the new hive is half-built. Today the Active domains chip is instant but says nothing about being serviced.
- **During:** the reassurance of a matrix that tells the truth row by row. Today the Integrity table reads as an audit of counters (`Tools`, `Levers`, "shared invariant hub") more than as reassurance.
- **After:** confidence that the farm runs every enterprise it claims. Today that needs a player to interpret a footnote that says two of the three questions cannot be answered.
- **Peak and ending:** the peak should be the first enterprise with all three columns ticked and a Night that visibly ran; the ending should be the season summary with no amber rows. Today the recap prints a neutral Engine coverage row and no amber count (`components/game/season-recap.tsx:75-101`). Remove the distrust of "decorative" purchases.

## Juice and feedback moments

- **Coverage row completes** (level 2): the last gap cell flips to a tick and the row settles; reduced motion: instant tick; sound: a soft latch, opt-in. Today no row can complete because there are no cells.
- **Opportunity appears** (level 2): the card enters its domain group with a "new" tag and the estimate band; reduced motion: instant with an outline; sound: none. Today the group count changes with no highlight (`farm-desk.tsx:380-437`).
- **Night ran per enterprise** (level 1): the wake receipt groups lines by enterprise with the rule name and the reason when it did not run; reduced motion: static list; sound: none. Today the recap groups by asset (`day-recap-dialog.tsx:109-133`).

## Open questions

- Should a gap block further enterprise purchases, or only warn? Nothing in the current shop gates on coverage (`shop-dialog.tsx:337-380`).
- Is "Night work" understandable to a student, or should it be "Overnight chores"? The server already uses "overnight chores" in its unpublished note (`observation.ts:3239-3242`).
- How many enterprises can a student track in a matrix before it needs grouping or filtering? The Integrity table already carries inactive rows for seven domains on a crops-only farm (`active-domains.ts:123-152`).
- Do phase-dependent `Tools` / `Levers` counts build trust or erode it, given the same enterprise's numbers change between morning and evening (`observation.ts:3193-3231`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Unmet** - the Integrity opportunity list prints `entry.tool` and `entry.enablingTool` raw (`integrity-desk.tsx:424, 431`), and the core coverage task cannot be completed at all.
- [ ] Every expensive or irreversible action has a preview and a confirmation. **Partial** - the ActionDialog has Details -> Review -> Receipt (`action-dialog.tsx:115, 470-489`), but the preview has no coverage block.
- [ ] The result is visible in the journal/inbox and inspectable. **Partial** - a receipt and the day recap exist (`action-dialog.tsx:1043-1090`; `day-recap-dialog.tsx:92-140`), but no coverage result is journalled.
- [ ] Every active enterprise appears in the matrix, and each column is filled from real engine coverage, never assumed from activation. **Unmet** - active domains do appear (`domain-coverage.test.ts:69-71`) and the caption states the intent (`integrity-desk.tsx:353-356`), but there are no Checked or Night work columns (`integrity-desk.tsx:357-400`).
- [ ] An enterprise with a missing check, opportunity or night behaviour is shown as Needs attention with a plain reason and an enabling action or report. **Unmet** - no per-enterprise attention, action or report exists (`integrity-desk.tsx:377-409`).
- [ ] The night preview lists what will run per enterprise before the player advances, and the morning journal records what actually ran. **Unmet** - no preview (`day-clock.tsx:128-268`); only the post-hoc recap by asset (`day-recap-dialog.tsx:92-140`).
- [x] Only the real enterprises the farm can have appear - no invented domains. **Met** - `activeDomains` + `domainCapabilityMap` (`active-domains.ts:11-35, 49-107`), pinned by `domain-coverage.test.ts:30-83`.
- [ ] The activation preview and the night preview show what will run per enterprise before the player commits; both end in a receipt. **Unmet** - no coverage in either (`shop-dialog.tsx:337-380`; `action-dialog.tsx:1043-1090`).
- [ ] Opportunity bands are unit-labelled estimates; disabled night rules state their reason in text. **Unmet** - `OpportunityView` has no band (`protocol.ts:4024-4033`); the rule catalogue prints `paused` with no reason (`equipment-desk.tsx:2520-2526`).
- [ ] At 360 px the matrix collapses to stacked cards with no overflow, targets are 44 px, and axe is clean for serious/critical issues with the drawer open. **Unmet** - five-column table, no card layout (`integrity-desk.tsx:352-402`), 28 px buttons (`button.tsx:25`), no drawer; axe is `unverified static`.
- [ ] A test names the invariant: an enterprise stored but unserviced shows Needs attention, and no column is filled by the act of activation alone. **Partial** - `domain-coverage.test.ts` covers real domains and row state, but not Needs attention or an activation-versus-coverage distinction.

## Core dependencies (out of scope)

- Which domains can activate and which capabilities exist are engine-owned (`active-domains.ts:11-35, 49-107`); the UI displays coverage and never infers it.
- Per-domain validator pass rows are not published by the shared invariant hub (`observation.ts:3232-3237`); the engine must publish them before a Checked column can be more than "not published".
- Night automation registration and enterprise grouping are engine-owned; the rule records carry field/herd/asset ids only (`protocol.ts:2164-2176`).
- Opportunity generation, refresh and any value band are engine-owned; the UI shows the published slice and must not estimate a band (`farm-desk.tsx:450-453`).
- A report/finding endpoint with references is a server capability; the UI cannot mint a receipt.
