# Opportunity board rotation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/04-opportunity-rotation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported. The engine's slice really does rotate with the farm: opportunities are ordered by active-domain relevance (`profit-opportunities.ts:751-945`), the 8-card observation slice is recomputed on every turn (`observe.ts:130-150`, `721-746`), and the board reconciles its count against the engine's own totals rather than a hard-coded doc number (`observation.ts:6143-6144`; `farm-desk.tsx:438-449`). The player-facing experience of that rotation is thin, though: the board is a collapsed `<details>` two levels into the Home tray, domain groups carry no "new" marker or activation day, there is no sort, domain filter or show-all control, no detail sheet, no value, effort, distance or expiry, no taken stamp, and the AI job view shows nothing about the candidate set. A count mismatch has no report action, and the grouped rendering can even break the rank order the header advertises.

## What the prompt asks for

- **Rotate with the farm:** a newly active domain (a lease, a processor, a herd) produces new opportunity cards as a pivot season progresses, with a "new since day N" marker and a short explanation.
- **No frozen slice:** the visible list is not a fixed leading slice while the candidate set grows behind it; sorting and filtering can surface cards from every active domain.
- **Reconcile the count:** the board's number is the engine's, a mismatch is shown with both numbers and a report action, and the player is never told which number to believe.
- **Act from the card:** each card names its enabling tool, pursuing opens that tool with the entity preselected, and the card settles to taken or expired.
- **Refresh after action:** the feed updates after pursuit so stale cards do not linger, and the receipt carries the refreshed count.
- **Explain the order:** the player can see why a card ranks where it does, stated in words.
- A board header ("8 opportunities from 4 active domains"), domain groups with counts, a detail sheet (trigger, calculation in plain words, what would make it disappear), a per-domain quiet state, and a one-line reconciliation footer.
- Controls: domain select defaulting to all active domains, sort select (value, effort, distance) stating the active order, and a labelled "show all candidates" checkbox.
- An in-dialog receipt with the tool run, outcome, value realised versus expected (both labelled) and the refreshed count, with the card stamped "taken" in place.
- An AI cockpit job view with the candidate-set size, visible-slice size, ordering key, and which active domains produced zero visible opportunities.
- A day-recap line for opportunities gained or expired, and a season view of which domains carried the farm.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rotate with the farm | partial | no | no | Relevance weights active domains above the static catalog prefix (`profit-opportunities.ts:751-945`) and the ordered list feeds the slice (`1035-1060`); the engine test proves an apiary activation reorders the observation (`tests/unit/agent-readiness-wave-h.test.ts:63-87`). Board groups have no "new" marker or activation day (`farm-desk.tsx:382-389`). |
| Visible list is not a frozen leading slice | partial | partial | no | Slice is capped at 8 with 1 reserved persona-critical slot (`observe.ts:130-150`, `721-746`); the footer reconciles "Showing N of M ... from C catalogued" (`farm-desk.tsx:438-449`); the player cannot sort or filter the board. `get_profit_levers` returns every visible lever plus the full report (`profit-levers.ts:28-78`) but only through the tool index. |
| Count reconciled with the engine | yes | partial | no | Counts come from the engine's own ordered set (`observation.ts:6016-6046`, `6143-6144`); the footer shows visible, candidate and catalogued totals with a mismatch sentence (`farm-desk.tsx:438-449`). Mismatch only fires when cards exceed candidates (`341`) and has no report action. The Integrity desk also prints the candidate/catalogued totals and a per-enterprise lever count (`integrity-desk.tsx:396-398`, `438-443`). |
| Act from the card | partial | partial | no | "Pursue" renders only when the resolving tool is an available action (`farm-desk.tsx:418-429`) and opens the tool with no prefill (`GameScreen.tsx:504-507`). `greenhouse` carries `enablingTool: 'manage_greenhouse action=enable'` (`profit-opportunities.ts:97`), which can never match a tool name. |
| Refresh after action | yes | partial | no | A server event triggers a context refresh (`GameScreen.tsx:253-262`) and the card disappears; there is no "taken" stamp, no board count in the receipt, and no realised-versus-expected line (`action-dialog.tsx:1043-1140`). |
| Explain the order | partial | partial | no | Header says "Ranked by the engine's own relevance order" (`farm-desk.tsx:368-373`) with a rank badge (`399-401`); the persona reservation is not explained (`observe.ts:149-150`), and grouping can break global rank order (`farm-desk.tsx:305-324`, `382-389`). The Integrity desk says "the engine ranks newly active enterprises first" (`integrity-desk.tsx:442`) although relevance is presence-based, not recency-based. |
| Board header with engine count | partial | no | no | Count lives in the footer and the collapsed summary ("Opportunities (N of M)"), not a header: `farm-desk.tsx:438-449`, `606-612`; no active-domain count. |
| Domain group with count and new tag | partial | no | no | Group header has humanised domain plus card count (`farm-desk.tsx:382-389`); no activation tag, and groups exist only for domains with cards in the slice. |
| Card with value, effort, distance, expiry, tool chip | partial | partial | no | Title, rank, prerequisite and an optional verb render (`farm-desk.tsx:398-429`); value, effort, distance and expiry are explicitly not published (`450-453`) and are absent from `OpportunityView` (`protocol.ts:4024-4033`). |
| Detail sheet | partial | no | no | An inline `<details>` "Why this card?" repeats the trigger and raw engine tool (`farm-desk.tsx:408-417`); it is not a sheet, has no calculation, risk or expiry, and no focus return contract. |
| Per-domain quiet state | partial | no | no | Only a board-level message exists (`farm-desk.tsx:374-379`); an active domain with zero slice cards simply has no group. The board says "which domain is quiet is not published", while the coverage matrix publishes per-domain lever counts (`integrity-desk.tsx:396-398`). |
| Domain filter and sort | no | no | no | No controls on the board (`farm-desk.tsx:365-373`); `get_profit_levers` accepts only `focus` (`profit-levers.ts:28-33`). The tool index has a generic domain select (`tool-index-dialog.tsx:145-157`) but it filters tools, not opportunities. |
| Show all candidates | partial | partial | no | Text pointer only: "open get_profit_levers for the full candidate report" (`farm-desk.tsx:448`); the tool does return `opportunityReport` (`profit-levers.ts:34`, `62`). |
| Receipt with taken stamp | partial | partial | no | Generic receipt stage with tool receipt and outcome (`action-dialog.tsx:1043-1140`); no refreshed board count, no realised versus expected, no stamp - the card is removed by the refresh. |
| AI job view of candidate and slice sizes | no | no | no | Transcript rows list tool-call names only (`RunDetail.tsx:71-96`); the replay's raw observation JSON is the only place the data exists (`524-549`); no ordering key or zero-visible-domain list. |
| Day-recap line for opportunities gained/expired | no | no | no | `FarmDelta` carries cash, inbox, alerts and deadlines only (`feedback.ts:5-22`); the day recap has no opportunity line (`day-recap-dialog.tsx:249-339`). |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

