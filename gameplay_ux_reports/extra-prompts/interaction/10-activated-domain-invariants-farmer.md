# Every enterprise you own is really on - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/10-activated-domain-invariants-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the enterprise coverage matrix and the engine-ranked chance-to-profit list now exist in the Integrity desk's Boundaries tab, but the matrix publishes no per-domain check or night-work verdict (both are stated as "not published"), and the night preview, activation preview, per-enterprise morning journal and gap drawer are still missing.

## What the prompt asks for

- **Domain coverage is honest:** each active enterprise either has a check, an opportunity and a night behaviour, or the UI says exactly which is missing.
- **No invisible enterprise:** an enterprise stored in state but never checked, offered or serviced is surfaced as Needs attention, never as healthy.
- **Opportunities refresh:** profit chances for a newly active enterprise appear in the desk and refresh with the day.
- **Night work is visible:** what the farm does per enterprise at night is listed before the player advances to Night.
- **Real domains only:** farm, livestock, apiary, bees, machinery, storage, manure, aquaculture - no invented ones.
- **Coverage is conditional:** the audit is per active domain, not a generic "the game is broken" complaint.
- An **Enterprise health matrix** on the Farm board with Checked, Opportunity and Night work columns.
- An **Opportunities list** with enterprise tag and estimate band, a **Night preview card**, and journal lines grouped by enterprise.
- A **gap detail drawer** naming the missing piece, what it means in play, and an enabling action or report button.
- An **activation preview** naming the coverage a new enterprise will get, and an **empty state** for the crops-only farm.
- Plain words: "validator" shown as "checked for problems", "opportunity" as "chance to profit".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Active enterprises from real state | yes | partial | no | Engine list from state presence (`active-domains.ts:11-35`), published as `domains` (`observe.ts:4377`) and projected onto `TurnContext` (`protocol.ts:3953-3954`, `observation.ts:4845-4847`, `:4968`); Farm Desk renders chips (`farm-desk.tsx:444`, `:467-484`); Manual only filters tools by domain (`PlayScreen.tsx:236`, `:751-753`); no cockpit consumer |
| Real enterprises only, no invented domains | yes | no | no | Rows are `activeDomains` plus capability-map keys (`active-domains.ts:126-155`); the desk test pins the eight real domains (`domain-coverage.test.ts:29-38`, `:56-57`) |
| Matrix of enterprises | partial | no | no | `DomainCoverageCard` in Office > Integrity > Boundaries (`integrity-desk.tsx:332-454`, tab at `:1348`, mounted `:1379-1384` with `desks.domainCoverage`); not on the Farm board, which draws fields, herds, apiary and buildings (`farm-board.tsx:88`, `:104`, `GameScreen.tsx:1046-1063`); `desks.domainCoverage` has no other consumer |
| Per-enterprise activation and state evidence | yes | no | no | Active/State columns with the engine note (`integrity-desk.tsx:383-398`); state is present, missing (warning colour) or not active (`protocol.ts:2203-2215`); `activeCount` badge (`integrity-desk.tsx:348-350`) |
| Tool and lever counts per enterprise | partial | no | no | Tools/Levers columns (`integrity-desk.tsx:399-404`) joined from available tools by registry tag or prerequisite and from visible levers by tool domain (`observation.ts:2965-2996`); `toolsBasis` is printed so a zero is not a service claim (`:3000`, `integrity-desk.tsx:409-415`) |
| Per-domain invariant (check) verdict | no | no | no | Explicitly unpublished: the shared invariant hub publishes no per-domain pass row (`observation.ts:3002-3006`; hub scope `invariants.ts:1-9`); the same absence is named for Tool commit, Night tick and Reload (`integrity-desk.tsx:286-325`) |
| Per-enterprise night work | no | no | no | Explicitly unpublished: "automation rules are not grouped by enterprise in the observation" (`observation.ts:3007-3011`); automation records and a rule drawer live in the equipment desk (`equipment-desk.tsx:2004-2074`, `:2075-2124`) with a "No rule bound - nothing will run" warning (`automation-plan.ts:59`, `:203`) |
| Invisible enterprise surfaced | partial | no | no | An enabled-but-absent domain raises a high alert (`observe-alerts.ts:1785-1797`) with `get_action_capacity` (`:4608`); the matrix shows `missing` in warning colour (`integrity-desk.tsx:389-397`); no Needs attention grouping or report in the matrix |
| Opportunities list | partial | no | no | Opportunity Board on the Farm Desk (`farm-desk.tsx:317-423`, `:547-551`) and "Chances to profit" in the coverage card (`integrity-desk.tsx:418-450`), fed by `opportunities` slotted from the engine slice (`observation.ts:4855-4878`, `:4969-4971`) |
| Opportunity value band and expiry | no | no | no | `ProfitOpportunity` carries only id, label, tool, requires and enabling tool (`profit-opportunities.ts:12-21`); the board says values and expiry are not published (`farm-desk.tsx:404-419`) |
| Night preview before advancing | partial | no | no | Sleep dialog offers Next phase / Next morning / sleep days with "Night is not interactive" copy (`day-clock.tsx:127-267`, `:165-167`, `:175`, `:183`, `:251-257`; buttons `farm-summary.tsx:241-252`), but lists no per-enterprise rules; the post-hoc Night close section shows a fixed four-row order and last-night automation after the fact (`day-recap-dialog.tsx:23-68`, `:91-134`, `:141-246`) |
| Morning journal grouped by enterprise | no | no | no | Journal filters by category only - crops, animals, money, other (`language.ts:1`, `:448`; `journal-panel.tsx:31-32`, `:102-112`); `NoticeView` carries no enterprise field (`protocol.ts:3383-3391`) |
| Gap drawer with enabling action or report | partial | no | no | The Try it probe drawer has Findings with Acknowledge and Report (`integrity-desk.tsx:1154-1217`, `:1878-1895`; `markFindingReported` `integrity-plan.ts:763`), but no per-domain gap row opens a drawer with an enabling action |
| Empty state for a crops-only farm | no | no | no | Nothing describes the one-row matrix; an inactive row reads "not active" (`integrity-desk.tsx:395`) but no copy teaches activation |
| AI cockpit per-domain summary | no | no | no | The decision trace groups by tool domain, not enterprise (`decision-trace.ts:92-99`, `:173-225`) and renders only in RunDetail (`RunDetail.tsx:580`) |

