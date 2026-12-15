# Every enterprise you own is really on - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/10-activated-domain-invariants-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Integrity desk renders a real per-enterprise coverage table from engine capability rows plus the opportunity list, and the Night recap shows per-asset automation outcomes, but there is no Checked or Night work column per enterprise, no per-enterprise night preview, and a gap has no enabling action or report flow.

## What the prompt asks for

- **Domain coverage is honest:** each active enterprise either has a check, an opportunity and a night behaviour, or the UI says exactly which is missing.
- **No invisible enterprise:** an enterprise stored in state but never checked, offered or serviced is surfaced as Needs attention, not shown as healthy.
- **Opportunities refresh:** profit opportunities for a newly active enterprise appear in the desk and refresh with the day.
- **Night work is visible:** what the farm does at night per enterprise is listed before the player advances to Night.
- **Real domains only:** the matrix uses the actual enterprises (farm, livestock, apiary, bees, machinery, storage, manure, aquaculture) - no invented ones.
- **Coverage is conditional:** the audit is per active domain, not a generic "the game is broken" complaint.
- **Enterprise health matrix:** one row per active enterprise with Checked, Opportunity and Night work columns.
- **Gap detail:** what the missing column means in play, and the enabling action or a report button.
- **Opportunities list:** enterprise tag, title, expected value band (estimate) and an action.
- **Night preview:** a checkbox-style list of rules per enterprise with a one-line effect each.
- **Activation preview and receipt:** the exact coverage the enterprise will and will not get, then a receipt.
- **Plain words:** "checked for problems", "chance to profit", "overnight chores".
- **Accessibility:** icon + word cells, a keyboard grid, stacked cards at 360 px, and accessible names that include the visible state word.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Every active enterprise listed | partial | partial | partial | `DomainCoverageCard` renders one row per engine capability row (`integrity-desk.tsx:327-454`; rows at `383-408`), inside Office > Integrity (`office-dialog.tsx:194, 270`), not on the Farm board |
| Checked column | no | no | no | The observation publishes no per-domain check row (`observation.ts:3005-3013`); the table has no Checked column (`integrity-desk.tsx:363-381`) |
| Opportunity column | partial | partial | partial | A per-row `Levers` count (`integrity-desk.tsx:402-404`) and the "Chances to profit" list (`418-450`); entries have rank and available, no value band |
| Night work column | no | no | no | Overnight chores are explicitly not grouped by enterprise (`observation.ts:3010-3013`); the Night recap lists four close steps (`day-recap-dialog.tsx:33-69`) and per-asset automation outcomes (`91-139`) |
| No enterprise shown as healthy when unserviced | partial | partial | partial | A `missing` state renders in warning with the engine note (`integrity-desk.tsx:389-398`); the Farm board has no Needs attention card for it |
| Opportunities refresh with the day | partial | partial | partial | The list is re-read each turn (`integrity-desk.tsx:418-442`); no day stamp, "new" or "expired" word |
| Night preview before advancing | no | no | no | Only the after-the-fact recap; the Night card lists locked actions, not per-enterprise rules (`GameScreen.tsx:897-930`) |
| Real enterprises only | yes | yes | yes | Rows come from `enterpriseCapabilityReport` (`observation.ts:2990`; `active-domains.ts:126-166`), whose domains come from `activeDomains` and `domainCapabilityMap` (`active-domains.ts:11-104`) |
| Coverage is conditional per domain | partial | partial | partial | Each row carries its own state and note (`integrity-desk.tsx:383-408`); the missing piece is not an actionable card |
| Activation preview names coverage | partial | partial | partial | Shop cards show housing, cycle, units and products (`shop-dialog.tsx:179-196`); no coverage line and only a generic receipt (`action-dialog.tsx:86, 443`) |
| Gap detail with enabling action or report | no | no | no | The row shows the engine note in text (`integrity-desk.tsx:397`); there is no drawer, no enabling action and no report form |
| Accessibility: icon + word, grid keyboard, 360 px | partial | partial | partial | Text states and a semantic table exist (`integrity-desk.tsx:358-408`); no expandable rows or grid keyboard path |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent.

## Gaps