Resolved since the last run: none of the previous report's findings is fully resolved. Re-checked against today's code, the collapsed board (`farm-desk.tsx:606-620`), the missing "new" marker (`382-389`), the missing per-domain quiet group (`374-379`), the absent sort/filter/show-all (`365-373`, `438-449`), the unpreselected Pursue (`418-429`, `GameScreen.tsx:504-507`), the missing taken stamp (`action-dialog.tsx:1043-1140`), the unexplained 8-card slice (`observe.ts:130-150`) and the bare AI transcript (`RunDetail.tsx:71-96`) all still reproduce. Two prior concerns are only partially mitigated in the current code: the board summary exposes `Opportunities (N of M)` (`farm-desk.tsx:606-612`), and the Enterprise coverage card prints per-domain lever counts and an ordering claim (`integrity-desk.tsx:396-443`); neither adds the marker, control, detail sheet or cockpit view the prompt asks for.

- **[High] The board is two disclosures deep, so rotation is invisible until the player goes looking.** The Home tray is the default tab (`GameScreen.tsx:179`, `1034-1042`), the Farm desk nests the board inside a collapsed `<details>` (`farm-desk.tsx:606-620`), and the only always-visible hint is the summary count. A newly activated domain's group cannot announce itself on a closed disclosure.
- **[High] Rotation has no visible marker, and the UI claims a recency the engine does not compute.** Group headers are domain plus count only (`farm-desk.tsx:382-389`); neither `OpportunityView` (`protocol.ts:4024-4033`) nor the domains list (`4737-4738`) carries an activation day. `opportunityRelevance` is a static presence test (`profit-opportunities.ts:751-945`), so a domain active since spring ranks exactly like one that activated this week; the Integrity desk's "ranks newly active enterprises first" (`integrity-desk.tsx:442`) and the engine comment at `profit-opportunities.ts:751` overstate what is computed.
- **[High] A card can silently lose its verb.** The board resolves the verb as `card.enablingTool ?? card.tool` (`farm-desk.tsx:392`), then requires an exact tool-name match in `actions` (`418-429`). `greenhouse` has `enablingTool: 'manage_greenhouse action=enable'` (`profit-opportunities.ts:97`), so no verb ever renders even when `manage_greenhouse` is available, and the raw string leaks in "Why this card?" (`farm-desk.tsx:413`). For every card, the tool is opened with no entity prefill (`GameScreen.tsx:504-507`), so the player must find and type the id themselves.
- **[High] The player cannot reorder, filter or expand the visible slice.** The board has no toolbar: no domain chips, no sort select, no show-all checkbox (`farm-desk.tsx:365-373`). With an 8-card cap and a reserved persona slot (`observe.ts:130-150`), some active domain's cards are routinely off-slice, and the only escape is reading a raw tool name in the footer (`farm-desk.tsx:448`) and finding that tool in the tool index. `get_profit_levers` takes only a free-text `focus` id (`profit-levers.ts:28-33`), so even the expert path makes the player type an internal lever id instead of picking a domain or sort.
- **[Medium] The count line can contradict itself.** When the slice is empty but the engine reports candidates, the board renders "No lever is available right now" (`farm-desk.tsx:374-379`) directly above "Showing 0 of 5 available lever(s)" (`438-449`); the component only suppresses itself when both are absent (`359`). The mismatch guard fires only when cards exceed candidates (`341`), and its message is the sentence "report this" with no report action (`439-441`).
- **[Medium] Grouping breaks the rank order the header claims.** `opportunityGroups` keeps rank order inside each domain but emits whole groups by first appearance (`farm-desk.tsx:305-324`), so cards can render as #1, #3, #2 while the header says "Ranked by the engine's own relevance order" (`368-373`). The rank badge is the slice position, not a global relevance rank.
- **[Medium] Per-domain quiet state is missing and the "not published" claim is false.** An active domain with zero slice cards has no group and no reason (`farm-desk.tsx:374-379`); meanwhile `DomainCoverageView.rows[].opportunities` publishes a per-domain lever count (`integrity-desk.tsx:396-398`, `sessions/observation.ts:3209-3227`). Those counts cover all visible levers, not the slice, so the coverage card and the board can disagree without either reconciling.
- **[Medium] No taken stamp, no realised-versus-expected line, no refreshed count in the receipt.** The receipt stage shows the generic tool receipt and outcome banners (`action-dialog.tsx:1043-1140`); the board behind it is refreshed by SSE (`GameScreen.tsx:253-262`) and the card simply vanishes. There is no per-opportunity settlement record to compare expected with realised, and the player never sees the board's new count inside the dialog.
- **[Medium] The AI job view shows nothing about the candidate set.** A transcript row is tick, phase, round, error code and joined tool names (`RunDetail.tsx:71-96`); the job list has no opportunity panel (`AIScreen.tsx:62-66`, `job-list.tsx:136`); only the replay's raw observation JSON exposes the data (`RunDetail.tsx:524-549`). Candidate size, slice size, ordering key and zero-visible domains are all absent.
- **[Medium] Accessibility of the board falls short of the prompt's own standard.** The Pursue button is `h-6` - a 24 px target, not 44 px (`farm-desk.tsx:420-424`); there is no keyboard grid or arrow handling anywhere in the file (no `onKeyDown`, no `role="grid"`), so cards are plain tab stops; the group `aria-label` is the raw domain id (`383`) while the visible heading is humanised (`385`); and a card has no accessible name carrying title, value and tool. 360 px overflow and axe results are unverified static.
- **[Medium] The day recap never mentions opportunities gained or expired.** The recap's delta only knows cash, messages, alerts and deadlines (`feedback.ts:5-22`), and the dialog renders night-close rows and suggestions only (`day-recap-dialog.tsx:249-339`). A pivot that brings three new opportunities reads as "no major changes".
- **[Medium] Two domain vocabularies are never reconciled.** The board groups by tool-registry domain (`farm-desk.tsx:305-324`), while the active-domain strip below it lists enterprise domains (`622-643`, `active-domains.ts:11-35`). Only `livestock` overlaps; a player cannot map "Apiary active" to a group, and the footer's "N domain group(s)" is not the active-domain count.
- **[Low] The "not available now" badge is unreachable in real data.** The slice is drawn from the same validated set the server uses to mark availability (`observe.ts:4338-4352`, `observation.ts:6019-6046`), so `available` is true for every real slice card; the badge and its test exist only for synthetic data (`farm-desk.test.ts:243-263`).
- **[Low] Raw tool names remain on player surfaces.** Footer `get_profit_levers` (`farm-desk.tsx:448`), "Engine tool: ..." (`413`), the button `title` (`424`), and the Integrity desk's `entry.tool` / `try {enablingTool}` (`integrity-desk.tsx:424-432`).
- **[Low] No juice moments exist.** The board is static text: no entry animation, no pulse on a new group, no stamp, no count tick (`farm-desk.tsx:382-435`), so reduced-motion behaviour is moot because there is nothing to reduce.
- **[Low] Season comparison does not compare domains or opportunities.** The Compare screen aligns two runs by day for NAV and score series (`CompareScreen.tsx:55-130`); the season recap shows per-enterprise coverage counts (`season-recap.ts:832-848`) but never which domains reliably opened which opportunities.

