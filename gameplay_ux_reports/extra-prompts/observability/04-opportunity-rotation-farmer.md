# Opportunity-rotation farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/04-opportunity-rotation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Opportunity Board now groups the engine's bounded slice by pursuing-tool domain and reconciles it in a footer, but rotation markers, domain filtering, sorting, per-card value/effort/distance/expiry, per-domain quiet states and full-candidate access are still absent.

## What the prompt asks for

- Newly active domains produce new cards as the pivot season progresses; the visible list is not a frozen leading slice.
- The displayed count matches the engine's candidate count, and a mismatch is disclosed rather than hidden.
- Every opportunity names the tool that pursues it, and the player can act from the card.
- The feed refreshes after an action so stale cards do not linger.
- The player can see why a card ranks where it does.
- Cards are grouped by domain, with a "new since day N" tag on freshly active domains.
- A detail sheet explains the trigger, the calculation in plain words and what would make the card disappear.
- A quiet state per domain says which domain would need to activate to bring new work.
- A footer reconciles visible cards, hidden candidates and the sorting rule.
- Manual mode offers a domain picker, a sort picker (value, effort, distance) and a "show all candidates" toggle.
- Expired cards grey out with their expiry day and the nearest still-open alternative.
- The AI cockpit lists candidate-set size, visible slice size, ordering key and which active domains produced zero visible cards.
- The day recap records opportunities gained or expired.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Board of opportunity cards | yes | no | no | `OpportunityBoard` renders the bounded slice on the Farm desk (`src/_astro/src/components/game/farm-desk.tsx:317-423`, mounted `:548-552`); five board tests at `src/_astro/tests/farm-desk.test.ts:205-343` |
| Domain-grouped cards with per-group count | yes | no | no | `opportunityGroups` buckets by the pursuing tool's registry domain, `other` when unlisted (`farm-desk.tsx:271-290`); count badge per group header (`:346-353`) |
| "New since day N" marker | no | no | no | `OpportunityView` carries no activation day (`src/_elysia/app/src/protocol.ts:3315-3324`); `activeDomains` returns names only, no timestamp (`src/farmbench/engine/active-domains.ts:11-34`) |
| Reconciled count | partial | no | no | Footer "Showing N of M available lever(s) in K domain group(s) from C catalogued" (`farm-desk.tsx:404-415`); M and C come from `src/_elysia/app/src/sessions/observation.ts:4810-4812`; the header shows no count |
| Mismatch disclosure | partial | no | no | `mismatch = cards.length > candidates` (`farm-desk.tsx:307`) and the line at `:405-407`; by construction the other direction is the normal slice case |
| Pursue action from a card | partial | no | no | `Pursue · tool` renders only when the tool is an available guided action (`farm-desk.tsx:385-395`), routed by `useToolByName` (`src/_astro/src/islands/GameScreen.tsx:427-430`); uncurated tools fall back to a generic specialist action (`src/_astro/src/game/action-catalog.ts:1862-1878`) |
| Refresh after action | partial | no | no | `confirmAction` awaits the turn and refreshes the session (`GameScreen.tsx:563-573`); there is no per-card taken/expired state, only the engine's `available` flag (`protocol.ts:3321`) |
| Value, effort, distance on cards | no | no | no | `ProfitOpportunity` has id, label, tool, requires, enablingTool only (`src/farmbench/engine/profit-opportunities.ts:12-19`); the board states they are not published (`farm-desk.tsx:416-419`) |
| Expiry and nearest alternative | no | no | no | Same projection gap; an expired lever can only appear as `available: false` with a "not available now" badge (`farm-desk.tsx:367-369`) |
| Detail sheet with trigger and calculation | partial | no | no | A `<details>` "Why this card?" repeats `requires` and the tool (`farm-desk.tsx:375-384`); no sheet, no calculation, no "what makes it disappear" |
| Quiet state per domain | no | no | no | Whole-board empty state only (`farm-desk.tsx:338-343`), and its copy says which domain is quiet is not published; no per-group empty row |
| Full-candidate view | partial | partial | no | Footer names `get_profit_levers` with no control (`farm-desk.tsx:414`); the read-only, phase-`*` tool (`src/farmbench/tools/registry/profit-levers.ts:21-27`) returns the full 63-row report (`src/farmbench/engine/observe.ts:767-787`), reachable only via More tools (`GameScreen.tsx:902-909`, `1252-1260`) |
| Sort picker and order explanation | no | no | no | Order is the engine's relevance sort (`profit-opportunities.ts:1030-1056`); the header states it (`farm-desk.tsx:334-337`) but the score is internal (`profit-opportunities.ts:748-941`) and there is no control |
| Domain filter chips | no | no | no | No chips on the board; domain selects exist only for the tool browsers (`src/_astro/src/islands/PlayScreen.tsx:748-756`, `src/_astro/src/components/game/tool-index-dialog.tsx:69-81`) |
| Rotation with active domains | partial | partial | no | Relevance rises with active domains and sorts first (`profit-opportunities.ts:748-941`, `1030-1056`), but the slice is fixed at 8 with one reserved critical slot (`observe.ts:127`, `146`, `735-755`) |
| AI job view accounting | no | no | no | `AIScreen` shows log and timeline views only (`src/_astro/src/islands/AIScreen.tsx:755-777`, `824`); no candidate/visible/ordering/zero-domain rows |
| Day-recap line for gained or expired | no | no | no | `describeFarmDelta` covers clock, cash, messages, alerts and deadlines only (`src/_astro/src/game/feedback.ts:76-114`); recap at `src/_astro/src/components/game/day-recap-dialog.tsx:246-310` |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `OpportunityBoard` has no filter or sort control; it reads only `context.opportunities`, `context.tools` and the two totals (`farm-desk.tsx:296-309`), so the visible order can never change.
- The group key is `card.tool` (`:278`) while the tool chip shows `card.enablingTool ?? card.tool` (`:356`), so a card can sit under one domain and display a different tool.
- `rank` is the slice index, built as `index + 1` (`observation.ts:4717`) and documented as such (`protocol.ts:3322-3323`), so `#1..#8` is not a rank among all candidates and the board never says so.
- The card is rank, label, availability badge, tool name and requires (`farm-desk.tsx:355-397`); there is no value, effort, distance or expiry to compare two cards.
- The tool chip and the button label are raw tool names (`:370-372`, `:393`) - `Pursue · get_herd_status` for a read tool (`src/farmbench/tools/registry/foundation.ts:137-138`) is jargon the prompt forbids.
- Group headers show only a count (`farm-desk.tsx:346-353`); no "new" tag, no activation day, no empty group.
- The footer prints `get_profit_levers` as text (`:414`) with no button, and the hidden remainder appears only as "M available" (`:408-410`).
- The board's K groups are never cross-checked against the active-domain strip (`:466-487`), so an active domain with zero cards is visible only by mental subtraction.
- The quiet copy (`:338-343`) disclaims rather than names the quiet domain, and no action offers to check again next phase.