- No Checked or Night work column: the server is explicit that the shared invariant hub publishes no per-domain pass row and that automation is not grouped by enterprise (`observation.ts:3005-3013`), so the honest UI can only say "not published" - but the current table omits the columns entirely instead of showing the honest gap.
- The matrix lives in Office > Integrity (`office-dialog.tsx:194, 270`), not on the Farm board where the player sees enterprises; the Farm desk shows only a collapsed active-domain badge list (`farm-desk.tsx:608-629`).
- A `missing` row has no "Needs attention" treatment on the enterprise itself - no amber card, no gap drawer, no enabling action or report (`integrity-desk.tsx:389-398`).
- The opportunity list has no value band, day stamp, "new" word or expiry reason (`integrity-desk.tsx:425-442`), so a refreshed opportunity is indistinguishable from an old one.
- No night preview exists; the player learns what ran only from the morning recap (`day-recap-dialog.tsx:91-139`), and disabled rules are not explained before advancing.
- Activation receipts are generic (`action-dialog.tsx:443, 901-960`) and never state the coverage state of the new enterprise.
- The coverage table's `Tools` and `Levers` counts are honest but technical (`integrity-desk.tsx:374-380`), and the explanation of the counting basis is a footnote (`409-415`).
- There is no practice-safe route: the gap warning does not say "nothing is wrong with your farm - this enterprise is just not fully serviced yet".

## Proposed UX

- **Enterprise health strip on the Farm board**, compact by default: one row per active enterprise with three cells - Checked, Opportunity, Night work - each a tick, an amber "not yet" with a short reason, or an honest dash "not published". This is a strip, not a full table; it earns its place because it answers "is this enterprise real?" at a glance.
- **Row detail drawer:** the enterprise, the missing column, what it means in play ("Hives are active but no overnight check runs, so colony health will not update"), the enabling action, and a Report button. The drawer opens from the row and returns focus on close.
- **Opportunities list** on the Farm desk: each entry with its enterprise tag, title, an expected value band labelled estimate, a "new" word and day stamp, and an action. Expired entries say why they expired instead of vanishing.
- **Night preview card** before advancing: a checkbox-style list per enterprise with a one-line effect for each rule; a rule with no serviced asset is disabled with "waiting for an asset" in text and a link to that enterprise's automation settings. Advancing shows the same list as the run receipt.
- **Morning journal** groups the night lines by enterprise with the rule name, so the preview and the outcome share one shape.
- **Activation preview and receipt:** before confirm, "Checked: yes - Opportunity: none yet - Night work: none yet"; after, the receipt repeats it with the new row highlighted.
- **Honest gap language:** an amber cell reads "not fully serviced yet", never a red alarm; the drawer separates "nothing is wrong" from the missing piece.
- **Empty state:** "No enterprises beyond crops yet. Activate one to see its coverage."

## Data and server needs

- `DomainCoverageView` already has per-enterprise `active`, `state`, `note`, `tools`, `opportunities` and an `unpublished` list (`protocol.ts:2319-2345`); the Checked and Night work columns need the engine to publish per-domain rows, which it does not today (`observation.ts:3005-3013`).
- Night rules need an enterprise tag: `AutomationRuleRow` carries `fieldId`, `herdId` and `assetId` but no enterprise (`automation-plan.ts:450-487`), so grouping is a server join.
- Opportunity value bands are not in `OpportunityView` (`protocol.ts:3515-3524`); the band is a new server field, and until then the UI must not invent one.
- The activation receipt needs the post-purchase coverage row, which the next observation carries but the receipt turn does not; either the purchase result returns it or the receipt links to the refreshed matrix.
- A report form needs a finding reference and a day stamp from the server; there is no report tool yet, so the action is honest only once one exists.
- The matrix must keep reading `context.desks.domainCoverage` (`protocol.ts:2352-2354`) rather than re-deriving a domain from farm state.

## Accessibility

- Coverage cells use icon + word (Yes, None yet, Waiting, Not published), never colour alone.
- The matrix is a grid where arrows move cell to cell, Enter expands a row, the drawer traps focus and returns it to the row on close, and the report form is reachable from the row menu.
- At 360 px the matrix collapses to one card per enterprise with its three columns stacked, no horizontal overflow; cells and the refresh button are 44 px.
- A cell's accessible name is enterprise plus column plus the visible word ("Bees, Night work: None yet"), so label and content match.
- Opportunity values are unit-labelled estimates, never promises.
- Reduced motion: rows appear without a slide, and the refresh button shows a static "updated" word.
- Axe reports no serious or critical issues with the drawer and the night preview open.

