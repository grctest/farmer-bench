# Opportunity board rotation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/04-opportunity-rotation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine's relevance ordering does rotate with newly active domains, and the Farm Desk board groups the bounded slice by domain with a reconciled count and honest "not reported" values; but the board is buried in a collapsed details, has no "new since" marker, per-domain quiet state, sort or filter, detail sheet or full-candidate view, and the AI job view shows nothing about the candidate set.

## What the prompt asks for

- **Rotate with the farm**: newly active domains produce new opportunity cards as a pivot season progresses.
- **No frozen slice**: the visible list is not a fixed leading slice that never changes while the candidate set grows behind it.
- **Reconcile the count**: the number on the board matches what the engine really shows, with any mismatch surfaced rather than hidden.
- **Act from the card**: every opportunity names the tool that can pursue it and settles when the player acts.
- **Refresh after action**: the feed updates after an opportunity is taken so stale cards do not linger.
- **Explain the order**: the player can see why a card ranks where it does.
- A board header with a count from the engine, domain groups with a "new since day N" tag, and cards carrying title, value, effort, distance, expiry and a tool chip.
- A detail sheet with the trigger, the calculation in plain words, and what would make the opportunity disappear.
- A quiet state naming which domain would need to activate to bring new work.
- A reconciliation footer with visible cards, hidden candidates and the sorting rule on one line.
- Controls: domain filter, sort (value, effort, distance), "show all candidates", all as labelled selects or checkboxes.
- An in-dialog receipt with the tool run, the outcome, value realised versus expected, and the refreshed count, with the card stamped "taken".
- The AI job view listing the candidate set size, the visible slice size, the ordering key, and which active domains produced zero visible opportunities.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rotate with newly active domains | partial | no | no | Relevance is domain-state driven (`profit-opportunities.ts:748-830`) and the slice keeps that order (`1030-1047`); the board groups by domain (`farm-desk.tsx:297-316`) but shows no "new" marker |
| Visible list is not a frozen leading slice | partial | partial | no | It is a relevance-ranked 8-card slice with one persona-critical slot (`observe.ts:127`, `146`, `732-756`); no sort or filter lets the player surface other candidates |
| Count reconciled with the engine | yes | partial | no | Footer shows visible of candidates, catalogued count and a mismatch warning (`farm-desk.tsx:428-439`, `322-335`); `get_profit_levers` returns the full report (`profit-levers.ts:28-65`) |
| Act from the card | partial | yes | no | "Pursue" opens the tool by name when available (`farm-desk.tsx:408-419`); no entity is preselected, and an unavailable card has no verb |
| Refresh after action | partial | partial | no | The context refreshes after the turn (`GameScreen.tsx:245-254`) and the card disappears; there is no "taken" stamp or receipt on the board |
| Explain the order | partial | partial | no | Rank badge and "Ranked by the engine's own relevance order" (`farm-desk.tsx:358-362`, `389-391`); "Why this card?" repeats the trigger and tool (`398-407`) but not the ordering inputs |
| Board header with engine count | partial | no | no | Count is in the footer, not the header (`farm-desk.tsx:428-439`) |
| Domain group with count and new tag | partial | no | no | Group header has domain and count (`farm-desk.tsx:372-379`); no activation tag |
| Card with value, effort, distance, expiry, tool chip | partial | partial | no | Title, rank, prerequisite and tool render; value, effort, distance and expiry are explicitly not published (`farm-desk.tsx:398-407`; `protocol.ts:3515-3527`) |
| Detail sheet | partial | no | no | The `details` block is inline, not a sheet (`farm-desk.tsx:398-407`) |
| Per-domain quiet state | no | no | no | Only a board-level empty message (`farm-desk.tsx:364-369`); an active domain with zero cards simply has no group |
| Sort and domain filter | no | no | no | No controls; `get_profit_levers` takes only `focus` (`profit-levers.ts:28-33`) |
| Show all candidates | no | partial | no | Only a text pointer to `get_profit_levers` (`farm-desk.tsx:435-439`) |
| Receipt with taken stamp | partial | partial | no | Generic receipt stage (`action-dialog.tsx:883-960`); the card is removed by the refresh rather than stamped |
| AI job view of candidate and slice sizes | no | no | no | Run detail lists tool names only (`RunDetail.tsx:667-668`) |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- The board is a `<details>` inside another card, collapsed by default (`farm-desk.tsx:592-606`), so the rotation is invisible until the player opens it.
- No "new since day N" marker and no explanation when a domain activates: the group header is only domain plus count (`farm-desk.tsx:372-379`).
- An active domain with zero visible cards has no group and no quiet state; only the whole board can be empty (`farm-desk.tsx:364-369`).
- No domain filter, sort select or "show all candidates" checkbox; the only full view is the `get_profit_levers` text pointer (`farm-desk.tsx:428-439`) or the Manual tool (`profit-levers.ts:28-65`).
- Value, effort, distance and expiry are absent from the card because the engine does not publish them (`protocol.ts:3515-3527`), and the board says so honestly (`farm-desk.tsx:398-407`, `440-443`); the prompt asks every card to name its expiry, so this stays a core dependency.
- "Pursue" opens the tool by name with no entity preselected (`farm-desk.tsx:408-419` to `useToolByName`, `GameScreen.tsx:1038`).
- There is no taken stamp or realised-versus-expected line; after the turn the card simply vanishes (`GameScreen.tsx:245-254`).
- The 8-card slice and its persona-critical reservation are not explained, so "showing 8 of N" can look arbitrary (`observe.ts:732-756`).
- `get_profit_levers` exposes the full report only in Manual and has no per-domain or ordering parameters (`profit-levers.ts:21-65`).
- The AI job view has no candidate set size, slice size, ordering key or zero-visible-domain list (`RunDetail.tsx:667-668`).

