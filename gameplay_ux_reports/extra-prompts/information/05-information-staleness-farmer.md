# Information-staleness farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/05-information-staleness-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Expiry dates exist for advice reads and subscriptions, and the engine already emits pre-expiry alerts for advice, imagery and consultations, but the dashboard shows them as one-line alert text with no status ladder, no made date, no refresh action and no imagery surface at all.

## What the prompt asks for

- A made date and an expiry date on every advice and imagery record.
- A visible fresh → aging → expiring progression with a days-left countdown before a record becomes unusable.
- Each warning naming the action that refreshes or replaces the item.
- Prevention or a clear warning when acting on an expired record.
- A one-step refresh with a preview, then a reset date and a cleared warning.
- Honest states for a record with no expiry or no refresh tool.
- An expiring shelf with status filters, a record detail drawer, an imagery alert on the field card, and planned refreshes.
- Accessibility: status as word+icon+colour, dates as "made day 9, expires day 20", focus return, reduced-motion countdown, cost in the refresh label.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Made date + expiry on advice records | partial | partial | partial | Expiry is printed (`info-desk.tsx:675-679`); `ageDays` from `observe.ts:3481` is dropped |
| Made date + expiry on imagery records | no | no | no | Imagery is not rendered anywhere in `src/_astro`; expiry exists engine-side (`imagery.ts:87-109`) |
| Fresh/aging/expiring status ladder | no | no | no | No status chips in `info-desk.tsx`; only a subscriptions banner (`info-desk.tsx:587-611`) |
| Warning names the refresh action | partial | no | no | Alerts carry `enablingTool` (`info-state.ts:268-291`, `imagery.ts:349-380`) but the Alerts tab prints only `summaryOf` text (`journal-panel.tsx:363-379`) |
| Expired record warned or blocked | partial | partial | no | `get_advice` returns `STALE_ADVICE` (`info-advice.ts:290-301`); the UI shows no pre-use warning in the action dialog |
| One-step refresh | partial | partial | no | Re-buying advice via `get_advice` works; `order_imagery` is only in More Tools (no `action-catalog.ts` entry) |
| Honest no-expiry / no-tool state | partial | partial | no | "Expiry not published" text (`info-desk.tsx:626-627`, `677-678`) with no explanation |
| Filter by status | no | no | no | No shelf or filter exists |
| History of replaced records | no | no | no | `RecordsDialog` lists records without dates or history (`records-dialog.tsx:76-110`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend.

## Gaps

- No expiring shelf: `info-desk.tsx` has sections for sensors, subscriptions and advice reads but no status ladder, countdown or refresh chip.
- Advice age is published (`ageDays`, `expiresAt` at `observe.ts:3481-3502`) and ignored by `adviceSummaries` (`info-desk.tsx:121-167`).
- Imagery never reaches the UI: orders carry `validUntilDay`, `validUntilYearIndex` and `confidence` (`imagery.ts:70-81`), and `get_imagery_status` shapes `expiresAt`, `daysToExpiry`, `fresh` and `advice` (`imagery.ts:82-101`), but no desk or card reads them; only the alert text reaches `context.alerts` through `observe-views.ts:4404`.
- Alerts lose their structure: `AlertsTab` renders `summaryOf(alert)` (`journal-panel.tsx:363-379`), discarding `enablingTool`, `daysToExpiry`, `deadlineDay` and the advice/imagery ids that `adviceAlerts` and `imageryAlerts` publish.
- The subscription banner's renewal verb is wrong: `information['enablingTool']` is `get_advice` in the projection (`observe.ts:3523`), so `info-desk.tsx:607-609` says "Renew with get_advice".
- No refresh affordance on a record row, and no plan-queue chip for a refresh; the plan tray batches chores only (`plan-tray.tsx:33-47`).
- No filter and no history view; replaced advice reads are retained (last 16, `info-state.ts:230-236`) and imagery orders up to 12 (`imagery.ts:52`) but nothing browses them.
- Stale marking exists only in the Market desk's advice signal (`market-depth.tsx:517-519`), not in the Info desk.
- No glossary entry for expiry or staleness (`glossary.ts:19-423`).

## Proposed UX

- **Expiring shelf** at the top of the Info desk: one row per record with a status chip (Fresh, Aging, Expiring, Expired) as word+icon+colour, a days-left count, the record kind and a refresh chip naming the tool and cost. Five rows by default, filter chips for status.
- **Status ladder:** Fresh (> warning window), Aging (inside the window), Expiring (tomorrow or less), Expired (past the date). Derived only from the published `expiresAt`/`daysToExpiry`, never from a UI-computed expiry.
- **Record detail drawer**: content, made day, expiry day, one sentence ("this map is 9 days old and expires in 2"), the refresh button with its cost in the label, and a "keep a copy in history" note.
- **Imagery alert** on the field card: "This image is about to expire - refresh to keep the crop check accurate", with the refresh action inline and the product price stated.
- **Refresh preview**: what will be replaced, what it costs, and the expected new date labelled as expected; confirm runs the existing tool (`get_advice`, `order_imagery`).
- **Plan a refresh** adds a plan-queue chip carrying the record, the day and the worker, so a later shift understands the job.
- **Empty state:** "Nothing is expiring. Records appear here as soon as they are old enough to matter." **Unavailable state:** "This record has no expiry date, so it stays until you replace it."
- **Primary flow:** notice the aging badge → open the record → read made/expiry/days left → refresh or plan → preview cost and replacement → confirm → watch the chip return to Fresh and the field alert fold away.

## Data and server needs

- Advice: consume `ageDays` and `expiresAt` from `desks.information.adviceReads[]` (`observe.ts:3475-3502`); no new engine field.
- Imagery: project `orders[]` with `expiresAt`, `daysToExpiry`, `fresh` and `advice` from the same shapes `get_imagery_status` already returns (`imagery.ts:82-101`).
- Alerts: keep `enablingTool`, `daysToExpiry`, `deadlineDay` and the record id in the alert view model instead of flattening to a string (`journal-panel.tsx:363-379`).
- Refresh reuses `get_advice` and `order_imagery`; no new route is needed unless a shelf endpoint is preferred.
- History browsing needs a retained-records view; the data already exists in state (last 16 advice reads, 12 imagery orders).

## Accessibility

- Status is a word plus an icon plus a colour, never colour alone; the days-left count is text.
- Dates read as "made day 9, expires day 20" - never a raw timestamp for screen readers.
- The shelf and drawer are keyboard navigable, with focus returning to the row after a refresh.
- Reduced motion: the countdown does not tick; it updates once per day.
- The refresh button states its cost in the label when the cost is known; "expires" is explained once in a tooltip.

## Player mental model and learnability

- **Prerequisites:** the student knows information gets old and that an old map can mislead.
- **Likely misconception:** "If it is still on my desk, it is still true." The record card pairs every item with its date and status.
- **First success:** refreshing one expiring record and seeing the warning vanish.
- **Teaching order:** what a record is → when it was made → when it expires → what the warning looks like → how to refresh.
- **Safe practice:** Practice mode where records age faster and refreshes are free, so the whole cycle fits in one session.

## Usability risks

- **The warning arrives only after expiry** - prevention: the shelf shows Aging and Expiring states with a countdown; recovery: an expired record still offers a refresh and a pre-use warning.
- **The alert names no usable action** - prevention: every alert carries its refresh button or says why none exists; recovery: the record drawer links to the nearest valid tool.
- **A refresh is mistaken for a free undo** - prevention: the cost is in the button and the preview; recovery: history keeps the old record.
- **Trust risk: a fresh-looking image is assumed to be new** - prevention: the made date is always beside the image; recovery: the detail drawer shows the full date history.

## Emotional experience and pacing

- **Before:** mild housekeeping pressure, the feeling of a desk that needs tidying.
- **During:** a quick, competent decision - refresh now or plan it.
- **After:** relief when the warning clears and the field card looks current again.
- **Peak and ending:** the peak is catching an expiring map the day before a big decision; the ending is a shelf with no surprises. Remove the anxiety of not knowing which record is stale.

## Juice and feedback moments

- **Record goes expiring** (level 1): the status chip turns amber with the days-left number; reduced motion: same; sound: none.
- **Refresh completes** (level 2): the record flips to Fresh and the date resets with a small stamp; reduced motion: static stamp; sound: a soft paper turn, opt-in.
- **Imagery alert cleared** (level 2): the field banner folds away; reduced motion: it disappears; sound: none.

## Open questions

- How much lead time before expiry is helpful rather than nagging?
- Should an expired record block an action or only warn?
- Do students read a countdown better than a date pair?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every advice and imagery record shows its made date and expiry date.
- [ ] A pre-expiry warning names the refresh action, and the action works.
- [ ] Using an expired record is warned about or blocked, never silent.
- [ ] A record without an expiry or refresh tool shows an honest state.

## Core dependencies (out of scope)

- Expiry arithmetic and the refresh tools are engine-owned; the UI displays the dates the engine publishes and never computes its own expiry.
- Imagery alerts come from the engine's imagery system (`imagery.ts:349-380`); the UI presents them and links to the refresh action it is given.
- A refresh that needs a hand or drone work order is not modelled: `order_imagery` charges cash and creates the order instantly (`imagery.ts:142-243`), so worker assignment needs engine support.
- Any record the engine does not date keeps an honest "no expiry" state instead of a UI guess.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - No expiring shelf: `info-desk.tsx` has sections for sensors, subscriptions and advice reads but no status ladder, countdown or refresh chip.
  - Advice age is published (`ageDays`, `expiresAt` at `observe.ts:3481-3502`) and ignored by `adviceSummaries` (`info-desk.tsx:121-167`).
  - Imagery never reaches the UI: orders carry `validUntilDay`, `validUntilYearIndex` and `confidence` (`imagery.ts:70-81`), and `get_imagery_status` shapes `expiresAt`, `daysToExpiry`, `fresh` and `advice` (`imagery.ts:82-101`), but no desk or card reads them; only the alert text reaches `context.alerts` through `observe-views.ts:4404`.
  - Alerts lose their structure: `AlertsTab` renders `summaryOf(alert)` (`journal-panel.tsx:363-379`), discarding `enablingTool`, `daysToExpiry`, `deadlineDay` and the advice/imagery ids that `adviceAlerts` and `imageryAlerts` publish.
  - The subscription banner's renewal verb is wrong: `information['enablingTool']` is `get_advice` in the projection (`observe.ts:3523`), so `info-desk.tsx:607-609` says "Renew with get_advice".
  - No refresh affordance on a record row, and no plan-queue chip for a refresh; the plan tray batches chores only (`plan-tray.tsx:33-47`).
  - No filter and no history view; replaced advice reads are retained (last 16, `info-state.ts:230-236`) and imagery orders up to 12 (`imagery.ts:52`) but nothing browses them.
  - Stale marking exists only in the Market desk's advice signal (`market-depth.tsx:517-519`), not in the Info desk.
  - No glossary entry for expiry or staleness (`glossary.ts:19-423`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