## Proposed UX

- **Board header:** "8 of 23 levers · 4 domain groups" with the engine's totals, plus a one-line order statement ("Engine relevance; sales levers pinned") replacing the bare `Ranked by the engine's own relevance order` (`farm-desk.tsx:334-337`).
- **Domain chips:** one chip per group plus "All", each with its count; a chip filters cards in place and an "empty" chip stays visible when its domain is active but has no card.
- **Sort picker:** Value / Effort / Distance / Engine order; unavailable keys are disabled with "not reported by the engine", never silently hidden, and the active order is always stated.
- **Domain group:** header with domain, count, and a "new since day N" tag when the activation day is published; the first card of a group fixes its position, as `opportunityGroups` already does (`:286-289`).
- **Opportunity card:** title, tool chip with a plain verb, prerequisite, and rows for value, effort, distance and expiry that read "not reported" while the engine omits them; keep the rank badge but label it "slice #n".
- **Detail sheet:** opens from the card, shows the trigger sentence, the plain-words calculation, the enabling tool, the expiry day and what would remove the card; replaces the inline `details` (`:375-384`).
- **Quiet group:** "No levers in processing yet. It became active on day 140; offers usually follow within a week." with a link to the domain, instead of the board-level disclaimer.
- **Reconciliation footer:** "Showing 8 of 23 · 63 catalogued · 4 of 6 active domains represented" with a "Show all candidates" button that opens a paged list; the mismatch line stays above it.
- **Primary flow:** notice a group with a new tag -> filter or sort to bring it forward -> compare two cards -> open the sheet -> pursue -> confirm -> the card settles and the count ticks down.

## Data and server needs

- Activation day per domain: `activeDomains` has no timestamp (`active-domains.ts:11-34`) and `TurnContext.domains` is a plain `readonly string[]` (`protocol.ts:3838-3839`); without an engine field the "new since" marker cannot be honest.
- Value, effort, distance and expiry: absent from `ProfitOpportunity` (`profit-opportunities.ts:12-19`) and `OpportunityView` (`protocol.ts:3315-3324`); the UI must keep saying "not reported" until the engine projects them.
- Sort and filter over all candidates: `get_profit_levers` accepts `focus` only (`profit-levers.ts:30-33`); a domain filter or paged call needs a schema change.
- Full candidate rows already exist engine-side (`observe.ts:767-787`) and as `opportunityReport` in the tool result (`profit-levers.ts:34`); the guided UI does not parse tool output - it lands as inbox text with a "Raw data" disclosure (`src/_astro/src/components/play/inbox-card.tsx:132-142`).
- The candidate and catalogue totals already ship (`protocol.ts:3840-3845`; `observation.ts:4810-4812`), so the footer needs no server work.
- Tool domains already ship per tool (`protocol.ts:851-863`, `3879`), so grouping and chips need no new field.
- Curated guided verbs: 22 of the 55 distinct lever tools have no definition in the guided catalog (own count over `profit-opportunities.ts:22-413` and `action-catalog.ts`); they rely on the specialist fallback, which opens a generic schema form.

## Accessibility

- Groups are `<section aria-label={domain}>` with an `h4` under the desk `h3` (`farm-desk.tsx:347-353`), so a screen reader hears the domain before its cards.
- No arrow-key grid: cards are a plain `li` list with a `details` and a button (`:355-397`); tab order is the only path, whereas the prompt asks for arrows/Enter/Escape.
- The tool name is `font-mono text-[10px]` (`:370-372`) - small and jargon; rank and group count already use `tabular-nums` (`:350-352`, `:363-365`).
- No money values or units render yet, so tabular figures and currency are moot until values exist; when they do, reuse the Cash strip's `money()` convention (`:558-570`).
- The board has no animation to reduce; global `prefers-reduced-motion` already disables `fb-rise`, `fb-pulse-dot` and `fb-stamp` (`src/_astro/src/styles/global.css:216-222`), so any new marker must use those classes or a static fallback.
- "Not available now" is text, not colour (`farm-desk.tsx:367-369`); a "new" marker must keep icon plus text rather than becoming a dot.

## Player mental model and learnability

- **Prerequisites:** the student knows domains activate during a season and that levers are work to pursue; the tool-domain vocabulary is new to them.
- **Likely misconception:** "the board shows all my chances" - the footer's "Showing N of M" (`farm-desk.tsx:408-410`) is the only counter-evidence, and nothing lets them inspect the rest.
- **First success:** pursuing a card whose tool has a curated verb; cards whose tool is uncurated open a generic schema form instead.
- **Teaching order today:** card -> group -> footer. The prompt's ladder (new marker -> reconciliation -> sort/filter -> full candidates) cannot run because the middle steps do not exist.
- **Safe practice:** practice mode; opening "Why this card?" is read-only, and pursuit goes through the usual review/preview stage (`src/_astro/src/components/game/action-dialog.tsx:140-155`).

## Usability risks

- **The board is frozen on the same eight rows** - prevention: a new-domain marker and chips; recovery: a full-candidate view. Neither exists, and the slice is a fixed 8 in engine order (`observe.ts:127`, `735-755`).
- **The count cannot be trusted** - the footer reports K domain groups while the desk strip lists active domains (`farm-desk.tsx:404-415` vs `:466-487`), with no line explaining the difference; the mismatch line covers only cards > candidates (`:307`).
- **Pursue is a dead end** - when the tool is not an available action the button is simply not rendered (`:385-395`) with no reason, while the card still shows a rank and a tool and looks actionable.
- **Trust risk: a card looks takeable with no expiry** - `available: false` only adds a badge (`:367-369`); no expiry day or alternative is ever shown, and the action cannot be checked from the card.
- **Comparison is guesswork** - two cards differ only by label, requires and tool, so choosing between a high-relevance and a low-relevance card is blind.

## Emotional experience and pacing

- **Before:** curiosity at a pivot; the board is the first surface that should answer "what can this farm do now", and it now names domains.
- **During:** comparison is the intended tension, but with no value, effort or distance the feeling is indecision rather than a pleasant trade-off.
- **After:** momentum only when a curated verb exists; otherwise the Pursue button drops the player into a raw form.
- **Peak and ending:** the peak should be the first card from a newly active domain - no marker exists - and the ending should be a season line of which domains carried the farm; the recap has no opportunity line (`feedback.ts:76-114`). Remove the feeling that the board is repeating itself.

## Juice and feedback moments

- **New domain group** (level 2): the group appears with a "new" tag and one soft pulse; reduced motion: static tag; sound: none by default. Nothing animates or tags today.
- **Card taken** (level 2): the card stamps "taken" and the group count ticks down to the engine value; reduced motion: instant stamp via `fb-stamp` (`global.css:174-175`, disabled at `:216-222`); sound: opt-in tick. No card state exists today.
- **Count reconciliation** (level 1): the footer number ticks from the old to the new engine value on refresh and ends exactly on `opportunityCandidates` (`observation.ts:4811`); reduced motion: swap text; sound: none.

## Open questions

- With 63 catalogued levers and an 8-card slice, is the right affordance a "show all" list or a domain-first browse that keeps the slice?
- How quickly after a domain activates must its first card appear for rotation to feel alive - and is activation day a state the engine wants to publish at all?
- Do students read "domain" (37 registry domains) as farm sections, or does the board need a friendlier word than the tool registry's label?
- Should groups sort by domain name or keep first-appearance rank order, which `opportunityGroups` currently does (`farm-desk.tsx:286-289`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name (`Pursue · get_herd_status` currently fails this).
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [x] Cards are grouped by domain with a per-group count (`farm-desk.tsx:346-353`).
- [x] The footer reconciles the visible slice with the engine's candidate and catalogue totals (`:404-415`).
- [ ] A newly active domain can produce a visible card in the same seeded run (only one reserved critical slot exists, `observe.ts:735-755`).
- [ ] The displayed count matches the engine's count, and any mismatch is shown rather than hidden (one direction only, `farm-desk.tsx:307`).
- [ ] Sorting and filtering can surface cards from every active domain (absent).
- [ ] Every card names its enabling tool and its expiry (tool yes, expiry no).
- [ ] Value, effort and distance appear as labelled estimates (not published).
- [ ] An active domain with zero visible cards still appears with a reason (absent).
- [ ] The full candidate list opens from the board (a tool name is printed only).
- [ ] Taking an opportunity refreshes the board so the card no longer appears open (refresh yes, card state no).
- [ ] The AI cockpit lists candidate size, visible size, ordering key and zero-visibility domains (absent).

## Core dependencies (out of scope)

- The candidate set, its ordering and the slice size are engine-owned (`observe.ts:127`, `735-755`; `profit-opportunities.ts:1030-1056`).
- Domain activation timing is engine simulation; the observation publishes presence only (`active-domains.ts:11-34`, `observe.ts:4374`).
- Value, effort, distance, expiry and the nearest alternative are engine projections; the UI labels them and never recomputes them (`profit-opportunities.ts:12-19`).
- The documented opportunity count is engine documentation; the UI displays `opportunityCatalog` (`observation.ts:4812`).
- The full candidate report and its availability are engine truth (`observe.ts:767-787`).

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `OpportunityBoard` has no filter or sort control; it reads only `context.opportunities`, `context.tools` and the two totals (`farm-desk.tsx:296-309`), so the visible order can never change.
  - The group key is `card.tool` (`:278`) while the tool chip shows `card.enablingTool ?? card.tool` (`:356`), so a card can sit under one domain and display a different tool.
  - `rank` is the slice index, built as `index + 1` (`observation.ts:4717`) and documented as such (`protocol.ts:3322-3323`), so `#1..#8` is not a rank among all candidates and the board never says so.
  - The card is rank, label, availability badge, tool name and requires (`farm-desk.tsx:355-397`); there is no value, effort, distance or expiry to compare two cards.
  - The tool chip and the button label are raw tool names (`:370-372`, `:393`) - `Pursue · get_herd_status` for a read tool (`src/farmbench/tools/registry/foundation.ts:137-138`) is jargon the prompt forbids.
  - Group headers show only a count (`farm-desk.tsx:346-353`); no "new" tag, no activation day, no empty group.
  - The footer prints `get_profit_levers` as text (`:414`) with no button, and the hidden remainder appears only as "M available" (`:408-410`).
  - The board's K groups are never cross-checked against the active-domain strip (`:466-487`), so an active domain with zero cards is visible only by mental subtraction.
  - The quiet copy (`:338-343`) disclaims rather than names the quiet domain, and no action offers to check again next phase.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