## Proposed UX

- **Opportunity Board as a first-class Farm Desk card**, not a collapsed details: header "8 opportunities from 4 active domains" with the engine count, and the ordering key in words ("engine relevance, then catalog order").
- **Domain groups**: each active domain appears, with its card count and a "new since day 140" tag when it just activated; a domain with zero cards keeps its group and says "No offers yet - became active on day 140; offers usually follow within a week" with a link to the domain.
- **Opportunity card**: title, rank, prerequisite, tool chip with a human label, an estimate tag on any projected value, and an expiry line when the engine publishes one. A card with no expiry reads "expiry not reported", never a guessed day.
- **Detail sheet**: the trigger ("you have pasture and a buyer"), the calculation in plain words, the range or inputs when published, the risk, and what would make the opportunity disappear.
- **Toolbar**: domain select fed from active domains (default all), sort select (value, effort, distance) stating the active order in words, and a labelled "show all candidates" checkbox.
- **Reconciliation footer**: visible cards, hidden candidates, catalogued total and the sorting rule on one line; when the board disagrees with the engine, both numbers are shown with a report action instead of picking one.
- **Taken receipt**: pursuing a card ends on a receipt with the tool run, the outcome, value realised versus expected (both labelled) and the refreshed count, and the card stays stamped "taken" in place rather than disappearing.
- **Expired card**: greyed with the word "expired" and its day, plus the nearest still-open alternative.
- **Primary flow**: open the board -> compare two cards -> open one detail -> preview cost, time, expected return and risk -> confirm -> receipt -> the count ticks down to the engine value.

## Data and server needs

- `OpportunityView` already carries id, label, tool, requires, enablingTool, available and rank (`protocol.ts:3515-3527`); add optional `expectedValueCents`, `effortHours`, `distanceKm`, `expiresDay` and `domainActivatedDay` so the card can show them when, and only when, the engine publishes them.
- Expose the full candidate report through a UI path (the `get_profit_levers` data, `profit-levers.ts:28-65`) or a dedicated route, with `domain` and `sort` parameters.
- Publish the ordering key and the slice cap (8) with the reserved persona slot so the footer can explain the slice (`observe.ts:127`, `146`, `732-756`).
- Add a per-domain visible count and a zero-reason field so a quiet active domain is engine truth, not a UI inference.
- Add a settlement record for a pursued opportunity (value realised versus expected) so the taken stamp is a receipt.
- Add tool-call metadata to the AI run log (tool name, result slice size, dropped fields) to support the cockpit view.
- Keep the candidate set, its ordering and the visible slice size engine-owned; the UI never re-ranks.

## Accessibility

