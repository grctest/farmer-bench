# Observation delta integrity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/11-observation-delta-integrity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine's `observationDelta` reconciles finance and record changes by id and deliberately returns the full view on a new day, but the only player-facing summary is the client's count-based "Since last turn" card, which has no ids, no debt or net worth, no reconcile view, no unknown handling, and can silently undercount once the 50-entry inbox is full.

## What the prompt asks for

- A delta appears only when a notice, work order or cash figure actually moved.
- The notice and work-order deltas match the added and removed ids in the visible change list.
- The finance delta equals the before and after fields exactly - cash, debt and net worth.
- An undefined value on one side never fabricates a delta; it reads "unknown - not zero".
- An unchanged view yields no deltas, and a new day yields the full view instead of a stale diff.
- Every delta expands to the rows behind it.
- The "Since you last looked" card, the journal change summary, and finance, work-order and notice delta chips exist on the farm desk.
- The day boundary replaces the summary with the full morning view and a "New day - full view" note.
- Manual has a "compare with previous read" toggle and raw before/after panels.
- The AI job view lists each delta field with before and after, ids added and removed, and whether the summary reconciled with the full observation.
- Acting from a delta opens the same preview as acting from the full view - the delta is a shortcut, not a bypass.
- A count delta always lists the ids that explain it; an unexplained count says "not reconciled".
- A capped notice list behind a count is disclosed.
- A stale summary from yesterday is stamped and replaced.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Only real changes reported | partial | partial | no | The client compares before/after snapshots by count and cash (`feedback.ts:39-73`); a new inbox entry at the cap pops the oldest, so the length is unchanged and the new message is lost (`manager.ts:874-883`); the engine delta compares ids instead (`observe.ts:4057-4066`) |
| Count deltas reconcile to ids | no | no | no | No ids are shown anywhere; the card is one text line per kind (`feedback.ts:76-98`) |
| Finance delta equals cash, debt and net worth | partial | partial | no | Only cash is compared (`feedback.ts:44`); the engine publishes cash, debt, operating line and NAV deltas when both sides are defined (`observe.ts:4020-4055`), and nothing renders them |
| Undefined never fabricates movement | partial | partial | no | The engine omits NAV unless both are numbers (`observe.ts:4047-4054`); the client snapshot has no undefined path, so no "unknown" copy exists |
| No-change yields no deltas | partial | partial | no | `GameScreen` only sets the card when `delta.changed` (`GameScreen.tsx:220-230`), so a previous card stays visible after a quiet refresh instead of clearing |
| New day yields the full view | partial | partial | no | The engine returns the whole observation on a day change (`observe.ts:4012-4018`); the client shows only the count recap dialog (`GameScreen.tsx:227-229`, `day-recap-dialog.tsx:23-51`) |
| Every delta expands to its rows | no | no | no | No expand affordance |
| Change card on the farm desk | yes | no | no | "Since last turn" card with a Dismiss button (`GameScreen.tsx:919-936`) |
| Journal change summary | no | no | no | The journal records actions only (`language.ts:132-160`) |
| Finance / work-order / notice chips | partial | no | no | Cash, new messages, alerts and deadlines lines exist (`feedback.ts:80-98`); no work-order line |
| Reconcile against the full view | no | no | no | No reconcile view or toggle |
| Manual raw before/after panels | no | no | no | The delta mode is a raw argument of `get_observation` (`dispatcher-transcript.ts:49-97`) and no form or panel exposes it as a comparison |
| AI job view of delta fields | no | no | no | The AI screen streams logs and a timeline (`AIScreen.tsx:806-838`) |
| Capped notice list disclosed | no | no | no | The engine publishes `noticesDropped` and its delta (`observe-views.ts:4571-4573`, `5142`; `observe.ts:4092-4002`), and no UI reads it |
| Stale summary stamped | no | no | no | The card has no timestamp of the last look |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `src/_astro/src/game/feedback.ts:39-73` derives the summary from counts and cash rather than ids, so it cannot distinguish a replaced record from a new one; `:44` clamps new messages with `Math.max(0, after - before)`, hiding a net-zero churn.
- `src/_elysia/app/src/sessions/manager.ts:874-883` caps the inbox at 50 and pops the oldest, which is exactly the case where a count comparison lies.
- `src/_astro/src/islands/GameScreen.tsx:220-230` never clears `farmDelta` when a later refresh changes nothing, so the card can describe a stale interval.
- `src/_astro/src/components/game/day-recap-dialog.tsx:23-51` repeats the same lines and adds suggestions; it is not the full morning view the engine returns on a new day.
- The engine's `ObservationDelta` (`src/farmbench/engine/observe.ts:2911-2949`) with `financeDelta`, `changes`, `workOrderCountDelta`, `noticeCountDelta` and `noticesDroppedDelta` is reachable only through `get_observation` with `mode: 'delta'` (`dispatcher-transcript.ts:49-97`); no dashboard component consumes it.
- No UI shows before/after amounts, added or removed ids, or a reconcile check.
- `src/_astro/src/api/types.ts` does not type the observation or the delta; `TurnContext.observation` is `unknown` (`protocol.ts:1194`).
- Manual has no "compare with previous read" toggle even though the session already keeps the last projected observation (`dispatcher-transcript.ts:44-46`).
- The AI job view has no per-delta accounting or reconciliation flag.

