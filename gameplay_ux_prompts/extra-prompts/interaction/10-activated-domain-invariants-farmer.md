# Every enterprise you own is really on - gameplay UX prompt

> Adapted from `prompts/extra-prompts/interaction/10-activated-domain-invariants-farmer.md`. Focus: when an enterprise activates, the farm checks it, offers it opportunities, and runs its night work - or says plainly that it cannot yet.

## Player fantasy

You add a hive, a herd, a pond, and you expect the farm to take them seriously: watch them for problems, show you chances to profit from them, and do the overnight chores they need. You want every enterprise to feel inhabited. What you never want is to buy something that turns out to be a chip on a board with nothing behind it.

## Goals

- **Domain coverage is honest:** each active enterprise either has a check, an opportunity and a night behaviour, or the UI says exactly which is missing.
- **No invisible enterprise:** an enterprise stored in state but never checked, offered or serviced is surfaced as Needs attention, not shown as healthy.
- **Opportunities refresh:** profit opportunities for a newly active enterprise appear in the desk and refresh with the day.
- **Night work is visible:** what the farm does at night per enterprise is listed before the player advances to Night.
- **Real domains only:** the coverage matrix uses the actual enterprises the farm can have (farm, livestock, apiary, bees, machinery, storage, manure, aquaculture) - no invented ones.
- **Coverage is conditional:** the audit is per active domain, not a generic "the game is broken" complaint.

## Where it appears

- **Guided Farm:** the **Enterprise health** matrix on the Farm board (one row per active enterprise: Checked, Opportunity, Night work); the Opportunities list; the Night preview card; the journal.
- **Manual:** a coverage table with per-domain rows and the enabling tools for each column.
- **AI cockpit:** after activation, a per-domain coverage summary with the exact missing pieces named.

## Core loop

1. **Notice** the Enterprise health matrix: green ticks and, for a new enterprise, amber "no night work yet".
2. **Choose** an enterprise row to expand: what checks it, what opportunities it shows, what runs at night.
3. **Confirm** an activation and see the row appear immediately with its coverage state.
4. **See** the night preview list the enterprise's overnight rules, or state that it has none.
5. **Plan** around coverage: staff or set automation only where the enterprise is really serviced, and report what is missing.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the matrix | Farm board > Enterprise health | - | Per-enterprise coverage columns |
| Inspect a row | Matrix row | Enterprise | Validators, opportunities, night effects listed |
| Activate an enterprise | Shop or enterprise card | Setup | Row appears with its coverage state |
| Refresh opportunities | Opportunities list | - | Current chances for active enterprises |
| Preview the night | Night preview card | Phase | Per-enterprise night rules that will run |
| Report a gap | Matrix row > Report | Enterprise, column | A finding card with the missing piece |

- The enterprise is a picker fed from the farm's active enterprises and the column is one of the three named columns - a report names what it is about without the player typing an id; the report form's free text is optional and the missing column is preselected from the row.
- Opportunity value bands are bounded ranges with the currency unit and an estimate label; the night preview's rows are checkboxes that are disabled (with the reason in text) when the rule has no serviced asset.

## Screens and panels

- **Enterprise health matrix:** rows for each active enterprise; columns Checked, Opportunity, Night work; cells show a tick, a dash with a reason, or a warning icon with a short label.
- **Gap detail drawer:** the enterprise, the missing column, what it means in play ("Hives are active but no overnight check runs, so colony health won't update"), and the enabling action or a report button.
- **Opportunities list:** each entry with enterprise tag, title, expected value band (estimate) and an action.
- **Night preview:** a checkbox-style list of rules per enterprise with a one-line effect each.
- **Empty state:** "No enterprises beyond crops yet. Activate one to see its coverage."

## Feedback and consequences

- **Before commitment:** the activation preview names the coverage the enterprise will get and any known gap ("Night work: none yet").
- **After commitment:** the matrix row appears; a gap is amber, never green.
- **Opportunity refresh:** new entries carry a "new" word and a day stamp; stale ones say why they expired.
- **Night preview:** before advancing, the player sees exactly which enterprises will be serviced.
- **Never hide:** a gap, an enterprise with no validator, or a night rule that records that it found no asset.

- **In-dialog receipt:** a report ends on a receipt with the finding reference, the enterprise, the column and the day; an activation's receipt includes the coverage state of the new row ("Checked: yes - Opportunity: none yet - Night work: none yet").
- **The deal is visible before commitment:** the activation preview lists the exact coverage the enterprise will and will not get, and the night advance shows the per-enterprise rule list it is about to run, so nothing runs unseen.

## Progression and unlocks

- **New player:** crops only; the matrix has one row.
- **Early:** the first optional enterprise and its coverage row.
- **Mid:** the matrix becomes a planning tool - the student sees which enterprises need automation before a busy week.
- **Later:** the student activates several enterprises and can compare a season with full coverage to one with gaps, using the matrix as the explanation.
- Columns appear as the student learns them: Checked first, then Opportunity, then Night work.

## Failure and recovery