## Player mental model and learnability

- **Prerequisites:** the player knows different enterprises do different things and that the farm has an overnight part.
- **Likely misconception:** adding an enterprise means everything for it just works. The amber gap cell and the drawer must show that some pieces come later or need setup.
- **First success:** activating one enterprise and seeing all three columns tick after the enabling actions.
- **Teaching order:** active enterprise -> checked -> opportunity -> night work -> gap report.
- **Safe practice:** Practice mode with one cheap enterprise where a gap costs nothing.

## Usability risks

- **An enterprise is silently unserviced** - prevention: the matrix shows every active enterprise with an amber gap; recovery: the drawer names the missing piece and the enabling action.
- **Coverage is assumed from activation** - prevention: columns are independent and never filled by the act of buying; recovery: a hover explains which action fills which column.
- **Opportunity values read as guarantees** - prevention: bands with an estimate tag; recovery: a history of realised values.
- **Trust risk: the night preview lists a rule that does not run** - prevention: the preview is derived from enabled rules and their assets; recovery: the journal records the actual result with a no-execution reason.
- **An amber gap is read as a broken farm** - prevention: the label says "not fully serviced yet" and the drawer separates "nothing is wrong" from the missing piece; recovery: the enabling action or the report, never a red alarm.
- **A disabled night rule has no visible reason** - prevention: "waiting for an asset" in text beside the disabled checkbox; recovery: a link to that enterprise's automation settings.

## Emotional experience and pacing

- **Before:** the pleasure of expanding, with a faint worry that something will be half-built.
- **During:** the reassurance of a matrix that tells the truth row by row.
- **After:** confidence that the farm runs every enterprise it claims.
- **Peak and ending:** the peak is the first enterprise with all three columns ticked and a night that visibly ran; the ending is the season summary with no amber rows. Remove the distrust of "decorative" purchases.

## Juice and feedback moments

- **Coverage row completes** (level 2): the last gap cell flips to a tick and the row settles; reduced motion: instant tick; sound: soft latch, opt-in.
- **Opportunity appears** (level 2): the entry slides into the list with its enterprise tag and estimate band; reduced motion: instant with an outline; sound: none.
- **Night ran per enterprise** (level 1): the morning journal groups lines by enterprise with the rule name; reduced motion: static list; sound: none.

## Open questions

- Should a gap block further enterprise purchases, or only warn?
- Is "Night work" understandable to a student, or should it be "Overnight chores"?
- How many enterprises can a student track in a matrix before it needs grouping or filtering?

## Acceptance criteria

- [ ] A student can tell whether an enterprise is checked, offered and serviced without reading JSON or a tool name.
- [ ] Every active enterprise appears in the matrix, and each column is filled from real engine coverage, never assumed from activation.
- [ ] An enterprise with a missing check, opportunity or night behaviour is shown as Needs attention with a plain reason and an enabling action or report.
- [ ] The night preview lists what will run per enterprise before the player advances, and the morning journal records what actually ran.
- [ ] Only the real enterprises the farm can have appear - no invented domains.
- [ ] The activation preview and the night preview show what will run per enterprise before the player commits; both end in a receipt.
- [ ] Opportunity bands are unit-labelled estimates; disabled night rules state their reason in text.
- [ ] A column the engine does not publish says "not published" rather than showing a tick or a blank.
- [ ] At 360 px the matrix collapses to stacked cards with no overflow, targets are 44 px, and axe is clean for serious/critical issues with the drawer open.
- [ ] A test names the invariant: an enterprise stored but unserviced shows Needs attention, and no column is filled by the act of activation alone.

## Core dependencies (out of scope)

- Which domains can activate, which validators exist and which night automations are registered are engine-owned (`active-domains.ts:11-104`); the UI displays coverage and never infers it.
- Opportunity generation and refresh are engine-owned; the UI shows the published slice.
- A complete per-domain capability report (checked, night work, value bands) is needed from the engine before the matrix can be fully honest about gaps.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
