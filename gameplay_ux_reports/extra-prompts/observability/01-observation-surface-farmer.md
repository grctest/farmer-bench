# Observation-surface farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/01-observation-surface-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Guided Farm shows the clock, phase, cash and a "Since last turn" delta, and the Farm Office lists alerts and deadlines, but there is no "Needs you" queue, freshness stamp, domain strip, slice drawer or coverage-gap card, and most actionable engine slices never reach the player.

## What the prompt asks for

- Every actionable slice - herd readiness, crew readiness, pending inputs, cash flow and each active domain - appears on the desk, not only in engine state.
- Every slice names an enabling action before the player decides, or states that none exists.
- A cached view is stamped with the phase it was built in and never masquerades as live.
- Every active domain has a slice; a domain without one is shown as a gap rather than silently omitted.
- A value the engine does not publish reads "not reported", never a guessed number.
- The desk teaches which parts of the farm exist and which need the player today.
- Refresh, open-slice, jump-to-tool, pin, cached/live toggle and report-missing-slice controls exist.
- A stale-phase banner appears when the cached view predates the current phase.
- Estimates are labelled and visually distinct from settled values.
- The header count always matches the visible rows.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Desk header with day, phase, cash and freshness stamp | partial | partial | no | `GameScreen.tsx:749-824` shows day/phase badges; `farm-summary.tsx:45-89` shows cash in the Hud; no freshness stamp exists |
| "Needs you" queue | no | no | no | No queue component; the closest is `suggestions-panel.tsx:31-56` fed by `suggestions.ts:97-114` |
| Herd readiness slice | partial | partial | no | The observation publishes `readiness.herdCare` (`observe.ts:2810-2814`, `3921-3934`); no frontend reads it |
| Crew readiness slice | partial | partial | no | `people-desk.tsx:545-553` merges `desks.readiness.crew` into training rows only |
| Pending inputs card | no | no | no | `observe-views.ts:3900-3918` builds `pendingInputs` and `4227` publishes it; `TurnContext` does not expose it and no card renders it |
| Cash-flow strip with settled/estimate labels | partial | partial | no | `farm-summary.tsx:80-82` shows cash, debt and NAV with no estimate labels; `FinanceView` has four figures only (`protocol.ts:629-634`) and the observation's `cashFlow` (`observe-views.ts:4646-4652`) is not projected |
| Domain strip with active/inactive chips | no | no | no | No domain strip; the observation's `domains` (`observe.ts:3668`, `active-domains.ts:13-30`) never reaches `TurnContext` |
| Slice drawer with source badge and phase stamp | no | no | no | No drawer; `selected-entity.tsx:44-96` is a one-line summary plus action buttons |
| Pin a slice | no | no | no | No pinning concept for farm slices |
| Cached / live toggle | no | no | no | No toggle; `latestContext` is served as-is (`manager.ts:619-621`, `routes/sessions.ts:58-62`) |
| Coverage-gap card and report action | no | no | no | No coverage concept in the frontend |
| Honest "not reported" values | partial | partial | no | Some desks use it (`finance-desk.tsx:172`, `1028`); most slices omit the field silently or render `'?'` |
| Refresh verb | partial | partial | no | SSE `state_changed` triggers `refresh` (`GameScreen.tsx:197-206`); there is no player-facing Refresh control |
| Stale-phase banner | no | no | no | None exists |
| Journal line on desk refresh | partial | partial | no | Local journal lines are written on actions (`language.ts:132-153`), not on desk refresh |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `src/_astro/src/islands/GameScreen.tsx:749-988` has no Farm Desk region: the left column is the map, selected entity and chore menu; the right column is Hud, workforce, suggestions, objectives, achievements and journal.
- `src/_astro/src/components/game/farm-board.tsx:238-271` renders a herd as id, species glyph, head count and a health band, so due chores and tools are not on the map either.
- `src/_astro/src/game/view-model.ts:284-291` `farmHeaderLines` reduces the farm to day, phase, rounds, cash, debt and NAV; nothing carries committed or expected cash.
- `src/_astro/src/components/game/selected-entity.tsx:44-96` is the only entity inspector and shows no readiness, due day, enabling tool or source badge.
- `src/_astro/src/game/suggestions.ts:97-114` is a heuristic list capped at 8 (`MAX_SUGGESTIONS`, line 24); it has no phase stamp, source, pin, blocked state or alternative action.
- `src/_astro/src/components/game/people-desk.tsx:545-553` consumes crew readiness only for training progress; blocked reasons and due days are discarded, and no component consumes `readiness.herdCare`.
- `src/_astro/src/components/game/office-dialog.tsx:487-538` is the closest desk: four stat tiles plus records by kind, with alerts sliced to 6 (`375`) and deadlines to 6 (`376`) - a summary, not a queue.
- `TurnContext` types `observation` as `unknown` (`protocol.ts:1194`) and several desk views - finance, infrastructure, apiary, readiness - as `unknown` (`protocol.ts:934-955`), so a slice has to be re-parsed or re-derived in the client.
- The context served by the API is whatever the last turn request produced (`manager.ts:443`, `967-969`); there is no `contextBuiltAt` stamp, so a stale view is indistinguishable from a fresh one.

