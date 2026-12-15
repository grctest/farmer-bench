# Observation delta integrity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/11-observation-delta-integrity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a "Since last turn" card and the day recap already summarize cash, notices, alerts and deadlines, and the engine has a real delta observation with id-level changes, but the card expands to nothing, reconciles against nothing, never shows before/after debt or net worth, and the engine's delta mode is not reachable from the dashboard.

## What the prompt asks for

- A delta appears only when a notice, work order or cash figure actually moved.
- Notice and work-order deltas match the added and removed ids in the visible change list.
- The finance delta equals the before and after fields exactly - cash, debt and net worth.
- An undefined value on one side never fabricates a delta.
- An unchanged view yields no deltas, and a new day yields the full view instead of a stale diff.
- Every delta expands to the rows behind it and can be reconciled against the full observation.
- The change card is three lines - notices, work orders, cash - each with an expand affordance.
- Added ids read as green-plus text and removed ids as red-minus text, with before/after amounts for money.
- A reconcile view shows the summary beside the full observation with mismatches highlighted.
- The no-change state is timestamped; the new-day state replaces the card with a one-line note; a fresh run says there is no previous look.
- Acting from a delta uses the same preview and confirmation as the full view.
- A capped notice list behind a count is disclosed.
- An unreconciled count shows "not reconciled" rather than a confident number.
- The receipt from a delta action reconciles with the updated card, and a disagreement is marked "not reconciled".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Report real changes only | yes | partial | no | `computeFarmDelta` compares before/after snapshots and only sets `changed` when something moved (`feedback.ts:48-74`); the card renders only when `delta.changed` (`GameScreen.tsx:264-265,941-959`); the engine delta does the same per record (`observe.ts:4744-4829`) |
| Notice and work-order counts match ids | partial | partial | no | Notices are shown as a count only in the card (`feedback.ts:88-92`); the Journal's Notices tab reconciles total, visible and dropped (`journal-panel.tsx:671-726`) but is a separate surface; work-order changes are not in `FarmDelta` at all |
| Finance delta equals before/after | partial | partial | no | Only cash is compared (`feedback.ts:53`); debt and net worth are displayed but never diffed (`farm-summary.tsx:229-234`); the engine's delta covers cash, debt, operating line and NAV (`observe.ts:4757-4781`) |
| Undefined never fabricates a delta | partial | partial | no | The engine only diffs NAV when both sides are numbers (`observe.ts:4776-4780`); the client delta has no "unknown" state to display |
| No-change and new-day handling | partial | partial | no | No delta is shown when nothing changed, but there is no timestamped no-change state; a day change opens the recap modal (`GameScreen.tsx:266-268`) rather than replacing the card with the full view |
| Expand to rows and reconcile | no | no | no | The card is a description line plus Dismiss (`GameScreen.tsx:941-959`); no ids, no before/after, no reconcile view |
| Three-line change card | partial | no | no | One sentence joins cash/messages/alerts/deadlines (`GameScreen.tsx:947`, `feedback.ts:76-114`); no per-line expand |
| Plus/minus id detail | no | no | no | No added/removed id list is rendered anywhere in the client |
| Reconcile view | no | no | no | Nothing shows the summary beside the full observation |
| No-change / new-day / empty states | no | no | no | No timestamped no-change, no "New day - full view" note, no first-look state |
| Act from a delta with the same preview | partial | partial | no | Alerts and deadlines in the card can only be read; the journal and Farm desk open tools with the normal preview (`farm-desk.tsx:531-545`), but not from the delta card |
| Cap disclosure | partial | partial | no | The client card never touches notices; the Journal Notices tab discloses the engine cap and total (`journal-panel.tsx:673-685`) |
| Receipt reconciles with the card | no | no | no | Receipts exist (`journal-panel.tsx:194-252`) but no comparison with the card is shown |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `src/_astro/src/game/feedback.ts:13-21` has no debt, NAV, work-order or id fields, so the card cannot reconcile finance or work orders even in principle.
- `src/_astro/src/islands/GameScreen.tsx:941-959` is a single sentence with a Dismiss; there is no expansion, no id list and no link to the full observation.
- `src/_astro/src/components/game/day-recap-dialog.tsx:248-337` repeats the sentence and the Night close, with no reconcile and no "New day - full view" framing.
- `src/_astro/src/components/game/day-clock.tsx:84-120` boundary receipt is closer in spirit (cash, alerts, deadlines) but still count-only and never reconciles.
- `src/farmbench/engine/observe.ts:4744-4829` already returns per-record `recordChanges` with `added`, `changed` and `removedIds` (`observe-alerts.ts:2828-2860`), but the client delta is a separate, poorer computation in `feedback.ts`.
- `src/farmbench/runner/dispatcher-transcript.ts:45-98` exposes `get_observation` `mode: 'delta'`, but `get_observation` declares no `mode` input (`tools/registry/observe.ts:315-359`), and no dashboard screen requests it.
- A notice count can come from the engine total while the visible list is capped, and the card does not say so.

## Proposed UX