## Proposed UX

- **"Since you last looked" card** on the farm desk, replacing "Since last turn": three expandable lines - "Notices +3 / Work orders -1 / Cash +$420" - each with a chevron, plus a "Debt -$0 · Net worth +$1,120" second row.
- **Delta detail:** added ids listed with a green-plus text marker, removed ids with a red-minus marker, and money as "before -> after (+/- amount)" with the farm's unit and tabular figures.
- **Reconcile view:** the summary on the left, the full observation on the right, mismatched fields highlighted; one button "Check against the full view" that proves or disproves every line.
- **Unknown handling:** a line whose one side is missing reads "unknown - not zero" with the before/after panel naming which side is absent.
- **No-change state:** "Nothing changed since your last look at evening, day 118." with the timestamp; the card clears rather than lingering.
- **New-day state:** the card folds into the morning view with a one-line "New day - full view" note, so yesterday's diff never poses as today's.
- **Cap disclosure:** when the notice list is capped, the count line says "3 from the full count; 2 listed here" and links to the inbox.
- **Primary flow:** return -> card -> scan three lines -> expand one -> reconcile -> jump to the notice or order -> act with the normal preview -> card updates -> dismiss or new day.
- **Manual:** a "compare with previous read" toggle beside the observation result and raw before/after panels with ids and amounts.
- **AI cockpit:** job view table of delta field, before, after, ids added/removed and a reconciled check.

## Data and server needs

- Surface the engine delta instead of recomputing it: expose `get_observation`'s `mode: 'delta'` result through a typed `TurnContext` field or a `desks.changes` projection.
- Type the delta: `{ fromTick, toTick, day, financeDelta?: { cashCents?, debtCents?, operatingLineCents?, navCents? }, workOrderCountDelta?, noticeCountDelta?, noticesDroppedDelta?, changes?: { notices?, workOrders?, alerts?, deadlines?: RecordChanges<{ id }> } }` (`observe.ts:2911-2949`, `4008-4110`).
- Keep the new-day rule in the engine: the UI must render the returned full observation, not diff a diff (`observe.ts:4012-4018`).
- Publish the notice cap and dropped count beside the count so the card can disclose it (`observe.ts:4092-4002`).
- Keep the last-look baseline: the session already holds `LAST_PROJECTED_OBSERVATION` (`dispatcher-transcript.ts:44-46`); a reloaded session needs a persisted baseline or a "first look" state.
- If undefined finance sides are possible, keep them absent in the payload so the UI can distinguish unknown from zero (`observe.ts:4020-4055`).
- Reuse `POST /api/sessions/:sessionId/preview` and `/turn` (`routes/sessions.ts:94-133`) when acting from a delta.
- The AI job view needs the delta fields in the job event stream, not scraped from logs.

## Accessibility

- The card is keyboard readable; each delta row expands with Enter and Space and keeps its expanded state.
- Additions and removals use plus/minus text, not colour alone.
- Money uses tabular figures, the farm's currency unit and an explicit sign; ids are mono and copyable.
- Reduced motion removes the count-up; the settled number appears directly (`global.css:216-226`).
- "Delta" is explained as "what changed" on first use, with a glossary link.
- An unreconciled count is announced politely, not assertively.

## Player mental model and learnability

