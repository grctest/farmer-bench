# Regulator counterparty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-21-regulator.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the regulator is projected as a standing row and the Programs and Certification desks carry real filing, audit, spot-check and deadline data, but there is no regulator card, no three-tab compliance center, no violation card with cause, severity, fine and fix, no rider tied to standing, and no filing preview of cost, standing delta and late penalty.

## What the prompt asks for

- Make compliance a clear calendar and checklist, not a scare.
- Show standing and what it changes: prices, terms and insurance riders.
- Make violations specific: what happened, the severity, the fine and the fix.
- Teach that a breach has a lasting effect and a repair path.
- Keep the regulator a counterparty with no personal or home-life dimension.
- Provide a Regulator card, a Compliance center (Filings, Inspections, Violations), a Violation card, an Inspection checklist, a Standing panel and a Compliance calendar.
- Preview filing cost, standing effect, fine avoided and deadline before commitment; warn on late filing and severe violations; after commitment post a signed standing delta and clear the calendar.
- Recover from a late filing, a violation, an inspection failure and a standing collapse.
- Show standing as number plus band plus threshold, severity as words, and long regulator text summarized first with the full text expandable.
- Give AI mode a compliance job view with standing, filings, violations and their economic effects.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Regulator card with standing band, trusted threshold and open items | partial | partial | no | One counterparty row `counterparty-panel.tsx:98-130`; standing gauge `:183-215`; plan lines `counterparty-plan.ts:521-532`; the engine publishes filings and open violations `reputation.ts:507-530`, but the UI maps only the score `counterparty-plan.ts:172-191` |
| Compliance center with Filings, Inspections, Violations | partial | partial | no | Programs hub `programs-desk.tsx:453-790`; Certification hub `certification-desk.tsx:828-1179`; MMP panel `manure-desk.tsx:721-857`; separate Office tabs `office-dialog.tsx:204-215`; no single center |
| Filing preview: cost, standing delta, fine avoided, due date | partial | partial | no | Program wizard preview `program-application-wizard.tsx:88-137`; MMP filing button `manure-desk.tsx:819-835`; generic action preview `action-dialog.tsx:457-505`; late penalty auto-posted at Night `compliance.ts:308,509-535` |
| Inspection prep checklist with pass / gap / n/a and readiness | partial | partial | no | Audit card with records-complete `programs-desk.tsx:275-374`; certification programs table `certification-desk.tsx:920-1000`; a checklist only inside the application wizard `program-application-wizard.tsx:126-134` |
| Violation card: kind, severity, date, fine, fix, respond | partial | no | no | A violations count `counterparty-plan.ts:563-568`; noncompliance hint phrase `certification-desk.tsx:42-53`; engine record `compliance-state.ts:59-89`; fine table `compliance.ts:809-836`; no response surface |
| Standing panel with causes and money effects | partial | no | no | Causes `counterparty-panel.tsx:217-261`; band scale `counterparty-plan.ts:459-466`; the pollution rider is only in the Manure hub `manure-desk.tsx:929-966` |
| Insurance rider review tied to standing | partial | no | no | Rider badge and premium `manure-desk.tsx:929-966`; activate action `:914-916`; no regulator link and no standing basis |
| Compliance calendar with per-item countdown | partial | partial | no | HUD nearest deadline `GameScreen.tsx:861-882`; program deadlines `programs-desk.tsx:470,727-756`; certification deadlines `certification-desk.tsx:876-885,1132-1157`; window strip `programs-desk.tsx:202-210` |
| Late-filing penalty visible and traceable | partial | partial | no | Charged penalty `manure-desk.tsx:787-792`; engine posts penalty plus reputation hit `compliance.ts:509-535`; no preview before filing |
| Resolved violation not double-counted | partial | no | no | Counterparty rows dedupe by id `counterparty-plan.ts:265-271`; there is no violation item to resolve or dispute |
| Regulator shown as a working counterparty, not a persona | yes | yes | n/a | Counterparty kind match `counterparty-plan.ts:8-9`; regulator view `reputation.ts:507-530` |
| AI compliance job view | no | no | partial | Generic decision trace `decision-trace-panel.tsx:163-237` in `RunDetail.tsx:580`; no filing, violation or standing detail |
| Empty state "No compliance items. Keep an eye on the calendar." | no | no | no | Hub empty text is a search miss, e.g. "No program records match" `programs-desk.tsx:616-620` |

## Gaps

