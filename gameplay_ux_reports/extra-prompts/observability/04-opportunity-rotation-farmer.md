# Opportunity-rotation farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/04-opportunity-rotation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine maintains a relevance-ordered, bounded opportunity slice and a full 63-lever report, but the dashboard has no Opportunity Board, no domain grouping, no count reconciliation and no card actions at all.

## What the prompt asks for

- Newly active domains produce new opportunity cards as the pivot season progresses.
- The visible list is not a fixed leading slice that never changes while the candidate set grows.
- The number on the board matches the number the engine actually shows; a mismatch is disclosed, not hidden.
- Every opportunity names the tool that can pursue it and settles when the player acts.
- The feed updates after an opportunity is taken, so stale cards do not linger.
- The player can see why a card ranks where it does.
- Cards are grouped by domain with a "new since day N" marker for freshly active domains.
- A detail sheet explains the trigger, the calculation in plain words and what would make the card disappear.
- A quiet state says which domain would need to activate to bring new work.
- A footer reconciles visible cards, hidden candidates and the sorting rule.
- Manual mode has a domain picker, a sort picker (value, effort, distance) and a "show all candidates" toggle.
- Expired cards grey out with their expiry day and the nearest still-open alternative.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Opportunity board with cards | no | no | no | No opportunity component exists; `opportunit` matches nothing under `src/_astro/src` except suggestion priority labels (`suggestions.ts:137`, `149`, `328`) |
| Domain-grouped cards and "new" marker | no | no | no | No grouping surface; domain appears only as a tool filter in `PlayScreen.tsx:235-239` |
| Reconciled count header and footer | no | no | no | The observation caps at 8 (`observe.ts:102`) from a 63-lever catalog (`profit-opportunities.ts:22-413`); no UI shows either number |
| Card detail with trigger and calculation | no | partial | no | `get_profit_levers` returns `levers`, `opportunityReport` and an optional `advisoryBand` (`profit-levers.ts:28-78`); the result renders as raw inbox text (`journal-panel.tsx:310-312`) |
| Pursue action from a card | no | no | no | No opportunity verb exists in `action-catalog.ts`, and `get_profit_levers` is not in the Guided tool index (`tool-index-dialog.tsx:16-40`) |
| Refresh after an action | no | no | no | No board to refresh |
| Sorting and filtering by value, effort, distance | no | no | no | `get_profit_levers` accepts a `focus` id only (`profit-levers.ts:29-33`) |
| Full-candidate inspection | no | partial | no | `fullOpportunityReport` returns every lever with availability (`observe.ts:679-699`); Manual can call the tool but gets text |
| Expired card handling | no | no | no | No expiry is projected on an opportunity (`observe.ts:1870-1877`) |
| Value, effort and distance on a card | no | no | no | `OpportunityObservation` carries only id, tool, label, requires and enablingTool (`observe.ts:1870-1877`) |
| Quiet state per domain | no | no | no | No empty state exists |
| AI job view of candidate/visible/ordering/zero domains | no | no | partial | `AIScreen.tsx:806-838` streams log lines and a timeline; there is no opportunity accounting |
| Rotation to newly active domains | partial | partial | no | Relevance rises with active domains and sorts first (`profit-opportunities.ts:748-1063`), but the slice is still a fixed 8 with one reserved slot (`observe.ts:105-121`, `643-666`) |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `src/_astro/src/components/game/` has no opportunity component; the Guided Farm is the map, selected entity, chore menu, suggestions, objectives, achievements and journal (`GameScreen.tsx:829-988`).
- `TurnContext` does not expose `observation.opportunities` (`protocol.ts:1191-1216`); the observation field exists (`observe.ts:2263-2264`, `3641-3652`) but no frontend reads it.
- `src/_astro/src/game/action-catalog.ts` has no opportunity verbs, so even a rendered card could not open a guided form.
- `src/_astro/src/components/game/tool-index-dialog.tsx:16-40` lists only `GameActionView`s, so `get_profit_levers` is unreachable from Guided Farm.
- `src/_astro/src/components/game/suggestions.ts:97-114` never mentions opportunities; the "Next up" card cannot rotate with a new domain.
- The observed slice is fixed at 8 (`MAX_OBSERVED_OPPORTUNITIES`, `observe.ts:102`) with only one reserved persona-critical slot (`PERSONA_CRITICAL_OPPORTUNITY_SLOTS`, `observe.ts:121`); a newly active lower-relevance domain can be crowded out by higher-relevance established ones even though it sorts first among equals.
- No surface shows which active domains produced zero visible opportunities, and no count ever reconciles the 8-row slice with the available candidate set.
- The observation carries no expiry, value, effort or distance, so an expired card could not be marked and a card could not be compared.

## Proposed UX