Legend: yes = the engine value is shown and usable; partial = something is shown but a named piece is missing; no = nothing for this requirement is rendered on that surface.

## Gaps

- The matrix sits in Office > Integrity > Boundaries (`integrity-desk.tsx:1348`, `:1379-1384`), not on the Farm board the prompt names, so a player must know the Integrity tab exists to find it.
- Two of the three prompt columns do not exist: Checked and Night work are replaced by a single "not published" paragraph (`integrity-desk.tsx:409-415`) rather than an amber per-row cell, so a hive with no overnight rule looks identical to one with a rule.
- The Tools/Levers columns count tools and levers, not coverage (`protocol.ts:2211-2214`); a shared tool serving an enterprise without its tag undercounts it (`integrity-desk.tsx:410-411`), and a non-zero count is not evidence that the enterprise is serviced.
- The Night preview is absent: the sleep dialog (`day-clock.tsx:127-267`) and the night card (`GameScreen.tsx:979-1020`) state that night is not interactive but never list which enterprise's rules will run.
- Morning journal entries are grouped by day and category (`language.ts:1`, `journal-panel.tsx:102-112`), not by enterprise, so the night's work cannot be traced back to the hive or herd it served.
- The activation preview is absent: the shop says the cost preview opens in the purchase form (`shop-dialog.tsx:221`) and never names the coverage or a known gap the purchase will bring.
- The gap drawer is absent for domain rows; the existing Report flow is scoped to integrity probe findings (`integrity-desk.tsx:1154-1217`), not to a missing check, opportunity or night rule.
- Opportunity cards carry no expected-value band, `estimate` tag, `new` word or expiry reason (`profit-opportunities.ts:12-21`, `farm-desk.tsx:416-419`), so "refresh with the day" cannot be perceived.
- The AI cockpit has no per-domain coverage summary after activation; the only domain grouping is the tool-domain decision trace in RunDetail (`decision-trace.ts:173-225`, `RunDetail.tsx:580`).
- Manual has no coverage table at all; its only enterprise-shaped surface is the tool-browser domain filter (`PlayScreen.tsx:236`, `:751-753`).
- The empty state, the Needs attention grouping and the "hover explains which action fills which column" affordance from the prompt do not exist anywhere.
- The previous report's claim that no apiary desk exists is now stale: Office lists Apiary (`office-dialog.tsx:91-95`) and renders `ApiaryDesk` (`:258`).

## Proposed UX

