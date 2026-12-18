# Agritourism season revenue - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/66-agritourism-season-revenue-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Not supported as a player-facing feature.** The engine action exists — `offer_agritourism` is catalogued as "Host an event / Offer agritourism and earn fees" (`src/_astro/src/game/action-catalog.ts:1332-1338`) with a curated form of `offeringId` and optional `heads` (`src/_astro/src/game/action-fields.ts:438`) — but a full-tree search finds no component that renders "agritourism", "offering", "guest" or "non-crop" for a player. The verb is reachable only through the generic tool index (`src/_astro/src/components/game/tool-index-dialog.tsx:109`, `src/_astro/src/components/game/office-dialog.tsx:87-88`), and the host dialog is the generic `ActionDialog` with its shared preview, validation and receipt stages (`src/_astro/src/components/game/action-dialog.tsx:115`, `src/_astro/src/components/game/action-dialog.tsx:474-524`). There is no Agritourism card, Offerings calendar, Day-of checklist, policy gate, gross-versus-labour split or event history: insurance policies are projected separately for financial display (`src/_astro/src/game/finance-plan.ts:481-505`) and crew hours are generic (`src/_astro/src/game/crew-plan.ts:223-252`). A player can fire the tool; they cannot read the season like a host.

## What the prompt asks for

