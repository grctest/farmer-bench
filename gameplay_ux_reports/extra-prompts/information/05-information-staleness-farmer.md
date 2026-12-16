# Information-staleness farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/05-information-staleness-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Advice, sensors and subscriptions show expiry and days left, and pre-expiry advice alerts fire in the journal's Alerts tab, but there is no expiring shelf, no status filter, no inline refresh action, and imagery has no player surface at all.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/05-information-staleness-farmer.e2e.ts` · 8 expected · 4 unexpected · 0 flaky · 117 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every advice and imagery record shows its made date and expiry date | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).locator('[data-slot="card"]').filter({ hasText: 'Advice inbox' }).first().getByText('Advice reads') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).locator('[data-slot="card"]').filter({ hasText: 'Advice inbox'… (artifact: ux_playwright/.campaign/artifacts/chunk-029/extra-prompts-information--422e8--made-date-and-expiry-date-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-029/extra-prompts-information--422e8--made-date-and-expiry-date-/error-context.md) |
| A pre-expiry warning names the refresh action, and the action works | gap holds | gap: the 2-day advice alert lives only in the global Alerts tab as text naming the raw tool get_advice; the advice row itself carries no refresh action and the alert offers none - and ST-01 shows the imagery alert can name order_imagery while the 12-order cap makes it permanently un-callable [assertion: Error: expect(locator).toBeVisible() failed] |
| Using an expired record is warned about or blocked, never silent | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') resolved to 3 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-029/extra-prompts-information--9c88c-ut-or-blocked-never-silent-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-029/extra-prompts-information--9c88c-ut-or-blocked-never-silent-/error-context.md) |
| A record without an expiry or refresh tool shows an honest state | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') resolved to 3 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-029/extra-prompts-information--917fe-tool-shows-an-honest-state-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-029/extra-prompts-information--917fe-tool-shows-an-honest-state-/error-context.md) |
| No record id, tool name or raw timestamp appears on the shelf or in the drawer; records… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Information records') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Information records') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-029/extra-prompts-information--93574--made-day-9-expires-day-20-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-029/extra-prompts-information--93574--made-day-9-expires-day-20-/error-context.md) |
| The planned-refresh day is bounded and defaulted, the cost is unit-labelled, and the… | gap holds | gap: there is no "Plan a refresh" control, so no bounded day picker, no refresh cost and no replaced/kept preview [assertion: Error: expect(locator).toBeVisible() failed] |
| The refresh receipt shows made and expiry before -> after, and the status chip returns… | gap holds | gap: no refresh can be run, so there is no before -> after receipt and no Fresh status chip to return to [assertion: Error: expect(locator).toBeVisible() failed] |
| An expired record still offers a refresh and warns before use, and history keeps the… | gap holds | gap: an expired record has no refresh offer and no history of replaced copies; the advice row only carries a destructive age badge [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the shelf and drawer have no horizontal overflow, targets are 44 px, and axe… | gap holds | gap: Farm office buttons are 26-32 px tall, below the 44 px target, and no record detail drawer opens from the shelf [assertion: Error: every target is at least 44 px tall] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Every advice and imagery record shows its made date and expiry date` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).locator('[data-slot="card"]').filter({ hasText: 'Advice inbox' }).first().getByText('Advice reads') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).locator('[data-slot="card"]').filter({ hasText: 'Advice inbox'….
- **New truth** - `Using an expired record is warned about or blocked, never silent` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') resolved to 3 elements:.
- **New truth** - `A record without an expiry or refresh tool shows an honest state` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') resolved to 3 elements:.
- **New truth** - `No record id, tool name or raw timestamp appears on the shelf or in the drawer; records…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Information records') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Information records') resolved to 2 elements:.



### Notes