- **Enterprise health card on the Farm board, above the map:** one row per row of `desks.domainCoverage` (`integrity-desk.tsx:383-406` shape reused) with the enterprise name, an Active word, and three columns - `Checked`, `Chance to profit`, `Overnight chores`. Each cell is a tick, an amber `none yet` with a reason, or `not published` in muted text; a footer counts `2 enterprises need attention`.
- **Keep the existing matrix as the complete audit** in Integrity > Boundaries (`integrity-desk.tsx:332-454`) and link to it from the Farm card ("Full coverage table"), so the summary never duplicates the table.
- **Per-row expansion instead of a separate drawer first:** clicking a row expands it in place with the engine note (`active-domains.ts:146-152`), the tool/lever counts with the `toolsBasis` caveat, and one line per unpublished column: "Checked: the invariant hub runs every tick but publishes no per-enterprise result." Second click collapses.
- **Gap drawer with a report action:** when a row is active with a missing check or no night rule, the expanded row offers `Report this gap`, which opens the existing findings-style drawer (`integrity-desk.tsx:1878-1895`) prefilled with the enterprise and column, and `What can I do?` naming the enabling tool (the domain alert already names `get_action_capacity`, `observe-alerts.ts:4608`).
- **Night preview in the sleep dialog:** before `Next phase`/`Next morning` (`day-clock.tsx:175`, `:183`), a read-only list built from the automation records the equipment desk already shows (`equipment-desk.tsx:2019-2063`): per asset the rule or `No rule bound - nothing will run` (`automation-plan.ts:59`), grouped under enterprise headings where the asset kind maps to one, and a `Fix a gap` link. The existing "Night is not interactive" copy (`day-clock.tsx:165-167`) stays.
- **Morning journal enterprise headings:** group the turns tab (`journal-panel.tsx:65`) by enterprise when a journal entry's calls resolve to a domain, falling back to the current category filter; each line keeps the rule name and the applied/did-not-run word from `AutomationLastNight` (`day-recap-dialog.tsx:91-134`).
- **Activation preview:** in the purchase form opened from the shop (`shop-dialog.tsx:221`), a block `This enterprise brings: Tools n · Chances to profit n · Overnight chores: none yet` with a link to the coverage table; no green tick is claimed before the row exists.
- **Opportunity card honesty:** keep the existing card (`farm-desk.tsx:355-397`), add a `new · day N` stamp computed from the first day a card id appeared in the local journal, and an `estimate` tag only when a band is published - never a UI-computed value.
- **AI cockpit:** one summary line per domain above the decision trace in RunDetail (`RunDetail.tsx:580`): `Apiary · active · 12 tools · 1 chance · overnight: not published`.
- **Empty state:** when `activeCount` is 1 and the only row is farm, show "No enterprises beyond crops yet. Activate one to see its coverage." above the table.
- **Primary flow:** activate an enterprise -> the row appears with its state -> expand it -> read what is checked, what is offered, what runs at night -> report or act -> sleep with the preview listing the night rules -> the morning journal groups the results under the enterprise.

## Data and server needs

- Per-domain invariant verdicts from the engine invariant hub (`invariants.ts:1-9`): a pass/fail/skipped row per active domain, or the hub keeps publishing nothing and the UI keeps saying so (`observation.ts:3002-3006`).
- Per-enterprise night rule grouping: automation profiles, assets and last-night executions joined to a domain (the desk slice today is flat, `day-recap-dialog.tsx:91-134`), including rules enabled but waiting for an asset.
- An `enterprise` field on `NoticeView` and journal rows (`protocol.ts:3383-3391`) so the morning journal can group without client-side guessing.
- Opportunity value bands and expiry, if the engine ever publishes them (`profit-opportunities.ts:12-21`); until then the `estimate` tag must not appear.
- A coverage preview for a purchase: given the shop item, which domain it activates and which columns are known to be empty; this is engine-owned and absent from the shop sheet (`shop-dialog.tsx:221`).
- Gap report persistence for domain rows, reusing the finding records storage (`integrity-plan.ts:763`).
- Keep `DomainCoverageView.unpublished` (`protocol.ts:2223-2228`) as the contract for honest absence; any new field must either be published or listed there.
- `redactSeeds` stays untouched; coverage rows carry no seed material and the desk test asserts the serialized slice contains no "seed" (`domain-coverage.test.ts:81`).

## Accessibility

- Coverage cells keep text plus colour (`yes`, `missing` in warning colour, `not active`, `none`, `integrity-desk.tsx:388-404`); the new Checked and Overnight columns must follow the same icon + word rule, never an amber dot alone.
- The matrix is a real table with `caption`, `scope="col"` and `scope="row"` (`integrity-desk.tsx:358-408`); row expansion must be a button with `aria-expanded`, and the drawer must return focus to the row on close, matching the focus trap used elsewhere (`day-recap-dialog.tsx:265`).
- The night preview is read-only text inside the sleep dialog, before the confirm buttons (`day-clock.tsx:168-185`), so a keyboard user hears it before committing; no new modal.
- Counts carry their basis: `Tools are counted from ...` (`integrity-desk.tsx:409-411`); opportunity entries must never imply a dollar value the engine did not publish.
- Reduced motion: the row expansion is an instant show/hide with a static `updated` word on refresh; no slide, consistent with `prefers-reduced-motion` support noted in the theory (`theories/game-ux-theory.md:470`).

