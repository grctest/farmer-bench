# Subscription-timeliness farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/04-subscription-timeliness-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Info desk lists subscriptions with expiry and days left and warns when one is close to lapsing, but the plan catalogue, lag reduction, covered sources, delivery timeline, reading receipt, itemised cash line and cancellation have no player-facing surface.

## What the prompt asks for

- A subscription shelf where each plan states its delivery rhythm, lag in days, visit cost and claimed fidelity.
- Real cash debits for subscribing and for each paid visit, shown before they happen.
- A delivered report whose receipt shows source, confidence, age and the day it was produced.
- A comparable before/after lag, expressed in days rather than adjectives.
- A fresher, tighter reading that can actually feed a work order or sale decision.
- Cancellation as a plain action with no hidden fee.
- A delivery timeline, itemised cash line, and honest empty/unavailable states.
- Accessibility: lag as text first, plan status word+icon, tabular money, reduced motion, focus restore, one explanation of "lag".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plan cards with rhythm, lag, visit cost, fidelity | no | partial | no | `availableSubscriptions` is projected (`observe.ts:3463-3470`) but unread; the generic `subscribe` form is the only entry (`info-economy.ts:452-553`) |
| Subscribe / visit debits shown before | partial | partial | no | Generic preview/confirm (`action-dialog.tsx:65`, `144-146`); no plan card shows the fee up front |
| Delivered report with source, confidence, age, produced day | partial | partial | no | Info desk advice reads show source, topic, value ± band, expiry (`info-desk.tsx:646-689`); age and produced day are dropped |
| Before/after lag in days | no | no | no | `lagReductionDays` exists on the subscription record (`info-state.ts:54-55`) but is never displayed |
| Fresher reading usable in a decision | partial | partial | no | Advice feeds engine gates (sale cap, work windows) but the UI has no "use this report" affordance |
| Cancel without punishment | no | no | no | No cancel-subscription tool exists in the registry or engine |
| Delivery timeline | no | no | no | No delivery records exist; subscriptions are a fidelity/waiver pass (`info-subscriptions.ts:176-208`) |
| Itemised cash line | no | no | no | Subscription fees debit `professional_fees` (`info-common.ts:59`); Finance does not break it out |
| Expiry warning | partial | no | no | Banner when `daysLeft <= 14` (`info-desk.tsx:587-611`) |
| Empty / unavailable states | partial | no | no | "No subscriptions on record." (`info-desk.tsx:581-584`); no unavailable-lag state |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend.

## Gaps

- The subscription projection carries `availableSubscriptions`, `coveredSourceIds` and a combined `noiseMultiplier` (`observe.ts:3456-3470`), and the Info desk reads none of them - it rebuilds a weaker list from entity records (`info-desk.tsx:234`, `sensor-plan.ts:155-180`).
- `subscriptionStatus` cannot find a term because `ActiveSubscription` has no `durationDays` field (`sensor-plan.ts:162-164`; `info-state.ts:44-56`), so every row reads "term not published".
- The renewal banner names the wrong verb: `information['enablingTool']` is `get_advice` in the desk projection (`observe.ts:3523`), so `info-desk.tsx:607-609` says "Renew with get_advice" when renewal is `subscribe`.
- No delivery timeline is possible as described: the engine schedules no deliveries, it only waives visit fees and shortens advice lag (`info-subscriptions.ts:176-208`).
- No lag comparison: `lagReductionDays` and the per-source `advisedLagDays` result (`info-subscriptions.ts:194-208`) are never shown beside the published base lag (`info-advice.ts:538-543`).
- No cash itemisation: the fee is a `professional_fees` debit (`info-common.ts:59`) and the Finance desk's expense surface does not separate subscription fees from other professional fees.
- Cancellation does not exist at any layer; there is no tool, route or engine command to cancel a subscription.
- The only fidelity number shown to a player is the noise multiplier buried in a sensor record, not a "what this plan does for you" line.

## Proposed UX

- **Subscription shelf** in the Info desk (Records flavour): plan cards with a calendar strip, a lag chip ("2 days behind the field"), a visit price, a fidelity line and the covered advice sources in plain names ("covers the market analyst"). Owned plans move to a "Your subscriptions" rack with start day, expiry day and days left.
- **Delivery timeline** per plan: rows for purchases and reads ("subscribed day 12 → expires day 377", "advice read day 18, produced day 18, 1 day lag"). Because there are no scheduled deliveries, the card says so honestly instead of drawing fake envelopes.
- **Reading receipt** in the advice drawer: value with units, source, confidence band, age and "what you paid for this" (the waived visit fee or the cash fee).
- **Cash line**: a "Information subscriptions" row in the Finance desk's expense breakdown with the fee and any visits, each dated.
- **Cancel**: a "Manage" action on an owned plan showing the last covered day and any remaining term, then a plain confirm; the card folds to "ended" with the final charge shown.
- **Primary flow:** notice the shelf → compare plans on one crop question → subscribe with a preview of fee, first useful day and lag claim → receive a read → read its receipt → use it in a decision → review or cancel.
- **Empty state:** "No subscriptions. Plans appear here when the Records desk opens - subscribing waives covered visit fees and shortens advice lag." **Unavailable state:** "This plan does not publish a lag. Delivery is shown as a date only."