- **"Since you last looked" card** replaces "Since last turn": three lines - "Notices +3", "Work orders -1", "Cash +$420" - each a button with a disclosure chevron and a sign in text, not colour.
- **Expanded line:** added ids in "plus" text and removed ids in "minus" text, each row a button that opens the notice or work order; money shows before -> after for cash, debt and net worth, with the currency unit and an explicit sign.
- **Reconcile view:** a two-column sheet, summary on the left and the full observation on the right, mismatched fields highlighted and stamped "not reconciled" with a report action.
- **No-change state:** "Nothing changed since your last look at day 128, evening." with the timestamp; dismiss collapses it and it returns on the next real movement.
- **New-day state:** at a day boundary the card is replaced, not appended, by the morning view with a one-line "New day - full view" note; the previous summary stays reachable from the journal timeline.
- **First-look state:** "No previous look yet. This is your first full view."
- **Unknown values:** "Debt: unknown - not zero" when one side is undefined, never a fabricated movement.
- **Capped notices:** the count line says it comes from the engine total while ids come from the visible slice, and links to the inbox cap.
- **Acting from a delta** opens the same preview as the full view; the delta saves navigation only. The receipt that follows is compared with the updated card and a mismatch is marked, not shown as balanced.
- **Primary flow:** return to the farm -> scan three lines -> expand one -> jump to the item or reconcile -> act -> the card re-reads the movement -> dismiss into the full view.
- **Manual:** an observation form with "compare with previous read", raw before/after panels, and a picker of any earlier observation from the run.
- **AI cockpit:** a table of each delta field, before/after, ids added/removed, and a reconciled yes/no with the reason.

## Data and server needs

- Project the engine's `ObservationDelta` (`observe.ts:3490-3518`) into `TurnContext` or the turn result instead of recomputing a weaker delta in `feedback.ts`.
- Publish per-field finance before/after (cash, debt, operating line, NAV) with explicit nullability so the UI can say "unknown".
- Publish `added`, `changed` and `removedIds` per record family, plus the notice cap and total.
- Declare `mode` in `get_observation`'s input schema (`tools/registry/observe.ts:315-359`) so the delta mode is a documented contract.
- Keep the baseline per session on the server (it is already a `WeakMap`, `dispatcher-transcript.ts:46`) and return the baseline timestamp for the no-change state.
- Return a day-boundary flag so the client replaces the card instead of stacking a diff.

## Accessibility

- The card is keyboard readable; each delta row expands with Enter and Space, and the expanded region is associated by `aria-expanded`/`aria-controls`.
- Additions and removals use plus/minus text, not colour alone.
- Money uses tabular figures, the farm's currency unit and an explicit sign; a before/after pair reads "Cash $12,400 -> $12,820 (+$420)".
- Reduced motion removes any count-up; the settled number appears directly.
- "Delta" is explained as "what changed" on first use.
- At 360 px the card and reconcile view stack (summary above full view) with no horizontal overflow, and each delta row keeps a 44 px target.
- With the reconcile view open, axe should be clean and a row's accessible name should read "Notices, up 3", matching its visible text plus sign.

## Player mental model and learnability

- **Prerequisites:** the player understands that a summary of changes is not the same as the full farm.
- **Likely misconception:** "No delta means nothing happened." The timestamped no-change state and the new-day full view teach that the summary only covers since the last look.
- **First success:** expanding a cash delta and matching it to the journal entries that caused it.
- **Teaching order:** cash -> notices -> work orders -> reconcile -> no-change -> new day.
- **Safe practice:** practice mode; dismissing the card changes nothing and the full view is one tap away.

## Usability risks

- **A phantom delta drives an action** - prevention: every delta expands to its rows and the reconcile view proves the source; recovery: the mismatch is highlighted and reported.
- **A real change is suppressed** - prevention: counts derive from the full observation and the reconcile compares both; recovery: the full view shows the change.
- **A capped notice list hides an id behind the count** - prevention: the count line says it comes from the total while ids come from the visible slice; recovery: the inbox cap is shown.
- **Trust risk: an unknown value is displayed as zero** - prevention: "unknown - not zero" copy and no fabricated movement; recovery: the before/after panel shows which side is missing.
- **The new-day full view looks like another delta** - prevention: the card is replaced, not appended, and carries the "New day - full view" note; recovery: the previous summary stays in the journal timeline.
- **A receipt disagrees with the card** - prevention: the card re-reads after the action; recovery: the disagreement is stamped "not reconciled", never shown as balanced.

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
- [ ] The finance delta equals the before and after finance fields exactly, including cash, debt and net worth.
- [ ] An undefined value on one side shows "unknown", never a fabricated zero movement.
- [ ] An unchanged observation yields no deltas, and a new day yields the full view.
- [ ] Every delta expands to the rows behind it and can be reconciled against the full observation.
- [ ] Acting from a delta uses the same preview and confirmation as acting from the full view.
- [ ] The change card is replaced by the full morning view at a day boundary, never stacked as another diff.
- [ ] Each delta row is a button over a real id and expands with Enter; no id is typed by the player.
- [ ] Acting from a delta shows the same preview and receipt as the full view, and the receipt reconciles with the updated card.
- [ ] At 360 px the card and reconcile view have no horizontal overflow and rows keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the reconcile view open; up/down signs are text, not colour alone.

## Core dependencies (out of scope)

- The delta computation, its field set and the notice/work-order count semantics are engine-owned.
- The notice cap and the full-count asymmetry are engine contract.
- Finance fields and settlement are engine outputs; the UI displays them and never recomputes a delta.
- If the delta helper has no live caller outside tests, that is an engine wiring fix, not a UI feature.