- The regulator has no card: its standing is a generic row, and the engine's `filings`, `openViolations` and `nextEnablingTool` (`reputation.ts:507-530`) are dropped by the client mapping (`counterparty-plan.ts:172-191`).
- There is no compliance center: filings, inspections and violations are scattered across Programs, Certification, Manure and Integrity, each with its own vocabulary and empty states.
- Violations never appear as objects: the engine stores kind, day, field or herd, inspected and fine (`compliance-state.ts:59-89`) and prices them from a published table (`compliance.ts:809-836`), but the player sees a count or a hint phrase at most.
- No response verbs exist for a violation (`Pay`, `Fix`, `Dispute`); `respond_to_incident` belongs to weather incidents, not compliance notices.
- Standing is not connected to money: the pollution rider sits in the Manure hub (`manure-desk.tsx:929-966`), and no screen shows how a standing change moves prices, terms or the rider premium.
- Filings cannot be previewed as a deal: the wizard previews a program application (`program-application-wizard.tsx:88-137`), but cost, standing delta, fine avoided and the late penalty are not restated above the confirm.
- The calendar is a nearest-deadline chip plus per-desk lists (`GameScreen.tsx:861-882`, `programs-desk.tsx:727-756`); no row carries an act-by date, a countdown and an action together.
- The generic receipt shows money lines only, so a filed report or resolved violation has no in-dialog receipt with its posted delta (`action-dialog.tsx:905-934`).
- Audit readiness is a records count, not an item checklist with pass, gap or not-applicable and a percentage (`programs-desk.tsx:275-374`).
- No empty state teaches the calendar: every hub says "no records match" instead of "No compliance items. Keep an eye on the calendar."

## Proposed UX

- **Regulator card (Guided, Neighbours or Certification):** `🏛 State Agriculture Office · regulator`, standing `71 - Friendly` with `Trusted at 85`, open items `2 filings · 1 violation`, a one-line `What standing changes` sentence, and buttons `Compliance center`, `Standing`, `Insurance`.
- **Compliance center, three tabs:** `Filings` (kind, period, due day, status, cost, `File`), `Inspections` (date, readiness, gaps, `Prepare`), `Violations` (kind, severity word, day, fine, fix, `Pay / Fix / Dispute`). Each row has a status word, a countdown and one action.
- **Filing dialog:** filing kind and period pickers, `Cost $250`, `Standing +2 on time`, `Late penalty $50 after day 120`, `Fine avoided $500`, due day, then `File`. The preview restates all of it above the button and marks estimates.
- **Violation card:** `Manure runoff · severe · day 118`, `Fine $75`, `Fix: repair the lagoon berm (2 rounds)`, with `Pay`, `Fix` (listing what it does before it charges) and `Dispute` (keeps it open, never double-counts).
- **Inspection checklist:** categories with `pass / gap / not applicable`, a readiness percentage, and each gap linking to the action that closes it; preparing is free.
- **Standing panel:** number, band, trusted threshold, a cause timeline with signed deltas, and `At this standing: input prices +2%, processor terms -1, pollution rider $X premium`.
- **Compliance calendar:** one list of filings, inspections and audits with `due in 12 days` / `3 days late`, text plus colour, and an `Act` button per row.
- **Insurance link:** the rider row reads `Pollution rider $2,500 cover · premium $250 · basis standing 71` and opens the Manure rider action.
- **In-dialog receipt:** a filed report or resolved violation stays on screen with `Posted: standing +2`, `Calendar cleared`, and `File another` / `Done`; the regulator card updates in place.
- **Empty state:** `No compliance items. Keep an eye on the calendar.`
- **Manual:** keep the tool forms but render the same preview block and a violation table from the published records.
- **AI cockpit:** a compliance job strip per turn - filing or violation, standing delta, fine avoided or paid, rider effect - each line linked to the settled tool result.

## Data and server needs

- Project the full regulator view (id, score, band, filings, open violations, next enabling tool) into a typed `regulator` slice instead of only mapping the score (`reputation.ts:507-530`).
- Project the bounded violation list (kind, field or herd, day, inspected, fine) from `ComplianceViolation` state (`compliance-state.ts:59-89`) with the severity and fix words derived from the published fine table (`compliance.ts:809-836`).
- Project filing requirements with due days, penalty caps and the last filed day; the engine already evaluates them (`compliance.ts:308,509-535`).
- Project the standing effect on input prices, processor terms and the pollution rider premium, or name each as not published; do not let the UI estimate them.
- Carry a per-counterparty standing event feed; the latest reason is not a history (`reputation.ts:476-505`).
- Reuse `file_report` (`tools/registry/compliance.ts:482`), `get_reputation` (`community.ts:422`), `get_mmp_status` (`compliance.ts:778`) and `/preview`; a read route for the violation list avoids a tool round per refresh.