## Data and server needs

- Consume the existing projection: `availableSubscriptions[]`, `coveredSourceIds[]` and `noiseMultiplier` (`observe.ts:3456-3470`), plus `activeSubscriptions` with expiry and `lagReductionDays` (`info-state.ts:44-56`).
- Publish the base and reduced lag for each covered source (`advisedLagDays`, `info-subscriptions.ts:194-208`) so the before/after chip is a real number.
- Correct or remove the renewal `enablingTool` in the desk projection (`observe.ts:3523`) so the banner names `subscribe`.
- Itemise subscription cash: either split the `professional_fees` ledger account or add a dedicated account in `ledger.ts` and a Finance row.
- A cancel command and route must be added before the cancel dialog can exist; no route exists today.

## Accessibility

- The lag span is text first ("produced day 10, delivered day 12, 2 days late"), with any drawn span as decoration.
- Plan status uses a word plus an icon, never a colour alone; dates use the same day-count format everywhere.
- Money is tabular with a currency unit; the receipt restores focus to its report row on close.
- Reduced motion: the timeline does not slide; rows appear in place.
- "Lag" is explained once as "how many days between the field and your desk".

## Player mental model and learnability

- **Prerequisites:** the student knows a report can be old even when it looks new, and that subscriptions cost money.
- **Likely misconception:** "A prettier report is a fresher report." The receipt separates presentation from produced day, lag and confidence.
- **First success:** subscribing, receiving the first read and reading its lag on the timeline.
- **Teaching order:** what a subscription delivers → what it costs → when it arrives → how old it is → how to use it → how to stop.
- **Safe practice:** Practice mode where a plan can be started and cancelled on the same day without a real charge.

## Usability risks

- **A new timestamp is mistaken for fresh data** - prevention: the receipt shows produced day, delivered day and lag; recovery: the timeline exposes the gap.
- **The visit cost is invisible until the end of the month** - prevention: every visit previews its fee; recovery: the cash line itemises each charge.
- **A plan is kept because cancelling feels risky** - prevention: the cancel dialog states the last covered day and any remaining charge; recovery: the plan can be restored before the next cycle.
- **Trust risk: a confidence band looks like a guarantee** - prevention: the band is labelled an estimate and paired with its age; recovery: the receipt links to the plan's track record.

## Emotional experience and pacing

- **Before:** the practical hope of buying an edge.
- **During:** the small ritual of the delivery - checking the day, reading the receipt.
- **After:** either quiet vindication or a clear reason to cancel.
- **Peak and ending:** the peak is a report that arrives on time and changes a sale for the better; the ending is a timeline the player can actually read. Remove the feeling of being nickel-and-dimed by invisible fees.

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
- [ ] Subscription and visit fees appear as real cash debits in the balance sheet.
- [ ] A subscribed reading that does not change the value is labelled as unchanged, not dressed up.
- [ ] Cancelling a plan is a plain action with the final charge visible.

## Core dependencies (out of scope)

- Delivery lag, noise multipliers and visit pricing are engine-owned (`info-subscriptions.ts`); the UI displays the published numbers and never estimates a lag.
- Whether a fresher reading reaches a work order is decided by the engine's decision path; the UI reports the outcome honestly.
- Subscription cancellation does not exist in the engine or registry; it needs an engine command before the UX can ship.
- Scheduled deliveries do not exist - a subscription reduces noise, waives covered visit fees and shortens lag; a delivery timeline needs engine delivery records or stays an honest purchase/expiry view.
- Ledger itemisation of subscription fees is an accounting change, not a UI string.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The subscription projection carries `availableSubscriptions`, `coveredSourceIds` and a combined `noiseMultiplier` (`observe.ts:3456-3470`), and the Info desk reads none of them - it rebuilds a weaker list from entity records (`info-desk.tsx:234`, `sensor-plan.ts:155-180`).
  - `subscriptionStatus` cannot find a term because `ActiveSubscription` has no `durationDays` field (`sensor-plan.ts:162-164`; `info-state.ts:44-56`), so every row reads "term not published".
  - The renewal banner names the wrong verb: `information['enablingTool']` is `get_advice` in the desk projection (`observe.ts:3523`), so `info-desk.tsx:607-609` says "Renew with get_advice" when renewal is `subscribe`.
  - No delivery timeline is possible as described: the engine schedules no deliveries, it only waives visit fees and shortens advice lag (`info-subscriptions.ts:176-208`).
  - No lag comparison: `lagReductionDays` and the per-source `advisedLagDays` result (`info-subscriptions.ts:194-208`) are never shown beside the published base lag (`info-advice.ts:538-543`).
  - No cash itemisation: the fee is a `professional_fees` debit (`info-common.ts:59`) and the Finance desk's expense surface does not separate subscription fees from other professional fees.
  - Cancellation does not exist at any layer; there is no tool, route or engine command to cancel a subscription.
  - The only fidelity number shown to a player is the noise multiplier buried in a sensor record, not a "what this plan does for you" line.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