- Strict-mode ambiguity on `getByText('Advice reads')` in 3 tests: `Using an expired record is warned about or blocked, never silent` and `A record without an expiry or refresh tool shows an honest state` each resolve to 3 elements in the Farm office dialog (heading, "No active advice reads. Ask a source for advice t…" empty state, flags note mentioning "advice reads"), while `Every advice and imagery record shows its made date and expiry date` resolves to 2 elements inside the "Advice inbox" card (heading and empty state).
- Strict-mode ambiguity in `No record id, tool name or raw timestamp…`: `getByRole('dialog', { name: 'Farm office' }).getByText('Information records')` resolved to 2 elements - the "Information records" card title and the "No information records match." empty state.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Every advice and imagery record shows when it was made and when it expires.
- A record moves from fresh to aging to expiring before it becomes unusable, with a visible countdown.
- Each warning names the action that refreshes or replaces the item.
- Acting on an expired record is prevented or clearly warned, never silent.
- After a refresh the record's date resets and the warning clears.
- A record with no expiry or no refresh tool says so instead of pretending.
- An expiring shelf with a Fresh/Aging/Expiring/Expired filter, a record drawer with a plain sentence, an imagery alert on the field card, and a refresh preview with cost and history.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Made and expiry dates on advice records | partial | partial | no | Age and expiry on advice rows `info-desk.tsx:1845-1858`, `1878-1882` |
| Made and expiry dates on imagery records | no | no | no | No imagery projection in `src/_astro` or `_elysia` |
| Fresh / aging / expiring states with countdown | partial | no | no | Days left for sensors/subscriptions `info-desk.tsx:1484-1492`, `1661-1668`; advice only turns red after expiry |
| Pre-expiry warning that names the refresh action | partial | no | no | `adviceAlerts` at 2 days (`info-state.ts:255, 268-297`) appears in the Alerts tab with `get_advice` named |
| Refresh action inline and working | partial | partial | no | `get_advice` is a quick action; no inline refresh from the record |
| Expired record warned or blocked before use | yes | yes | partial | Held codes `STALE_ADVICE`, `ADVICE_EXPIRED` (`outcome-banner.tsx:30-70`; `language.ts:47, 171`) |
| Refresh closes the loop (date resets, warning clears) | partial | partial | no | A new read appears; nothing marks the old one refreshed |
| Honest "no expiry" / "no refresh tool" state | partial | partial | no | "Expiry not published" (`info-desk.tsx:1880-1881`; `field-desk.tsx:1632-1633`) |
| Expiring shelf with status filter | no | no | no | No shelf or filter exists |
| Record drawer with "made day 9, expires day 20" | partial | no | no | Generic record fields only (`info-desk.tsx:1341-1416`) |
| Imagery alert on the field card | no | no | no | Engine `imagery.ts` is not projected |
| Refresh preview (replaced, kept, cost) | partial | partial | no | The generic action preview shows raw receipt rows (`outcome-banner.tsx:595-608`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown, or the path is incomplete; no = nothing in the frontend.

## Gaps

- There is no expiring shelf and no Fresh/Aging/Expiring/Expired filter anywhere. Expiry is scattered: advice chips (`info-desk.tsx:1845-1858`), sensor life left (`info-desk.tsx:1484-1492`; `field-desk.tsx:1621-1635`), subscription days left (`info-desk.tsx:1661-1684`).
- The advice row only changes colour once already expired (`info-desk.tsx:1845-1858`); the pre-expiry warning lives in the global Alerts tab, not on the tip. The alert text names `sourceId/topic` and the raw tool `get_advice` (`observe-alerts.ts:3046-3078`), and `ADVICE_FRESHNESS_WARNING_DAYS` is 2 (`info-state.ts:255`).
- The warning names a tool but offers no inline refresh chip; the player must find the Request advice quick action and re-enter the source and topic (`action-fields.ts:740-747`).
- Imagery has no player surface: the engine defines products, cost, noise, validity and prescriptions (`imagery.ts:29-56`), but nothing in `src/_astro` or `src/_elysia` projects orders or alerts. The only frontend mention is a regex (`water-plan.ts:841`).
- No refresh preview exists beyond the generic dry run: the player cannot see what will be replaced, that the old copy stays in history, or the expected new date before committing.
- The record detail is a generic key/value list (`info-desk.tsx:1341-1416`) plus regex hints (`info-desk.tsx:99-115`); it never says "this map is 9 days old and expires in 2".
- There is no plan-a-refresh chip: the plan tray queues tool calls (`plan-tray.tsx`), not dated record reminders.
- Nothing marks a record as refreshed: a new read simply appears beside the old one, and there is no history affordance for the old copy.
- The wildlife reading is the only place with an explicit stale chip (`field-desk.tsx:1530-1560`; `crop-plan.ts:327-333`), and a suggestion already fires for it (`suggestions.ts:265-274`) - a good pattern the other records do not share.
- The no-expiry state is a plain "expiry not published" string, not a distinct labelled state; it can be confused with a missing value (`field-desk.tsx:1628-1634`).
- There is no "refresh is a paid action" label on the record; the fee is only visible inside the action preview.

## Proposed UX

- **Expiring shelf** at the top of the Info desk Inbox tab: one row per dated record (advice, sensor, subscription, and later imagery) with a status chip (Fresh, Aging, Expiring, Expired), a days-left count and the named refresh verb. A segmented filter with counts (Fresh / Aging / Expiring / Expired) narrows it.
- **Status rules:** Fresh beyond the warning window; Aging inside it; Expiring at one day; Expired after the date. The chip is a word plus an icon plus a colour, and the countdown is text ("expires in 2 days").
- **Record drawer:** the content, made day, expiry day, the plain sentence "this read is 9 days old and expires in 2", the refresh button with its cost in the label when known, and "history" for the replaced copy.
- **Refresh advice:** reopen the Request advice dialog prefilled with the record's source and topic; the deal block shows the fee or waiver, owner hours and the expected new expiry (labelled expected). For a sensor, open the Replace sensor dialog; for a subscription, the renew dialog.
- **Imagery alert (once projected):** a field-card banner "This image is about to expire - refresh to keep the crop check accurate" with the refresh action inline.
- **No-tool state:** "This record has no refresh tool. It stays until you replace it" with the nearest valid action; **no-expiry state:** its own word, "no expiry", never a red Expired chip or a 0-day countdown.
- **After refresh:** the status chip returns to Fresh, the old record moves to history, and a journal line reads "Refreshed field 4 imagery on day 18; the previous image is in history".
- **Primary flow:** notice the aging badge → open the record → read made/expiry/days left → refresh (preview) → confirm → watch the date reset and the warning clear.

## Data and server needs

- Project imagery orders and alerts (`imagery.ts` has products, validity and prescriptions) into the session observation and a desk slice; add imagery tools to the action list.
- Project `adviceAlerts` into `desks.information` with the read id, days to expiry and a refresh verb, so the shelf can be built without parsing global alert text.
- Publish a `refreshedFrom` or history link on a new read so the drawer can show the old copy.
- Publish a distinct `noExpiry` state rather than an absent field, or keep the UI's explicit "no expiry" copy tied to an absent date.
- The refresh day picker, if kept, needs the record's expiry window from the projection.
- No new Elysia route is needed if `desks.information` grows; otherwise a read-only `GET /sessions/:id/information/expiring`.

## Accessibility

- Status is a word plus an icon plus a colour, never colour alone; the days-left count is text.
- Dates read as "made day 9, expires day 20", never a raw timestamp.
- The shelf and drawer are keyboard navigable, with focus returning to the row after a refresh.
- Reduced motion: the countdown does not tick; it updates once per day.
- The refresh button states its cost in the label when the cost is known.
- "Expires" is explained once as "after this day the record may be wrong and the game will warn you".
- At 360 px shelf rows wrap (status chip, days left, Refresh) with no horizontal overflow; Refresh and Plan are 44 px targets; axe must be clean with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student knows information gets old and that an old map can mislead.
- **Likely misconception:** "If it is still on my desk, it is still true." The record card pairs every item with its date and status.
- **First success:** refreshing one expiring record and seeing the warning vanish.
- **Teaching order:** what a record is → when it was made → when it expires → what the warning looks like → how to refresh.
- **Safe practice:** Practice mode where records age faster and refreshes are free, so the whole cycle fits in one session.

## Usability risks

- **The warning arrives only after expiry** - prevention: the shelf shows Aging and Expiring states with a countdown; recovery: an expired record still offers a refresh and a warning before use.
- **The alert names no usable action** - prevention: every alert carries its refresh button or says why none exists; recovery: the record drawer links to the nearest valid tool.
- **A refresh is mistaken for a free undo** - prevention: the cost is in the button and the preview; recovery: history keeps the old record.
- **Trust risk: a fresh-looking image is assumed to be new** - prevention: the made date is always beside the image; recovery: the detail drawer shows the full date history.
- **Refresh is disabled with no reason** - prevention: an unaffordable or tool-less refresh stays on the card with "no cash" or "no refresh tool" and the next best action; recovery: the drawer links to the nearest valid tool.
- **A missing expiry date is read as expired** - prevention: "no expiry" is its own word, never a red Expired chip or a 0-day countdown; recovery: the card explains it stays until replaced.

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
- [ ] Every advice and imagery record shows its made date and expiry date - or an honest "no expiry".
- [ ] A pre-expiry warning names the refresh action, and the action works.
- [ ] Using an expired record is warned about or blocked, never silent.
- [ ] A record without an expiry or refresh tool shows an honest state.
- [ ] No record id, tool name or raw timestamp appears on the shelf or in the drawer; records open by name and dates read as "made day 9, expires day 20".
- [ ] The planned-refresh day is bounded and defaulted, the cost is unit-labelled, and the preview shows what is replaced and kept before commitment.
- [ ] The refresh receipt shows made and expiry before → after, and the status chip returns to Fresh.
- [ ] An expired record still offers a refresh and warns before use, and history keeps the old copy.
- [ ] At 360 px the shelf and drawer have no horizontal overflow, targets are 44 px, and axe is clean with the drawer open.

## Core dependencies (out of scope)

- Expiry arithmetic and the refresh tools are engine-owned; the UI displays the dates the engine publishes and never computes its own expiry.
- Imagery alerts come from the engine's imagery system; the UI presents them and links to the refresh action it is given.
- Any record the engine does not date keeps an honest "no expiry" state instead of a UI guess.
- Imagery orders, validity, prescriptions and their tools are not exposed to the dashboard yet; the imagery half of this prompt needs that projection before any UI can be honest.