- **Opportunity Board card** on the Guided Farm desk: a header "8 opportunities from 4 active domains" and domain chips that filter the board.
- **Domain group:** a header per active domain with its card count and a "new since day 140" tag when it just activated; empty groups stay visible with a one-line reason.
- **Opportunity card:** title, expected value with units, effort, distance, expiry and a tool chip. A "why this card" control expands the trigger and the plain-words calculation.
- **Detail sheet:** trigger sentence ("you have pasture and a buyer"), expected value as an estimate with a dashed underline, effort and distance, the enabling tool and the expiry day.
- **Pursue:** the tool chip opens the matching guided form with the entity preselected; after confirmation the card stamps "taken" and the board count ticks down to the engine value.
- **Reconciliation footer:** "Showing 8 of 23 candidates - sorted by value" with a "show all candidates" action that opens a paginated list.
- **Quiet state:** "No opportunities in Processing yet. It became active on day 140; offers usually follow within a week." with a link to the domain.
- **Primary flow:** notice a new domain tag -> compare two cards -> open one -> pursue -> confirm -> the card settles and the board refreshes.

## Data and server needs

- Project `observation.opportunities` into `TurnContext` (or a typed `desks.opportunities`) with `{ id, label, tool, requires, enablingTool?, available, personaCritical }` matching `OpportunityObservation` (`observe.ts:1870-1877`) and `FullOpportunityRow` (`observe.ts:679-699`).
- Carry the engine's total available candidate count and the ordering key beside the visible slice so the footer can reconcile without recomputing (`profit-opportunities.ts:1031-1063`).
- Carry per-domain activation data (domain, activeSinceDay, visibleCount) from `activeDomains` (`active-domains.ts:13-30`) and the domain state so groups and "new" tags are honest.
- Expose the full candidate set through a paged route or the existing `get_profit_levers` tool rather than shipping it in every turn context.
- Add a typed `OpportunityView` to `protocol.ts`; `TurnContext` currently has no opportunity field.
- Expiry day and the nearest open alternative must come from the engine if they are to be shown; the UI must not invent them.
- Value, effort and distance bands are engine projections; if the engine does not publish them, the card shows "not reported" rather than a UI estimate.

## Accessibility

- The board is a keyboard grid: arrows move between cards, Enter opens, Escape returns to the board.
- Domain groups and "new" markers use icon plus text; the new marker is not a colour-only dot.
- Money values use tabular figures and the farm's currency unit.
- Reduced motion removes card entry animation; new cards simply appear at the top of their group (`global.css:216-226` already disables `fb-rise`).
- Plain language replaces market jargon; "candidate set" is explained as "everything this domain could offer".
- The detail sheet traps focus and restores it to the card on close.

## Player mental model and learnability

- **Prerequisites:** the student knows domains can activate during a season and that opportunities are things to pursue.
- **Likely misconception:** "The board shows all the chances I have." The footer and domain groups teach that the board is a slice of a larger candidate set, and that sorting changes which slice is seen.
- **First success:** taking a card from a domain that only activated this week.
- **Teaching order:** card -> domain group -> new marker -> count reconciliation -> sort/filter -> full candidates.
- **Safe practice:** practice mode; opening, sorting and filtering never commit the farm.

## Usability risks

- **The board is frozen on the earliest domains** - prevention: a "new since" marker and a domain group that appears the phase a domain activates; recovery: the full-candidate view shows the hidden cards.
- **The displayed count is a stale doc number** - prevention: the count is read from the engine and reconciled in the footer; recovery: the mismatch line with both numbers.
- **A card promises value it cannot deliver** - prevention: expected values are labelled estimates with their inputs; recovery: expand the calculation before committing.
- **Trust risk: an expired card still looks takeable** - prevention: expiry is shown on every card and enforced in the action; recovery: the nearest open alternative is offered.

## Emotional experience and pacing

- **Before:** curiosity at the start of a pivot season - what can this farm do now?
- **During:** comparison and the pleasant tension of choosing between good cards.
- **After:** momentum when a new domain pays off; patience when it does not yet.
- **Peak and ending:** the peak is the first card from a newly active domain; the ending is the season line that shows which domains carried the farm. Remove the feeling that the board is repeating itself.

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
- [ ] Every opportunity names its enabling tool and its expiry.
- [ ] Taking an opportunity refreshes the board so the card no longer appears open.
- [ ] Sorting states the active order and can be changed by the player.
- [ ] A domain that is active but has no visible cards still appears with a reason.
- [ ] Expected values are labelled as estimates and can be expanded to their inputs.

## Core dependencies (out of scope)

- The candidate set, its ordering and the visible slice size are engine-owned (`MAX_OBSERVED_OPPORTUNITIES`, `observe.ts:102`).
- Domain activation timing and which opportunities a domain can produce are engine simulation.
- The documented opportunity count is engine documentation; the UI displays the engine's actual count.
- Opportunity value estimates are engine projections; the UI labels them and never recomputes them.
