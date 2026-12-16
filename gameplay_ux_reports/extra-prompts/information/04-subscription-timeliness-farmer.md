# Subscription-timeliness farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/04-subscription-timeliness-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Info desk's Sources tab lists subscription plans and owned terms with expiry, days left and a lag-reduction chip, plus an expiring warning, but there is no delivery timeline, no reading receipt, no cancel or visit action, and no way to compare a paid read with the free one.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/04-subscription-timeliness-farmer.e2e.ts` · 11 expected · 1 unexpected · 0 flaky · 177 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every delivered reading shows its source, confidence, age and lag | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') resolved to 3 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-029/extra-prompts-information--66bed-rce-confidence-age-and-lag-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-029/extra-prompts-information--66bed-rce-confidence-age-and-lag-/error-context.md) |
| The subscription and visit fees appear as real cash debits in the balance sheet | gap holds | gap: the subscription and visit debits are real ledger entries (payCash, info-economy.ts:515-519; info-advice.ts:627-646), but finance-desk.tsx has no subscription or visit rows, so they are folded into a vague total instead of itemised [assertion: Error: expect(locator).toBeVisible() failed] |
| A subscribed reading that does not change the value is labelled as unchanged, not… | gap holds | gap: no reading is ever compared with the free read, so nothing can be labelled "unchanged from the free read" [assertion: Error: expect(locator).toBeVisible() failed] |
| Cancelling a plan is a plain action with the final charge visible | gap holds | gap: the subscription shelf offers only Subscribe - there is no Manage/Cancel control and no final-charge line [assertion: Error: expect(locator).toBeVisible() failed] |
| No plan id, report id or raw tool name appears on the shelf, timeline or receipt; plans… | gap holds | gap: the "Your subscriptions" rows print the raw subscription id in monospace (info-desk.tsx:1660) and there is no delivery timeline or receipt where plans are picked by card; SUB-01/SUB-02 show the read metadata is not yet exact either [assertion: Error: expect(locator).toHaveCount(expected) failed] |
| The visit count is bounded and defaulted, the fee is display-only with a currency unit,… | gap holds | gap: the shelf shows a price with a currency unit, but there is no visit-count input and no preview block with cash after and the first delivery day [assertion: Error: expect(locator).toBeVisible() failed] |
| A late delivery is badged with the promised and actual day, and the fee is still shown… | gap holds | gap: no delivery is tracked against a promised day, so a late badge with promised and actual day cannot exist [assertion: Error: expect(locator).toBeVisible() failed] |
| A plan with no published lag shows an honest date-only state instead of "0 days" | gap holds | gap: a plan without a published lag prints nothing (or "term not published") - the honest "does not publish a lag, delivery shown as a date" state does not exist [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the timeline and dialogs have no horizontal overflow, targets are 44 px, and… | gap holds | gap: Farm office buttons are 26-32 px tall, below the 44 px target, and there is no delivery timeline or subscribe dialog to open [assertion: Error: every target is at least 44 px tall] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Every delivered reading shows its source, confidence, age and lag` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads') resolved to 3 elements:.



### Notes

- Strict-mode ambiguity in 1 test: `getByRole('dialog', { name: 'Farm office' }).getByText('Advice reads')` resolved to 3 elements - the "Advice reads" heading, the "No active advice reads. Ask a source for advice t…" empty state, and the flags note "Flags that could apply to a field: none published. No knowledge flag changes these bands today: flags tighten the published error band of advice reads only." - both paragraphs match on "advice reads" mid-sentence.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Each subscription card states its delivery rhythm, lag in days, visit cost and the fidelity it claims.
- Subscribing and each visit are real cash debits, shown before they happen.
- A delivered report shows its source, confidence, age and the day it was produced.
- Lag before and after subscribing is comparable, in days, not adjectives.
- A fresher, tighter reading can be used in a real work order or sale.
- Cancelling is a plain action with no hidden fee, showing the last delivery day.
- A delivery timeline, a reading receipt, an itemised cash line, late-delivery badges and an honest "unchanged" label.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plan cards with cost, term and fidelity | partial | partial | no | `info-desk.tsx:1556-1617`; `sensor-plan.ts:200-242` |
| Subscribe with the fee and first delivery previewed | partial | partial | no | `info-economy.ts:468-580`; no `subscribe` deal line in `action-summary.ts` |
| Owned subscriptions with expiry and days left | yes | partial | no | `info-desk.tsx:1619-1687`; `sensor-plan.ts:287-342` |
| Lag shown in days and lag reduction | partial | partial | no | `info-desk.tsx:1669-1674`; no before/after comparison |
| Delivery timeline (produced vs delivered) | no | no | no | Nothing in the frontend or projection |
| Reading receipt with source, confidence, age | partial | partial | no | Advice reads `info-desk.tsx:1828-1882`; no subscription-to-read join |
| Paid reading labelled unchanged versus free | no | no | no | No comparison exists |
| Pay a visit (on-demand report) | no | no | no | No visit tool or action in `info-economy.ts` |
| Cancel a plan | no | no | no | No cancel tool in the registry |
| Itemised subscription cash line | no | no | no | `finance-desk.tsx` has no subscription rows |
| Late-delivery badge | no | no | no | No promised-versus-actual delivery data |
| Empty / unavailable states | yes | no | no | `info-desk.tsx:1551-1554`, `1620-1624`, `1657-1659` |

Legend: yes = a designed surface exists; partial = raw or partial data is shown, or the path is incomplete; no = nothing in the frontend.

## Gaps

- The subscription shelf lives on the Info desk's Sources tab (`info-desk.tsx:1549-1687`), not the Records desk the prompt names, and there is no delivery timeline or reading receipt anywhere.
- Plan cards show cost, a 0-day term as "term not published" and the combined noise multiplier (`info-desk.tsx:1573-1589`), but no delivery rhythm and no per-plan lag. `lagDays` is a source term (`adviceSources` at `observe.ts:4179-4188`), not a plan term, so "the lag the plan promises" cannot be shown per plan.
- The owned row shows term, expiry, days left and a `−N day lag` chip (`info-desk.tsx:1649-1684`), but there is no "before → after subscribing" comparison and no free-read baseline.
- Subscribe is a generic tool action with no deal block: `action-summary.ts:470-487` has no `subscribe` case, so the fee and expiry appear only after Review as raw receipt rows (`outcome-banner.tsx:595-608`) or after commit (`action-dialog.tsx:924-934`).
- `subscriptionId` options come from owned subscription records (`entity-options.ts:481` and `423-432`), so a player with no subscriptions gets a free-text field instead of the plan catalogue.
- There is no cancel tool (`info-economy.ts` has `subscribe` and `get_subscriptions` only), so the prompt's "cancel without punishment" and the "final charge visible" receipt cannot be met.
- There is no per-visit fee action and no delivery record; `activeSubscriptions` publishes term and covered sources only (`info-economy.ts:591-622`).
- The expiring warning uses a UI-only 14-day threshold (`info-desk.tsx:1155-1157`) and a `role="status"` box; it is useful but not tied to a published warning window.
- The balance sheet has no subscription or visit line (`finance-desk.tsx`), so the prompt's "never folded into a vague total" is unmet.
- No "this reading is unchanged from the free one" state and no late-delivery badge, because no produced-versus-delivered or promised-versus-actual data is projected.
- The empty state "No subscriptions on record..." (`info-desk.tsx:1620-1624`) is good, but the "no published lag" state does not exist for plans.

## Proposed UX

- **Subscription shelf** (keep it on the Info desk, one card per plan): name, rhythm ("daily report · 7-day term"), lag chip ("2 days behind the field"), visit fee, and a fidelity line ("noise ×0.8 - tighter, not truer"). An "active" badge and the expiry date sit on the owned plan.
- **Delivery timeline** under the shelf: one row per delivery with produced day, delivered day, the gap drawn as a span and a text line "produced day 10, delivered day 12, 2 days late". Late rows get an honest "late" badge with the promised and actual day; unchanged rows say "same as the free read".
- **Reading receipt** (the existing Sheet): value with unit, source, confidence band, age, lag and "what you paid for this" (fee plus visit, or "covered by your plan").
- **Subscribe dialog:** plan select (each option: name, rhythm, lag, visit fee, fidelity), an auto-renew switch that is off by default, and a deal block above Review: "Fee $40.00 · Cash after $960.00 · First delivery day 12 · Lag 2 days (promised by the plan)". Add a `subscribe` case to `actionSummaryLines`.
- **Pay a visit:** a whole-number count bounded by the plan's allowance, with the fee previewed; disabled with the shortfall when cash is short.
- **Cancel:** a confirm that names the last delivery day and any remaining charge, then a receipt "Plan ended · final charge $40.00 · last delivery day 20"; one click restores it before the next cycle.
- **Cash line:** subscription fees and visit costs itemised in the Finance desk, each with its day and plan name.
- **Primary flow:** shelf → compare plans → subscribe (preview) → first delivery → read the receipt → apply the reading to a work order or sale → review the month's timeline.
- **Empty state:** "No subscriptions. Plans appear here when the Records desk opens on day 3." **Unavailable state:** "This plan does not publish a lag. Delivery is shown as a date only."

## Data and server needs

- Project per-delivery records (produced day, delivered day, reading, confidence, source) from the engine; `activeSubscriptions` currently publishes term and coverage only (`info-economy.ts:591-622`).
- Publish a per-plan lag and delivery rhythm; today only source-level `lagDays` exists (`observe.ts:4179-4188`).
- Add a cancel subscription tool with the final charge and last delivery day in its result.
- Add an on-demand visit tool with a bounded count and the fee in the result.
- Surface subscription and visit cash movements in a finance projection the desk can itemise.
- Make the `subscriptionId` picker read `availableSubscriptions` (`observe.ts:4167-4174`) rather than owned records.
- No new Elysia route is needed if `desks.information` and the finance projection grow.

## Accessibility

- The lag span is text first ("produced day 10, delivered day 12, 2 days late"), with the drawn span as decoration.
- Plan status uses a word plus an icon, never colour alone.
- Money is tabular with a currency unit; dates use the same day-count format everywhere.
- Reduced motion: the timeline does not slide; rows appear in place.
- The shelf, timeline and receipt are keyboard navigable; the receipt restores focus to its report row.
- "Lag" is explained once as "how many days between the field and your desk".
- At 360 px the timeline collapses to stacked rows with no horizontal overflow; Subscribe, Visit and Cancel are 44 px targets; axe must be clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows a report can be old even when it looks new, and that subscriptions cost money.
- **Likely misconception:** "A prettier report is a fresher report." The receipt separates presentation from produced day, lag and confidence.
- **First success:** subscribing, receiving the first report and reading its lag on the timeline.
- **Teaching order:** what a subscription delivers → what it costs → when it arrives → how old it is → how to use it → how to stop.
- **Safe practice:** Practice mode where a plan can be started and cancelled in the same day without a real charge.

## Usability risks

- **A new timestamp is mistaken for fresh data** - prevention: the receipt shows the produced day, the delivered day and the lag; recovery: the timeline exposes the gap.
- **The visit cost is invisible until the end of the month** - prevention: every visit previews its fee; recovery: the cash line itemises each charge.
- **A plan is kept because cancelling feels risky** - prevention: the cancel dialog states the last delivery and any remaining charge; recovery: one click restores the plan before the next cycle.
- **Trust risk: a confidence band looks like a guarantee** - prevention: the band is labelled an estimate and paired with its age; recovery: the receipt links to the plan's track record.
- **Subscribe is disabled with no reason** - prevention: an unaffordable plan stays listed with the shortfall and the next affordable date; recovery: the dialog suggests a cheaper plan.
- **A missing lag is read as instant delivery** - prevention: a plan without a published lag says "lag not published - delivery shown as a date", never 0 days; recovery: the timeline compares the promised and actual day.

## Emotional experience and pacing

- **Before:** the practical hope of buying an edge.
- **During:** the small ritual of the delivery - checking the day, reading the receipt.
- **After:** either quiet vindication or a clear reason to cancel.
- **Peak and ending:** the peak is a report that arrives on time and changes a sale for the better; the ending is a month's timeline the player can actually read. Remove the feeling of being nickel-and-dimed by invisible fees.

## Juice and feedback moments

- **First delivery** (level 2): the envelope lands in the inbox with the plan crest; reduced motion: it appears; sound: a paper rustle, opt-in.
- **On-time streak** (level 1): a small tick on the timeline row; reduced motion: same; sound: none.
- **Plan cancelled cleanly** (level 1): the card folds to "ended" with the final charge shown; reduced motion: static; sound: none.

## Open questions

- Should lag be shown in days, in phases, or both?
- Do students understand "visit cost" better than "per-request fee"?
- Is a monthly timeline the right length, or does it become a wall of rows?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every delivered reading shows its source, confidence, age and lag.
- [ ] The subscription and visit fees appear as real cash debits in the balance sheet.
- [ ] A subscribed reading that does not change the value is labelled as unchanged, not dressed up.
- [ ] Cancelling a plan is a plain action with the final charge visible.
- [ ] No plan id, report id or raw tool name appears on the shelf, timeline or receipt; plans are picked by card.
- [ ] The visit count is bounded and defaulted, the fee is display-only with a currency unit, and the deal (fee, cash after, first delivery) is shown before commitment.
- [ ] A late delivery is badged with the promised and actual day, and the fee is still shown as charged.
- [ ] A plan with no published lag shows an honest date-only state instead of "0 days".
- [ ] At 360 px the timeline and dialogs have no horizontal overflow, targets are 44 px, and axe is clean with the subscribe dialog open.

## Core dependencies (out of scope)

- Delivery lag, noise multipliers and visit pricing are engine-owned; the UI displays the published numbers and never estimates a lag.
- Whether a fresher reading reaches a work order is decided by the engine's decision path; the UI reports the outcome honestly.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
- Per-delivery records, visit pricing and cancellation are engine capabilities that do not exist yet; the UI can only show the term, expiry and lag reduction it is given.