- "Hives are active but nothing checks them overnight. Nothing is wrong with your farm - this enterprise just isn't fully serviced yet." -> an enabling action or a report.
- "This opportunity expired. A fresh one appears tomorrow." -> the opportunities list with the date filter.
- "No night rule found an asset to run on." -> the automation settings for that enterprise.
- "This enterprise shows as active but has no state behind it." -> a support card listing what was expected and what was found.

## Workers and automation

- Night rules are the automation layer; the matrix's Night work column links to the settings for each enterprise.
- Crew assignments appear beside the enterprise rows so the player can see whether a night rule needs a worker, a machine or nothing.
- If a rule is enabled but has no serviced asset, the row says "waiting for an asset" rather than pretending it ran.

## Accessibility and comfort

- Coverage cells use icon + word (Yes, None yet, Waiting), never color alone.
- The matrix is keyboard navigable, with rows expanding in place and the drawer returning focus on close.
- Values carry units and "estimate" tags; opportunity values are always bands, not promises.
- Reduced motion: rows appear without slide; the refresh button shows a static "updated" word.
- Plain copy: "validator" is shown as "checked for problems"; "opportunity" as "chance to profit".

- Keyboard path: the matrix is a grid where arrows move cell to cell, Enter expands a row, the drawer traps focus and returns it to the row on close, and the report form is reachable from the row menu.
- 360 px: the matrix collapses to one card per enterprise with its three columns stacked, no horizontal overflow; cells and the refresh button are 44 px; axe is clean for serious/critical issues with the drawer and the night preview open; a cell's accessible name is the enterprise plus the column plus the visible word ("Bees, Night work: None yet").

## Player mental model and learnability

- **Prerequisites:** the student knows different enterprises do different things and that the farm has an overnight part.
- **Likely misconception:** adding an enterprise means everything for it just works. The amber gap cell and the drawer must show that some pieces come later or need setup.
- **First success:** activating one enterprise and seeing all three columns tick after the enabling actions.
- **Teaching order:** active enterprise -> checked -> opportunity -> night work -> gap report.
- **Safe practice:** Practice mode with one cheap enterprise where a gap costs nothing.

## Usability risks

- **An enterprise is silently unserviced** - prevention: the matrix shows every active enterprise and an amber gap; recovery: the drawer names the missing piece and the enabling action.
- **Coverage is assumed from activation** - prevention: columns are independent and never filled in by the act of buying; recovery: a hover explains which action fills which column.
- **Opportunity values read as guarantees** - prevention: bands with an estimate tag; recovery: history of realised values.
- **Trust risk: the night preview lists a rule that does not run** - prevention: preview is derived from enabled rules and their assets; recovery: the journal records the actual result with `no execution` reasons.

- **An amber gap is read as a broken farm** - prevention: the gap label says "not fully serviced yet" and the drawer separates "nothing is wrong" from the missing piece; recovery: the enabling action or the report, never a red alarm.
- **A disabled night rule has no visible reason** - prevention: the row shows "waiting for an asset" in text beside the disabled checkbox; recovery: the link to the enterprise's automation settings.

## Emotional experience and pacing

- **Before:** the pleasure of expanding, with a faint worry that something will be half-built.
- **During:** the reassurance of a matrix that tells the truth row by row.
- **After:** confidence that the farm runs every enterprise it claims.
- **Peak and ending:** the peak is the first enterprise with all three columns ticked and a night that visibly ran; the ending is the season summary with no amber rows. Remove the distrust of "decorative" purchases.

## Juice and feedback moments

- **Coverage row completes** (level 2): the last gap cell flips to a tick and the row settles; reduced motion: instant tick; sound: soft latch, opt-in.
- **Opportunity appears** (level 2): the entry slides into the list with its enterprise tag and estimate band; reduced motion: instant with outline; sound: none.
- **Night ran per enterprise** (level 1): the morning journal groups lines by enterprise with the rule name; reduced motion: static list; sound: none.

## Open questions

- Should a gap block further enterprise purchases, or only warn?
- Is a "Night work" column understandable to a student, or should it be called "Overnight chores"?
- How many enterprises can a student track in a matrix before it needs grouping or filtering?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every active enterprise appears in the matrix, and each column is filled from real engine coverage, never assumed from activation.
- [ ] An enterprise with a missing check, opportunity or night behaviour is shown as Needs attention with a plain reason and an enabling action or report.
- [ ] The night preview lists what will run per enterprise before the player advances, and the morning journal records what actually ran.
- [ ] Only the real enterprises the farm can have appear - no invented domains.
- [ ] The activation preview and the night preview show what will run per enterprise before the player commits; both end in a receipt.
- [ ] Opportunity bands are unit-labelled estimates; disabled night rules state their reason in text.
- [ ] At 360 px the matrix collapses to stacked cards with no overflow, targets are 44 px, and axe is clean for serious/critical issues with the drawer open.
- [ ] A test names the invariant: an enterprise stored but unserviced shows Needs attention, and no column is filled by the act of activation alone.

## Core dependencies (out of scope)

- Which domains can activate, which validators exist, and which night automations are registered are engine-owned; the UI displays coverage and never infers it.
- Opportunity generation and refresh are engine-owned; the UI shows the published slice.
- A complete per-domain capability report is needed from the engine for the matrix to be honest about gaps.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