## Proposed UX

- **Placement and header.** Make the Opportunity Board a first-class Farm desk section, not a `<details>`. Header: "8 opportunities from 4 active domains", the ordering key in words ("engine relevance, sell-side levers reserved one slot"), and a freshness stamp shared with the desk. Keep the collapsed summary only as a secondary "N more" affordance.
- **Domain groups.** One group per active domain, including domains with zero slice cards. Header: humanised domain, card count, and a "new since day 140" tag fed by an activation day. A zero group says "No offers yet - became active on day 140; offers usually follow within a week" with a link to the enterprise. A second, muted group holds "Not in this view" cards when the slice hides them.
- **Card anatomy.** Title, rank, domain, a human tool chip ("Field crew - plant field"), prerequisite, expiry ("expires day 162" or "expiry not reported"), and any projected value with currency, an "estimate" tag and an expandable input list. Never show a bare tool id.
- **Detail sheet.** A real dialog opened from the card: trigger in plain words ("you have pasture and a buyer"), the calculation, the estimate range and what changes it, the risk, what would make it disappear, and a primary "Pursue with <tool>" that opens the action with the card's entity preselected. Escape returns focus to the card.
- **Toolbar and footer.** Domain select defaulting to all active domains; sort select (value, effort, distance) that states the active order in words; labelled "show all candidates" checkbox. Footer on one line: visible, hidden, catalogued, sort rule, and - when the numbers disagree - both numbers side by side with a "Report this" button.
- **Post-action receipt.** Pursuing ends on a receipt with the tool run, outcome, value realised versus expected (both labelled), and the refreshed board count; on return the card is stamped "taken" in place, not deleted. Expired cards grey out with the day and the nearest still-open alternative.
- **Quiet and mismatch states.** The board-level message should name the nearest inactive domain that would bring work (from the coverage matrix), never claim the quiet domain is unknown. A zero-slice-with-candidates state must never say "no lever is available".
- **Primary flow.** Open the board -> see a new group and its marker -> compare two cards -> open one sheet -> preview cost, time, expected return and risk -> confirm -> receipt with realised versus expected -> card stamped taken -> count ticks to the engine value.
- **Manual and cockpit.** Manual: the opportunity form gets a domain picker, a sort picker and a labelled show-all toggle over the full report. AI cockpit: a "Candidate set" card in the run view with candidates, visible slice, cap, reserved slots, ordering key, and active domains with zero slice cards.