- **Prerequisites:** the student understands that a summary of changes is not the same as the full farm.
- **Likely misconception:** "No delta means nothing happened." The timestamped no-change state and the new-day full view teach that the summary only covers since the last look.
- **First success:** expanding a cash delta and matching it to the journal entries that caused it.
- **Teaching order:** cash -> notices -> work orders -> reconcile -> no-change -> new day.
- **Safe practice:** practice exists only on the Manual session setup (`PlayScreen.tsx:136`, `400`); dismissing the card changes nothing, and the full view is always one tap away.

## Usability risks

- **A phantom delta drives an action** - prevention: every delta expands to its rows and the reconcile view proves the source; recovery: the mismatch is highlighted and reported.
- **A real change is suppressed** - prevention: counts derive from ids in the full observation, not array lengths; recovery: the reconcile view compares both and the full view shows the change.
- **A capped notice list hides an id behind the count** - prevention: the count line says it comes from the total while ids come from the visible slice; recovery: the notice inbox shows the cap.
- **Trust risk: an unknown value is displayed as zero** - prevention: "unknown - not zero" copy and no fabricated movement; recovery: the before/after panel shows which side is missing.

## Emotional experience and pacing

- **Before:** the returning-player question - what happened while I was away?
- **During:** quick, satisfying reconciliation of a short list.
- **After:** trust when the numbers line up; focused suspicion when they do not.
- **Peak and ending:** the peak is a clean reconcile on a busy night; the ending is dismissing the card into the full morning view. Remove the feeling of having to audit the game manually.

## Juice and feedback moments

- **Delta card appears** (level 1): the three lines settle in with their signs; reduced motion: instant; sound: none.
- **Reconcile succeeds** (level 2): the two columns align and mismatches clear with a check; reduced motion: static check; sound: soft tick, opt-in.
- **New day full view** (level 3): the card folds away and the morning desk opens; reduced motion: instant swap; sound: quiet chime, opt-in.

## Open questions

- Should the change card persist until dismissed, or expire at the next phase?
- How much detail belongs in the card before it becomes a second journal?
- Do students trust a delta more or less than the full view?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Notice and work-order count deltas match the added and removed ids in the change list.
- [ ] The finance delta equals the before and after fields exactly, including cash, debt and net worth.
- [ ] An undefined value on one side shows "unknown", never a fabricated zero movement.
- [ ] An unchanged observation yields no deltas and clears any old card, and a new day yields the full view.
- [ ] Every delta expands to the rows behind it and can be reconciled against the full observation.
- [ ] Acting from a delta uses the same preview and confirmation as acting from the full view.
- [ ] A capped notice list is disclosed beside its count.

## Core dependencies (out of scope)

- The delta computation, its field set and the notice/work-order count semantics are engine-owned.
- The notice cap and the full-count asymmetry are engine contract.
- Finance fields and settlement are engine outputs; the UI displays them and never recomputes a delta.
- The inbox cap in the session manager is server-owned; the UI can only disclose it.
- If the delta helper has no live caller outside tests, that is an engine wiring fix, not a UI feature - here it is wired into the tool path (`dispatcher-transcript.ts:97`) but never surfaced to the player.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/game/feedback.ts:39-73` derives the summary from counts and cash rather than ids, so it cannot distinguish a replaced record from a new one; `:44` clamps new messages with `Math.max(0, after - before)`, hiding a net-zero churn.
  - `src/_elysia/app/src/sessions/manager.ts:874-883` caps the inbox at 50 and pops the oldest, which is exactly the case where a count comparison lies.
  - `src/_astro/src/islands/GameScreen.tsx:220-230` never clears `farmDelta` when a later refresh changes nothing, so the card can describe a stale interval.
  - `src/_astro/src/components/game/day-recap-dialog.tsx:23-51` repeats the same lines and adds suggestions; it is not the full morning view the engine returns on a new day.
  - The engine's `ObservationDelta` (`src/farmbench/engine/observe.ts:2911-2949`) with `financeDelta`, `changes`, `workOrderCountDelta`, `noticeCountDelta` and `noticesDroppedDelta` is reachable only through `get_observation` with `mode: 'delta'` (`dispatcher-transcript.ts:49-97`); no dashboard component consumes it.
  - No UI shows before/after amounts, added or removed ids, or a reconcile check.
  - `src/_astro/src/api/types.ts` does not type the observation or the delta; `TurnContext.observation` is `unknown` (`protocol.ts:1194`).
  - Manual has no "compare with previous read" toggle even though the session already keeps the last projected observation (`dispatcher-transcript.ts:44-46`).
  - The AI job view has no per-delta accounting or reconciliation flag.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