## Proposed UX

- **Farm Desk card above the farm map:** a header row with day, phase, cash (with unit) and a freshness stamp - "Built at morning, day 12" - that turns amber when the session phase has moved since the context was built.
- **"Needs you" queue:** one row per slice with entity, plain-language state, due point and a verb button. Rows are ordered by due urgency, not tool name. Empty state: "Nothing needs you this phase. Next check: evening."
- **Readiness rows:** herd and crew rows reuse the engine's `due` reasons and `dueDay`; a blocked row shows the reason and a secondary alternative button when one exists.
- **Pending inputs row:** product, quantity, needed-by day and an Order button that opens the input order form with the product preselected.
- **Cash-flow strip:** three labelled figures - cash today (settled), committed (estimate), expected (estimate) - with a dashed underline and a "how calculated" tooltip on estimates.
- **Domain strip:** one chip per active domain; inactive chips are greyed with "not active yet", and an active chip with no slice reads "not reported".
- **Slice drawer:** opens from a row with field rows, a source badge (Live, or Cached at phase N), last-changed day, the enabling tool and a "why this is here" sentence.
- **Controls:** Refresh (free, says so), Pin, Toggle cached/live and Report missing slice, each with a disabled reason.
- **Primary flow:** open the desk -> scan the queue -> open a slice -> press the verb -> preview and confirm in the existing `ActionDialog` -> the queue row updates and a journal line records the change.

## Data and server needs

- Type `TurnContext.alerts` and `TurnContext.deadlines` instead of `readonly unknown[]` (`protocol.ts:1197-1198`), or add a `slices` projection beside them.
- Add a `deskSlices` projection built from the observation's `readiness`, `pendingInputs`, `cashFlow`, `opportunities` and `domains`, each with `{ id, kind, entityId, label, state, dueDay, sourceTool, alternativeTool?, source: 'live' | 'cached', builtPhase, lastChangedDay }`.
- Surface `domains` (`observe.ts:3668`) and `systems` (`observe.ts:3670`) plus a per-domain coverage map so the domain strip can render gaps honestly.
- Expose a `contextBuiltAt` stamp (day, phase, tick) on `TurnContext`, and a `?view=live|cached` query on `GET /api/sessions/:sessionId` (`routes/sessions.ts:55-64`) if a cached snapshot is kept.
- Carry `pendingInputs` (`observe-views.ts:3900-3918`) and `cashFlow` (`observe-views.ts:4646-4652`) as typed fields with their units and basis labels.
- Keep `redactSeeds` unchanged; none of these fields carry seed keys.

## Accessibility

- Each desk section is a landmark (`section` with `aria-label`) and the queue is a list with roving focus: Up/Down moves, Enter opens, Escape returns focus to the row.
- Ready / busy / blocked / stale are icon plus text plus a day number, never colour alone.
- Estimates use a dashed underline plus the word "estimate"; settled values carry no marker.
- Numbers use tabular figures and explicit units (dollars, head, kg, days).
- Reduced motion turns off row highlights; the freshness stamp changes text and icon, not only colour.
- "Cached" is explained on first use as "a saved copy from earlier"; domain jargon gets a tooltip through the existing `GlossaryDialog`.
- The queue announces changes through the existing polite live region pattern (`journal-panel.tsx:107`), never assertively.

## Player mental model and learnability

- **Prerequisites:** the student knows a day has phases and that the farm keeps changing between them.
- **Likely misconception:** "If it is not on the desk, nothing is happening." The domain strip and an inventory link correct this; an empty queue must say the farm may still have changed.
- **First success:** spotting one blocked chore and jumping straight from its row to the tool that clears it.
- **Teaching order:** cash -> herd readiness -> pending inputs -> domain strip -> cached versus live -> coverage gaps, each introduced when it first has content.
- **Safe practice:** practice mode plus a free Refresh; pinning is reversible and costs nothing.

## Usability risks