## Data and server needs

- Extend `OpportunityView` (`protocol.ts:4024-4033`) with `domain`, optional `expectedValueCents`, `effortHours`, `distanceKm`, `expiresDay`, `domainActivatedDay` and an `entity` reference for prefill; every optional field must render as "not reported" when absent.
- Publish a domain activation day (or first-seen day) on `DomainCoverageRowView` (`protocol.ts:2510-2523`) or on the domains list (`4737-4738`), so "new since day N" is engine truth rather than a client guess.
- Disclose the slice policy on `TurnContext` (`protocol.ts:4737-4744`): ordering key, slice cap (currently 8), reserved persona slots (currently 1), and a per-domain visible-slice count with a zero reason.
- Add a settlement record for a pursued opportunity carrying expected versus realised cents and the resulting candidate count, so the receipt and the taken stamp are evidence, not decoration.
- `get_profit_levers` (`profit-levers.ts:28-33`) should accept `domain`, `sort` and `includeUnavailable`; it already returns `opportunityReport` (`34`, `62`).
- The AI run log (`TranscriptEntryView`, `protocol.ts:607-614`) needs per-call result metadata (slice size, dropped fields) or a dedicated candidate-set panel; tool names alone cannot support the cockpit requirement.
- Carry `opportunitiesGained` / `opportunitiesExpired` in the turn delta or as notices so the day recap can mention them.
- Keep the candidate set, its ordering and the slice size engine-owned: the UI displays and reconciles, it never re-ranks (`profit-opportunities.ts:1035-1060`).