## Accessibility

- Standing is number plus band plus threshold (`71 - Friendly - trusted at 85`), never a bare gauge.
- Severity uses the word (`severe`) in the accessible name, paired with the fine and the fix, not only red.
- The calendar has a list view and a full keyboard path; rows are reachable in due-day order.
- Money and units are consistent (`$`, days, acres, AU) through one formatter.
- Reduced motion disables the readiness-ring animation; the percentage text remains.
- Long regulator text is summarized first with the full text in an expander.
- The tabs, checklist and violation card are keyboard-complete, stack at 360 px with no horizontal overflow, and `File`, `Prepare`, `Respond` keep 44 px targets.
- Axe is clean of serious/critical violations in the violation card.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has obligations beyond production - filings and inspections - and that prices can depend on standing.
- **Likely misconception:** compliance is a fine you pay after the fact. The calendar must show deadlines before they pass, and the standing panel must show the rider premium moving with standing.
- **First success:** file one report on time, watch the calendar row clear and the standing delta post, then open the inspection checklist and see readiness.
- **Teaching order:** standing and the trusted threshold -> filing on time -> preparing for inspection -> responding to a violation -> the pollution rider.
- **Safe practice:** the inspection checklist and the violation card are readable before any penalty, and preparing shows gaps without charging.

## Usability risks

- **Missing a deadline in a busy season** - prevention: the calendar carries filings and inspections with countdowns and an act-by date; recovery: `File now` accepts a late filing and shows the penalty that was posted.
- **Not connecting standing to money** - prevention: the standing panel shows the price, terms and rider effect beside the band; recovery: the history lists what a recovery would restore.
- **Responding to a violation without the facts** - prevention: the violation card names cause, severity, fine and fix before the response; recovery: `Dispute` keeps the item open and never double-counts it.
- **A late-filing penalty applied invisibly** - prevention: the filing preview shows the late penalty before confirm and the calendar row keeps its overdue state; recovery: the posted penalty appears on the standing panel with its cause.
- **A fine read as optional because the fix is not named** - prevention: the violation card pairs the fine with the exact fix and its cost; recovery: `Fix` lists what it will do before it charges.

## Emotional experience and pacing

- **Before:** a little anxiety - inspections are stressful.
- **During:** order and control, helped by a clear checklist.
- **After:** relief and trust when standing holds; resolve when a violation is fixed.
- **Peak and ending:** the inspection readiness score going green is the peak; the rider premium dropping after recovery is the ending. Remove fear-mongering - no siren red, no vague "compliance failed" toast.

## Juice and feedback moments

- **Filing accepted** (level 2): the calendar row clears with a check and the standing delta ticks; reduced motion: instant row update; sound: none.
- **Violation posted** (level 1): the card stays pinned with severity word, fine and fix; reduced motion: same; sound: one low chime, opt-in.
- **Inspection readiness** (level 1): the checklist percentage updates as items are checked; reduced motion: text only; sound: none.

## Open questions

- Does a standing-driven rider premium change behaviour, or do players only feel it at renewal?
- Are students ready to read a violation severity scale, or does it need a worked example first?
- Should inspections be scheduled by the player or arrive as surprise events?

## Acceptance criteria

- [ ] A student can see standing, file a report and understand the cost without reading JSON.
- [ ] A violation names its cause, severity, fine and fix.
- [ ] Standing visibly affects prices, terms or the insurance rider.
- [ ] Late filings and inspections have visible consequences and recovery actions.
- [ ] A resolved violation is not double-counted.
- [ ] The regulator is presented as a working counterparty with no persona.
- [ ] No raw tool name, JSON or filing id appears on the compliance center; filings are named by kind and period.
- [ ] Filing cost, standing delta, penalty and due date are previewed before filing, and every penalty posted is traceable to a cause on the standing panel.
- [ ] A filed report or resolved violation ends in an in-dialog receipt and the card updates in place.
- [ ] Missing data (no rider quote yet) reads "not published", never a zero premium.
- [ ] At 360 px the center stacks without horizontal overflow, axe is clean of serious/critical violations, and a test names the late-filing penalty.

## Core dependencies (out of scope)

- Standing deltas, compliance factors, rider rates, violation marking and price effects are engine rules (`compliance.ts`, `reputation.ts`, `waste-system.ts`); the UX presents them.
- The regulator is a reputation key with no named person in the catalog.
- No home-life or social dimension is simulated for the regulator.