- **A cached slice is read as live** - prevention: a phase stamp on every slice and an amber stale state; recovery: one-click Refresh that keeps old values visible until new ones arrive.
- **A "ready" badge hides a blocked capability** - prevention: blocked outranks ready and names the missing capability plus an alternative; recovery: the alternative is one jump away.
- **An active domain silently has no slice** - prevention: the domain strip lists every active domain and marks gaps; recovery: a coverage note with what is known.
- **Trust risk: projected cash looks settled** - prevention: an estimate label, dashed underline and calculation tooltip; recovery: expand to the underlying rows and their dates.

## Emotional experience and pacing

- **Before:** a morning scan with mild vigilance - what changed while I slept?
- **During:** quick triage; each row is a small, legible decision instead of a hunt through menus.
- **After:** confidence that nothing actionable is hiding, even when the queue is not empty.
- **Peak and ending:** the peak is catching a blocked chore before it costs anything; the ending is the evening beat when the desk reconciles. Remove the feeling of digging through the machinery to find out what is wrong.

## Juice and feedback moments

- **Slice refresh** (level 1): changed rows settle with a short highlight and an "updated" tag; reduced motion: the tag alone; sound: none.
- **Blocked chore cleared** (level 2): the row leaves the queue and the count drops; reduced motion: instant removal; sound: soft tick, opt-in.
- **Season coverage summary** (level 3): every domain that was active appears once with a check or a gap; reduced motion: static list; sound: quiet chime, opt-in.

## Open questions

- How many slices fit on the desk before it becomes a second full inventory the player stops reading?
- Should the morning desk lead with money or with readiness, given students check one and ignore the other?
- What is the right freshness threshold - one phase, one day, or "until the underlying entity changes"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every actionable slice on the desk names an enabling action, or explicitly states that none exists.
- [ ] Cached slices show the phase they were built and are visually distinct from live ones.
- [ ] Every active domain appears in the domain strip, with a slice link or a visible gap.
- [ ] A value the engine does not publish shows an honest "not reported" state instead of a UI estimate.
- [ ] Readiness, pending inputs and cash flow each appear with units and settled/estimate labels.
- [ ] The desk header count always matches the visible rows.

## Core dependencies (out of scope)

- The observation contract decides which state fields exist and which carry an enabling tool; the UI displays them and never recomputes them.
- Cache keys, invalidation and per-phase freshness are engine-owned.
- Herd and crew readiness, pending inputs and cash-flow figures are engine settlement outputs.
- If a state field never reaches the observation, that is an engine fix, not a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/islands/GameScreen.tsx:749-988` has no Farm Desk region: the left column is the map, selected entity and chore menu; the right column is Hud, workforce, suggestions, objectives, achievements and journal.
  - `src/_astro/src/components/game/farm-board.tsx:238-271` renders a herd as id, species glyph, head count and a health band, so due chores and tools are not on the map either.
  - `src/_astro/src/game/view-model.ts:284-291` `farmHeaderLines` reduces the farm to day, phase, rounds, cash, debt and NAV; nothing carries committed or expected cash.
  - `src/_astro/src/components/game/selected-entity.tsx:44-96` is the only entity inspector and shows no readiness, due day, enabling tool or source badge.
  - `src/_astro/src/game/suggestions.ts:97-114` is a heuristic list capped at 8 (`MAX_SUGGESTIONS`, line 24); it has no phase stamp, source, pin, blocked state or alternative action.
  - `src/_astro/src/components/game/people-desk.tsx:545-553` consumes crew readiness only for training progress; blocked reasons and due days are discarded, and no component consumes `readiness.herdCare`.
  - `src/_astro/src/components/game/office-dialog.tsx:487-538` is the closest desk: four stat tiles plus records by kind, with alerts sliced to 6 (`375`) and deadlines to 6 (`376`) - a summary, not a queue.
  - `TurnContext` types `observation` as `unknown` (`protocol.ts:1194`) and several desk views - finance, infrastructure, apiary, readiness - as `unknown` (`protocol.ts:934-955`), so a slice has to be re-parsed or re-derived in the client.
  - The context served by the API is whatever the last turn request produced (`manager.ts:443`, `967-969`); there is no `contextBuiltAt` stamp, so a stale view is indistinguishable from a fresh one.
- **Verification:** 2026-12-13 wave audit (area plan wave status); spot-checked in source: the Farm Desk shell now exists (`GameScreen.tsx:990`, `farm-desk.tsx:426-464`) with freshness stamp and needs-you queue; selected-entity and suggestions sources were not rechecked.