## Accessibility

- The board should be a keyboard grid with roving focus: arrows move between cards, Enter opens the detail sheet, Escape closes it and returns focus to the originating card; the domain and sort selects must be reachable before the grid. Today the board is a plain list with no arrow handling (`farm-desk.tsx` has no `onKeyDown`).
- Domain groups and "new" markers need icon plus text ("New · Apiary · day 140"); colour must never be the only carrier, and an expired card needs the word "expired" plus its day.
- Money values (when published) need tabular figures and the farm's currency unit; estimates need the word "estimate" in both the visible label and the accessible name.
- Targets must be at least 44 px: the current Pursue button is 24 px (`farm-desk.tsx:420-424`), and the details summary is a small text target.
- At 360 px the cards should be one column with no horizontal overflow; that is unverified static, while the target-size failure is verified in the class names.
- A card's accessible name should carry the visible content, e.g. "Irrigation service - $1,200 estimated - field crew"; the group `aria-label` should use the humanised domain, not `field_work` (`farm-desk.tsx:383`).
- Reduced motion should remove card entry animation and leave a static "new" tag; the current board has no animation at all, so reduced motion changes nothing.
- Plain language: replace "lever", "candidate report", "domain group" and raw tool ids with "chance to profit", "everything this domain could offer", "part of the farm" and human tool labels.

## Player mental model and learnability

- **Prerequisites:** the student knows domains can become active during a season and that opportunities are things to pursue, not automatic events.
- **Likely misconception:** "The board shows all the chances I have." The footer, the group counts and the "show all candidates" checkbox must teach that the board is a ranked slice of a larger set and that sorting changes which slice is visible.
- **First success:** taking a card from a domain that only activated this week - which requires the "new" marker to exist.
- **Teaching order:** card -> domain group -> new marker -> count reconciliation -> sort/filter -> full candidates.
- **Safe practice:** practice mode; opening, sorting, filtering and expanding a card never commit the farm.

## Usability risks

- **The board is frozen on the earliest domains** - prevention: a "new since" marker and a group that appears the phase a domain activates; recovery: the full-candidate view shows the hidden cards.
- **The displayed count contradicts the message** - prevention: one reconciled sentence built from the same numbers; recovery: a mismatch block with both numbers and a report action, never an assertion that one is right.
- **A card offers no verb and no reason** - prevention: split `enablingTool` into tool plus arguments, fall back to the base tool, and say why a verb is unavailable; recovery: open the tool form with the card's entity prefilled.
- **Trust risk: an expired card still looks takeable** - prevention: expiry on every card and enforced in the action; recovery: grey it with the day and the nearest open alternative. Expiry is not published today, so this is unverified static.
- **"Show all candidates" hides the true total when off** - prevention: the footer always states visible and hidden counts with the sorting rule; recovery: one click reveals the full list without losing the current sort.
- **A 24 px verb is mis-tapped on a phone** - prevention: 44 px minimum target; recovery: keep the card's whole row as a secondary tap area.

## Emotional experience and pacing

- **Before:** curiosity at the start of a pivot season - what can this farm do now? Today the curiosity has no payoff because activation is never announced.
- **During:** comparison and the pleasant tension of choosing between good cards. Today the cards carry no value, effort, distance or expiry, so there is little to compare.
- **After:** momentum when a new domain pays off; patience when it does not yet. Today the card disappears and the receipt is generic, so the payoff is muted.
- **Peak and ending:** the peak should be the first card from a newly active domain; the ending should be the season line showing which domains carried the farm. The recap reports per-enterprise lever counts but not pivot moments, and the Compare screen never compares domains. Remove the feeling that the board is repeating itself.

## Juice and feedback moments

- **New domain activates** (level 2): its group slides in with a "new" tag and one soft pulse; reduced motion: static tag in place; sound: none by default.
- **Opportunity taken** (level 2): the card stamps "taken", the row keeps its place, and the count ticks down to the engine value; reduced motion: instant stamp and final number; sound: soft tick, opt-in. The current board has neither stamp nor tick (`farm-desk.tsx:382-435`).
- **Season pivot recap** (level 3): the day recap shows domains that turned active and the opportunities they brought; reduced motion: static recap lines; sound: quiet chime, opt-in. The recap currently has no opportunity line (`day-recap-dialog.tsx:249-339`).