- Offerings discoverable and seasonal: each with a season window, guest capacity and headline price.
- Gates explicit: no event out of season, no crowd over 20 without an active non-crop policy.
- Money clear: gross revenue scaled by community standing, with labour posted separately so the margin is honest.
- A day-of experience: setup, staffing and safety checklist before the gates open.
- The tradeoff between event revenue and farm chores through owner-hour conflicts.
- Guided Farm: an Agritourism card, Offerings calendar and Day-of-Event checklist.
- Manual: More Tools → Diversification with offering tool, headcount and policy status.
- AI cockpit: an event job view with offering, gate checks, gross/labour postings and refusals.
- A host dialog with headcount stepper, capacity warning, gross estimate, standing bonus, labour estimate and net.
- Failure routes for out-of-season, over-limit-without-policy, understaffed and refused events, all keeping the chosen headcount.
- Accessibility: keyboard path, text-and-icon season/status, a stepper named "Headcount, 24 guests", reduced motion and an axe-clean 360 px bottom sheet.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Host action exists | partial | partial | no | Catalog entry `offer_agritourism` with `offeringId` + optional `heads` (`src/_astro/src/game/action-catalog.ts:1332-1338`, `src/_astro/src/game/action-fields.ts:438`). |
| No raw JSON in the form | yes | yes | no | Curated fields remove the shared JSON blob (`src/_astro/src/game/action-fields.ts:438`); shared form is schema-driven (`src/_astro/src/components/forms/schema-form.tsx`). |
| Agritourism card / calendar | no | no | no | No component in `src/_astro/src/components/game` references agritourism or offerings. |
| Offering season window + capacity | no | no | no | No season window, price-per-guest or capacity band is projected around the action. |
| Headcount stepper with reason | no | no | no | `heads` is an optional generic field (`src/_astro/src/game/action-fields.ts:438`), not a bounded stepper with a capacity warning. |
| Non-crop policy gate | partial | partial | no | Insurance policies are projected with coverage, premium and expiry (`src/_astro/src/game/finance-plan.ts:481-505`), but no 20-guest gate ties them to an event. |
| Gross / labour / net split | no | no | no | `SettlementTicketBoard` groups base, adjustments, fees and net (`src/_astro/src/components/game/market-depth.tsx:759-836`) but no event posts gross and labour as separate lines. |
| Day-of checklist | no | no | no | Work orders exist generically (`src/_astro/src/components/game/work-orders-desk.tsx:222-232`); no setup/safety checklist for a guest event. |
| Owner-hour conflict warning | partial | partial | no | Labour readiness and fatigue bands exist (`src/_astro/src/game/crew-plan.ts:903-906`, `src/_astro/src/game/crew-plan.ts:223-252`), not tied to an event. |
| Preview + confirmation + receipt | yes | yes | no | Shared dialog has step/preview/receipt stages, irreversible acknowledgment and Escape guard (`src/_astro/src/components/game/action-dialog.tsx:115`, `src/_astro/src/components/game/action-dialog.tsx:194-275`, `src/_astro/src/components/game/action-dialog.tsx:312-339`). |
| Refusal with reason and fix | partial | partial | no | Generic validation maps errors and keeps the draft (`src/_astro/src/components/game/action-dialog.tsx:191-219`); no event-specific refusal copy. |
| Event history | no | no | no | `HistoryDesk` and `SettlementReceiptBoard` are generic (`src/_astro/src/components/game/history-desk.tsx`, `src/_astro/src/components/game/market-depth.tsx:856-925`); no offering/guests/margin columns. |
| AI cockpit event view | no | no | no | Decision trace reports tool calls and rejections (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`, `src/_astro/src/components/game/decision-trace-panel.tsx:122-159`) with no gate checks or labour lines. |
| Suggestion to host | no | no | no | Generic suggestion fallback chain exists (`src/_astro/src/game/suggestions.ts:397-406`) but never suggests an event. |

## Gaps

- **No player surface names the feature.** The only current evidence is the catalog entry (`src/_astro/src/game/action-catalog.ts:1332-1338`) and the curated field list (`src/_astro/src/game/action-fields.ts:438`); no component consumes them for an Agritourism card or calendar.
- **No seasonal gate.** The action's form asks only for an offering id, so out-of-season refusal can only arrive as a generic tool error, not as a greyed tile with "Next window opens on day 250".
- **No headcount control.** `heads` is optional and unbounded in the curated form (`src/_astro/src/game/action-fields.ts:438`), so the critical 20-guest policy boundary has no stepper or warning surface.
- **The policy gate is invisible.** Policies are published for finance display (`src/_astro/src/game/finance-plan.ts:481-505`) but never joined to the event, so a player cannot see "A policy is required above 20 guests" before confirming.
- **Gross and labour are not separated.** Settlement rows group base/adjustments/premiums/fees/net (`src/_astro/src/components/game/market-depth.tsx:759-769`), but the event action has no projected gross, standing bonus or labour posting, so the honest margin cannot be read.
- **No day-of checklist or staffing conflict.** Work orders and crew fatigue are generic (`src/_astro/src/components/game/work-orders-desk.tsx:153-214`; `src/_astro/src/game/crew-plan.ts:223-252`); nothing marks an event "ready to open".
- **No event history.** The receipt board stores a ticket id, lot id, day and net (`src/_astro/src/components/game/market-depth.tsx:839-849`) — no offering, guests, standing change or margin row.
- **No reactivation path.** A refusal keeps the generic draft (`src/_astro/src/components/game/action-dialog.tsx:191-219`) but offers no `Get covered`, `Reduce headcount` or `See other offerings` action.

## Proposed UX

- **Agritourism card** on the Farmstead board (one card, not a desk): this week's offering, expected guests, weather outlook, a policy badge and one `Host` button. Reuse the compact card grammar and badge vocabulary of the Florist bench (`src/_astro/src/components/game/florist-bench.tsx:137-176`) and the weather strip (`src/_astro/src/components/game/weather-strip.tsx`).
- **Offerings calendar**: a season strip of tiles, each with window, price per guest and capacity band. Only in-season offerings are enabled; closed ones stay visible and greyed with `Next window day 250`, following the "blocked is still discoverable" rule. Reuse the generic `WorkWindow` language (`src/_astro/src/game/work-window.ts:31-56`).
- **Host dialog** built on the shared `ChoreWizard`/`ActionDialog` shell (`src/_astro/src/components/common/chore-wizard.tsx`, `src/_astro/src/components/game/action-dialog.tsx:103-114`): offering summary; a headcount stepper with plus/minus and a direct text field; `gross (estimate)`, `standing bonus (changes with standing)`, `labour (estimate)` and `net` lines; cash before → after. The stepper flips an amber `20 max without a policy — Get covered` banner as it crosses the threshold, not only at Review.
- **Policy banner** using the existing insurance projection (`src/_astro/src/game/finance-plan.ts:481-505`): green `Policy active` / amber `A policy is required above 20 guests` with a `Get covered` button that opens the insurance form with a prefilled non-crop coverage request.
- **Day-of checklist** reusing work-order rows (`src/_astro/src/components/game/work-orders-desk.tsx:382-454`): setup, parking, signage, staff, first aid and weather plan, each with a checkbox, an owner and an `owner-hour conflict with harvest` chip. The event cannot reach `Host` until the gate is clear, and a rest/cancel keeps the checklist state.
- **Event history**: rows with date, offering, guests, gross, labour, standing change and net, rendered as a real table with tabular figures; reuse `SettlementReceiptBoard` styling (`src/_astro/src/components/game/market-depth.tsx:856-925`) but add the two separate money lines.
- **Receipt**: the shared receipt stage (`src/_astro/src/components/game/action-dialog.tsx:492-506`) shows `guests 24 · gross $480.00 · standing +3 · labour $132.00 · net $348.00`, a link to the checklist and `Host another` / `Done`. No toast-only result.
- **Failure routes**: `See other offerings`, `Get covered`, `Reduce headcount`, `Hire crew`, each a real enabled action from the available-actions list, with the refused event row kept in the journal and a plain reason.
- **AI cockpit strip**: `offering hayride · guests 24 · policy active · gross $480 · labour $132 · standing +3 · refused: none`, each figure linked to its trace row (`src/_astro/src/components/game/decision-trace-panel.tsx:122-159`).

## Data and server needs

- Project an offering catalog with name, season window, price per guest, guest capacity, required policy threshold and expected crowd into a new `agritourism` desk view; today only the tool and its two curated fields exist (`src/_astro/src/game/action-catalog.ts:1332-1338`, `src/_astro/src/game/action-fields.ts:438`).
- Project the event result as `grossCents`, `standingBonus`, `labourCents`, `netCents`, guests and the policy gate outcome, so the UI never reconstructs a margin.
- Join insurance policies (`src/_astro/src/game/finance-plan.ts:481-505`) to the event gate and publish `policyActive` and the coverage threshold.
- Project owner-hour conflicts from the labour system against the event's staffing work orders; the generic crew/fatigue bands are already published (`src/_astro/src/game/crew-plan.ts:223-252`, `src/_astro/src/game/crew-plan.ts:903-906`).
- Publish an event history row with a stable id for the receipt and the journal link.
- Keep the offering catalog, per-guest prices, season windows, standing-to-gross multiplier, phase income cap, labour rates and the 20-guest threshold check in the engine; the UI reads them.
- Redaction/privacy: community standing is the farm's own relationship, never another operator's; no private neighbour guest lists are shown.

## Accessibility

- Keyboard path: Agritourism card → offering → host dialog → checklist, with focus trapped in the dialog and returned to the offering tile (`src/_astro/src/components/game/action-dialog.tsx:312-339`).
- Season and status use text plus icon (`In season`, `Opens day 250`, `Policy active`), never colour alone; the policy banner's state is a word, not a green/amber square.
- The headcount stepper has real plus/minus buttons and a labelled text input named `Headcount, 24 guests`; every number carries a unit and tabular figures.
- Estimates are labelled with the word `estimate` and a consistent currency format (`src/_astro/src/game/settlement-preview.ts:31-49`), not a hue.
- Reduced motion disables event-day animation; the checklist remains fully usable and the OS query is honoured (`src/_astro/src/styles/global.css:216`).
- At 360 px the calendar becomes a list, the host dialog a bottom sheet with a sticky confirm, the stepper, checkboxes and policy button keep 44 px targets, and nothing forces horizontal page scroll; axe must be clean of serious/critical findings.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has seasons, a barn and fields, and that an insurance policy is a document you buy.
- **Likely misconception:** anyone can visit any time for free. The host dialog must surface all four gates — season window, capacity, staffing and — above 20 guests — an active non-crop policy.
- **First success:** host one small hayride within season and capacity, complete the day-of checklist and read a receipt that separates gross from labour.
- **Teaching order:** choose an offering → check season and capacity → staff it → pass the policy gate → host → read gross versus labour.
- **Safe practice:** the first offering is small and under the policy threshold, with a coach marking the checklist; refusing before confirm changes nothing.

## Usability risks

- **Hosting out of season** — prevention: the calendar greys closed windows and the host button carries the reason; recovery: `See other offerings` lists the open ones.
- **A big headcount without a policy** — prevention: the stepper flags `20 max without a policy` as it is crossed with `Get covered` beside it; recovery: the refusal keeps the chosen headcount and offers `Reduce to 20` or `Get covered`, not a reset.
- **Overbooking crew against farm chores** — prevention: the staffing step shows owner-hour conflicts with harvest work; recovery: `Reduce headcount` or `Hire crew`.
- **Trust risk — reading gross as profit** — prevention: the dialog and journal keep gross and labour separate; recovery: event history shows margin per row.
- **Trust risk — a fixed standing bonus** — prevention: show standing and the multiplier as separate figures with `changes with standing`; recovery: the history row sets the standing change next to gross.
- **Disabled-option risk** — a closed offering or an over-limit headcount keeps its control visible with `Next window day 250` / `Policy required above 20`, never a silent drop.

## Emotional experience and pacing

- **Before:** festive optimism as the season window opens.
- **During:** busy event-day energy — checklist, parking, staff, weather — with decision surfaces calm at level 1.
- **After:** community goodwill and a clean margin; a wince if the labour bill outran the gate.
- **Peak and ending:** the gates opening with a full guest count is the peak; the event history row with standing change is the ending. Remove the feeling that guests appeared from nowhere.

## Juice and feedback moments

- **Event hosted** (level 3): the gate opens, guest icons fill the field and gross posts; reduced motion: instant guest count and gross; sound: crowd murmur, opt-in.
- **Checklist complete** (level 1): each task ticks with its owner beside it; reduced motion: same; sound: none.
- **Policy banner** (level 1): the banner flips to `Policy active` when coverage is bought; reduced motion: instant; sound: none.
- **Settlement** (level 2): gross and labour post as separate lines and net counts up to its exact settled value; reduced motion: final lines; sound: register chime, opt-in.

## Open questions

- Is a pumpkin patch or a hayride the better first offering for a student, and does either teach the four gates more clearly?
- Should weather be able to cancel an event, and how fair does a cancellation feel if the player prepped the checklist?
- Do standing bonuses feel earned, or does the multiplier make gross feel arbitrary? A study would compare explaining the multiplier against showing a flat fee.

## Acceptance criteria

- [ ] A student can host an event without reading JSON or a tool name.
- [ ] Out-of-season offerings and over-limit headcounts are refused with the reason and the fix.
- [ ] The non-crop policy requirement is visible before the player sets a large headcount.
- [ ] Gross revenue and labour are shown as separate numbers before and after the event.
- [ ] Standing's effect on gross is explained in one sentence.
- [ ] The event result appears in the journal/inbox and event history.
- [ ] A refused event leaves cash and standing unchanged.
- [ ] No raw tool name, JSON or offering id appears on the card or host dialog; offerings are named by season and price per guest.
- [ ] Every number is bounded and unit-labelled: whole headcount capped by capacity, gross/labour/net as $ with `(estimate)` before the event.
- [ ] Current state sits beside the choice: policy status, season window and expected crowd stay visible while the headcount changes.
- [ ] The host dialog ends in an in-dialog receipt with gross, labour and net as separate lines.
- [ ] A 360 px render of the card and host dialog has no horizontal overflow and passes axe with no serious/critical findings.
- [ ] A test names the policy gate: a headcount above 20 without an active policy is refused before confirmation with a `Get covered` action.

## Core dependencies (out of scope)

- The offering catalog, per-guest prices and season windows are catalog data.
- The standing-to-gross multiplier, phase income cap and labour rates are engine calibration.
- Non-crop policy encoding and the 20-guest threshold check are engine rules; the UI surfaces the gate and its reason.
- Owner-hour conflict resolution comes from the labour/scheduler system; the UI shows the conflict, never recomputes capacity.