## Player mental model and learnability

- **Prerequisites:** the student knows enterprises differ and that the farm settles overnight; the matrix's `active` word and the night card (`GameScreen.tsx:979-1020`) already teach the second.
- **Likely misconception:** buying a hive means hive work is fully wired. The amber `none yet` cell and the expanded reason must show that activation, checking, chances and overnight work are separate.
- **First success:** activate one cheap enterprise and see its row appear with a present state, a non-zero tool count and an honest night verdict - not three green ticks that were never earned.
- **Teaching order:** row appears -> state evidence -> checked (or why not) -> chance to profit -> overnight chores -> report a gap.
- **Safe practice:** Practice mode with one enterprise, where an amber row costs nothing and the report button can be tried without consequence.

## Usability risks

- **An enterprise is silently unserviced** - prevention: the matrix lists every active domain and a `missing` state in warning colour (`integrity-desk.tsx:389-397`); recovery: the expanded row names the column and the enabling tool.
- **Coverage is assumed from activation or from tool counts** - prevention: the caption says coverage never comes from activating (`integrity-desk.tsx:359-362`) and the footer names the counting basis (`:409-411`); recovery: a hover explains which action fills which column.
- **A zero tool count is read as "broken"** - prevention: `toolsBasis` names the phase and the tag/prerequisite rule (`observation.ts:3000`); recovery: the row links to the tool list filtered by the domain (`PlayScreen.tsx:751-753`).
- **Trust risk: the night preview lists a rule that does not run** - prevention: the preview is derived from the same automation records and `ruleBound` flag the equipment desk reads (`automation-plan.ts:198-236`); recovery: the morning journal shows `did not run` with the engine reason (`day-recap-dialog.tsx:117-128`).

## Emotional experience and pacing

- **Before:** the pleasure of expanding, with a faint worry that the hive will be half-built - the shop currently feeds that worry because it previews cost only (`shop-dialog.tsx:221`).
- **During:** the reassurance of a table that tells the truth row by row, including the rows that say "not published" (`integrity-desk.tsx:412-414`).
- **After:** confidence that the farm runs every enterprise it claims, or a clear reason why it cannot yet.
- **Peak and ending:** the peak is the first enterprise whose row goes from `missing` to present and whose night rule visibly ran in the journal; the ending is a season view with no amber rows. Remove the distrust of "decorative" purchases.

## Juice and feedback moments

- **Coverage row changes state** (level 2): the State cell crossfades from `missing` to `present` and the row settles; reduced motion: instant swap; sound: none - it is a status, not a win.
- **Night preview confirms** (level 1): the list of rules collapses into the settled morning group; reduced motion: static list; sound: none, the sleep dialog is a decision surface.
- **Chance to profit appears** (level 2): the card enters the board group with its `new · day N` stamp and rank badge (`farm-desk.tsx:358-373`); reduced motion: instant with outline; sound: none.

## Open questions

- Should a gap block further enterprise purchases, or only warn, given the shop sheet already separates cost from engine preview (`shop-dialog.tsx:221`)?
- Is "Overnight chores" clearer than "Night work" for a student - and does the automation vocabulary in the equipment desk (`equipment-desk.tsx:2019-2063`) need the same word?
- How many enterprise rows can the matrix hold before it needs grouping or filtering, given aquaculture, manure and storage can all activate in one season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every active enterprise appears in the matrix, and each column is filled from real engine coverage, never assumed from activation.
- [ ] An enterprise with a missing check, chance or night behaviour is shown as Needs attention with a plain reason and an enabling action or report.
- [ ] The night preview lists what will run per enterprise before the player advances, and the morning journal records what actually ran.
- [ ] Only the eight real enterprises appear - no invented domains (`domain-coverage.test.ts:29-38`).
- [ ] A column the engine cannot fill says "not published" with the reason, and is never rendered as a tick or a zero that reads as healthy.

## Core dependencies (out of scope)

- Which domains activate, which validators exist, and which night automations are registered are engine-owned (`active-domains.ts`, `invariants.ts`, automation profiles); the UI displays coverage and never infers it.
- Per-domain invariant verdict rows and per-enterprise night rule grouping must come from the engine observation; the Elysia app already projects the rows it has (`observation.ts:2962-3014`).
- Opportunity generation, ranking and any value band are engine-owned (`profit-opportunities.ts:1031-1068`); the UI shows the published slice.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