- The board is a keyboard grid: arrows move between cards, Enter opens the detail, Escape returns focus to the card, and the sort and filter selects are reachable before the grid.
- Domain groups and "new" markers use icon plus text; the new marker is never a colour-only dot, and an expired card is greyed with the word "expired" and its day.
- Money values use tabular figures with the farm's currency unit; estimates carry an "estimate" word in the accessible name.
- 360 px: cards form a single column with no horizontal overflow; cards and chips meet 44 px; axe clean with the detail sheet open.
- Reduced motion removes card entry animation; new cards simply appear at the top of their group.
- Plain language replaces market jargon: "candidate set" is "everything this domain could offer".

## Player mental model and learnability

- **Prerequisites:** domains can activate during a season and opportunities are things to pursue.
- **Likely misconception:** "The board shows all the chances I have." The footer and the domain groups must teach that the board is a slice of a larger set and that sorting changes which slice you see.
- **First success:** taking a card from a domain that only activated this week.
- **Teaching order:** card -> domain group -> new marker -> count reconciliation -> sort/filter -> full candidates.
- **Safe practice:** practice mode; opening, sorting and filtering never commit the farm.

## Usability risks

- **The board is frozen on the earliest domains** - prevention: a "new since" marker and a group that appears the phase a domain activates; recovery: the full-candidate view shows the hidden cards.
- **The displayed count is a stale number** - prevention: the count is read from the engine and reconciled in the footer; recovery: the mismatch line shows both numbers.
- **A card promises value it cannot deliver** - prevention: expected values are labelled estimates with their inputs; recovery: expand the calculation before committing.
- **Trust risk: an expired card still looks takeable** - prevention: expiry on every card and enforced in the action; recovery: the nearest open alternative is offered.
- **"Show all candidates" hides the true total when off** - prevention: the footer always states visible and hidden counts with the sorting rule; recovery: one click reveals the full list without losing the current sort.

## Emotional experience and pacing

- **Before:** curiosity at the start of a pivot season - what can this farm do now?
- **During:** comparison and the pleasant tension of choosing between good cards.
- **After:** momentum when a new domain pays off; patience when it does not yet.
- **Peak and ending:** the peak is the first card from a newly active domain; the ending is the season line showing which domains carried the farm. Remove the feeling that the board is repeating itself.

## Juice and feedback moments

- **New domain activates** (level 2): its group slides in with a "new" tag and a single soft pulse; reduced motion: static tag; sound: none by default.
- **Opportunity taken** (level 2): the card stamps "taken" and the count ticks down to the engine value; reduced motion: instant stamp; sound: soft tick, opt-in.
- **Season pivot recap** (level 3): the day recap shows domains that turned active and the opportunities they brought; reduced motion: static recap; sound: quiet chime, opt-in.

## Open questions

- Should the board show every candidate, or keep a ranked slice with a clear "more" affordance?
- How quickly after a domain activates should its first opportunity appear for the rotation to feel alive?
- Do students understand "active domain", or does it need a friendlier name like "new part of the farm"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A newly active domain can produce a visible opportunity in the same seeded run.
- [ ] The board's displayed count matches the engine's candidate count, and any mismatch is shown rather than hidden.
- [ ] The visible list is not a fixed leading slice: sorting and filtering can surface cards from every active domain.
- [ ] Every opportunity names its enabling tool and its expiry, or says expiry is not reported.
- [ ] Taking an opportunity refreshes the board so the card no longer appears open.
- [ ] Pursuing a card ends in an in-dialog receipt with the outcome and the refreshed count; the detail sheet shows the full deal before commitment.
- [ ] Every value is unit-labelled and estimate-marked where projected; domain and sort are selects and the sort order is stated in words.
- [ ] At 360 px cards are one column with no overflow, targets are 44 px, and axe is clean for serious/critical issues with the detail sheet open.
- [ ] A test names the rotation: a domain that activates mid-run produces a visible card, and a count mismatch is displayed rather than resolved by picking a number.

## Core dependencies (out of scope)

- The candidate set, its ordering and the visible slice size are engine-owned.
- Domain activation timing and which opportunities a domain can produce are engine simulation.
- Opportunity value estimates are engine projections; the UI labels them and never recomputes them.
- Expiry, effort and distance need engine publication before any card can show them.