## Open questions

- Should the board show every candidate, or keep a ranked slice with a clear "more" affordance and a full-candidate toggle?
- How quickly after a domain activates should its first opportunity appear for the rotation to feel alive, and should the marker decay after a few days?
- Do students understand "active domain", or does it need a friendlier name such as "new part of the farm", especially when the board's groups and the active-domain strip use different vocabularies?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Partial:** the Pursue button is human-labelled (`farm-desk.tsx:427`), but the full-candidate path is the raw `get_profit_levers` text (`448`) and the card details print the raw engine tool (`413`).
- [ ] Every expensive or irreversible action has a preview and a confirmation. **Partial:** the action dialog has a Review step and a confirm button (`action-dialog.tsx:471-505`), but a tool that does not accept a dry run gets no preview at all (`516-521`), and the opportunity-specific deal (cost, time, expected return, risk) is not shown.
- [x] The result is visible in the journal/inbox and can be inspected. **Met:** the journal records per-call code, message, ignored args, details and state hashes (`GameScreen.tsx:527-583`), and the journal panel renders the detail.
- [x] A newly active domain can produce a visible opportunity in the same seeded run. **Met at engine level:** the apiary activation test asserts `manage_bees` appears and the order changes (`tests/unit/agent-readiness-wave-h.test.ts:63-87`); no UI test asserts the group renders.
- [ ] The board's displayed count matches the engine's candidate count, and any mismatch is shown rather than hidden. **Partial:** both counts come from the engine (`observation.ts:6143-6144`) and are printed (`farm-desk.tsx:438-449`), but the mismatch sentence only covers cards > candidates (`341`, `439-441`) and the empty state can contradict the footer (`374-379`).
- [ ] The visible list is not a fixed leading slice: sorting and filtering can surface cards from every active domain. **Unmet:** the board has no sort or filter (`farm-desk.tsx:365-373`); the only full list is `get_profit_levers`, reached through the tool index (`profit-levers.ts:28-78`).
- [ ] Every opportunity names its enabling tool and its expiry. **Unmet:** the verb is conditional on action availability (`farm-desk.tsx:418-429`), the tool is otherwise only in the details (`413`), and `OpportunityView` has no expiry field (`protocol.ts:4024-4033`).
- [x] Taking an opportunity refreshes the board so the card no longer appears open. **Met:** the SSE handler refreshes the context (`GameScreen.tsx:253-262`) and the card is gone; the taken stamp is missing.
- [ ] Pursuing a card ends in an in-dialog receipt with the outcome and the refreshed count; the detail sheet shows the full deal before commitment. **Unmet:** the receipt has the tool run and outcome (`action-dialog.tsx:1043-1140`) but no refreshed board count and no realised-versus-expected; there is no detail sheet and no expected return to preview.
- [ ] Every value is unit-labelled and estimate-marked where projected; domain and sort are selects and the sort order is stated in words. **Unmet:** no value, effort, distance or expiry is published (`farm-desk.tsx:450-453`); there are no domain or sort selects; only the engine order is stated (`368-373`).
- [ ] At 360 px cards are one column with no overflow, targets are 44 px, and axe is clean for serious/critical issues with the detail sheet open. **Unmet:** the Pursue target is 24 px (`farm-desk.tsx:420-424`), there is no detail sheet, and 360 px overflow and axe are unverified static.
- [ ] A test names the rotation: a domain that activates mid-run produces a visible card, and a count mismatch is displayed rather than resolved by picking a number. **Partial:** the engine rotation test exists (`agent-readiness-wave-h.test.ts:63-87`) and the mismatch state is unit-tested (`farm-desk.test.ts:218-235`); no render test asserts the mismatch line, and no UI test asserts a rotated group.

## Core dependencies (out of scope)

- The candidate set, its ordering and the visible slice size are engine-owned (`profit-opportunities.ts:1035-1060`, `observe.ts:721-746`).
- Domain activation timing and which opportunities a domain can produce are engine simulation (`active-domains.ts:11-35`, `profit-opportunities.ts:751-945`).
- Opportunity value, effort, distance and expiry are engine projections; the UI can only label and display them once the observation publishes them (`protocol.ts:4024-4033`).
- The documented opportunity count is engine documentation; the UI displays the engine's actual count (`observation.ts:6143-6144`).
- The persona-critical reservation is an engine policy (`observe.ts:133-150`); the UI should explain it, not change it.
