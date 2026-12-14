# Agritourism season revenue - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/66-agritourism-season-revenue-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Needs core work.** The engine already runs seasonal offerings with per-head prices, head and owner-hour caps, a non-crop policy gate, a standing-scaled gross and a separate labour posting; but the dashboard exposes agritourism only as one generic action button, with no offerings view, calendar, host dialog, policy banner, day-of checklist or event history, so none of the planning, safety or margin teaching in the prompt can happen.

## What the prompt asks for

- Offerings that are discoverable and seasonal, each with a season window, guest capacity and headline price.
- Fair, explicit gates: no event out of season, no large crowd without an active non-crop policy.
- Clear money: gross revenue scaled by community standing, with labour posted separately so the margin is honest.
- A day-of experience: a checklist of setup, staffing and safety tasks before the gates open.
- The tradeoff between event revenue and farm chores through owner-hour conflicts.
- Guided Farm: an Agritourism card, an Offerings calendar and a Day-of-Event checklist.
- Manual: Diversification with the offering tool, headcount input and policy status.
- AI cockpit: the offering chosen, gate checks, gross and labour postings and any refusal.
- A host dialog with a headcount stepper, gross estimate, standing bonus, labour estimate and net; a policy banner; an event history with margin.
- Warnings for out of season, over-limit headcount and a harvest conflict; separate journal lines for gross and labour.
- Progression from one simple offering to premium experiences.
- Failure states with `See other offerings`, `Get covered`, `Reduce headcount` or `Hire crew`.
- Staff as crew work orders, a booking assistant that never hosts without confirmation, and the model's choice compared to the best expected net.
- Keyboard path, text-plus-icon season and status, a stepper with plus/minus and a text field, labeled estimates and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Agritourism entry point | partial | partial | no | One action `action-catalog.ts:894-898`; tool `diversification.ts:152-180` |
| Offerings list with seasons, prices, capacity | no | no | no | Offering catalog `diversified-enterprises.ts:35-76`; no desk or card renders it |
| Season window visible and enforced | partial | partial | no | Engine gate `diversified-enterprises.ts:517-522`; refusal code shown only after submit |
| Non-crop policy gate | partial | partial | no | Engine `diversified-enterprises.ts:523-530`; policy tool `insurance.ts:1270`; no action-catalog entry and no banner |
| Headcount capacity | partial | partial | no | Offering max `diversified-enterprises.ts:41-73`, daily caps `264-266,548-563`; the form is a generic number input `action-dialog.tsx:501-520` |
| Gross estimate, standing bonus, labour, net | no | no | no | Engine computes standing factor and labour `diversified-enterprises.ts:568-575`; nothing previews it |
| Separate gross and labour postings | partial | partial | no | Two ledger entries `diversified-enterprises.ts:579-603`; journal shows the result generically |
| Day-of checklist (setup, staff, safety) | no | no | no | No component or engine checklist |
| Owner-hour conflict with chores | no | no | no | Owner-hour cap `diversified-enterprises.ts:547-563`; no conflict view |
| Event history with margin | no | no | no | Events are engine state `diversified-enterprises.ts:209-258`; no projection |
| Empty state | no | no | no | Nothing renders an agritourism empty state |
| Model's offering, gates and outcome | no | no | no | `offer_agritourism` maps to `other` `decision-trace.ts:85-97` |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- There is no agritourism desk. The only trace in the client is a catalog button (`action-catalog.ts:894-898`); the engine's `diversified` observation slice is typed as `unknown` (`protocol.ts:935-938`) and no component reads it.
- The offering catalog is invisible. Names, per-head prices, seasons, capacity and standing deltas live only in `AGRITOURISM_OFFERINGS` (`diversified-enterprises.ts:35-76`).
- The season gate is a post-submit refusal. `OUT_OF_SEASON` is returned by the engine (`diversified-enterprises.ts:517-522`) with no calendar and no next-window hint before the player fills the form.
- The policy gate is a dead end. `INSURANCE_REQUIRED` names `enroll_non_crop_policy` (`diversified-enterprises.ts:523-530`), but that tool has no action-catalog entry (`insurance.ts:1270`), so a Guided player cannot get covered from the refusal.
- Headcount and owner hours are blind. The form has a number field and nothing shows `60 max for u-pick`, `80 heads/day total`, `8 owner hours/day` or how much is already booked (`diversified-enterprises.ts:258-266,531-563`).
- The money is not previewed. Gross = price x heads x standing factor and labour = minutes x heads x rate (`diversified-enterprises.ts:568-575`), and neither appears before commitment; there is no net, no standing line and no margin.
- No checklist and no history. Setup, parking, signage, staff, first aid and weather have no representation, and past events cannot be reviewed for margin.
- No conflict with farm work. Owner hours are capped in the engine but the UI never says an event competes with a harvest work order.
- The profit opportunity is unprojected. `profit-opportunities.ts:196-200` suggests agritourism, but no client view reads it.
- No juice exists for the event: there is no gate, guest count or crowd moment, only a number in a form.

## Proposed UX

- **Agritourism card** on the farmstead map: this week's best in-season offering, expected guests, a weather outlook chip, a policy badge (`Covered` or `Policy needed above 20`) and one `Host` button. The card never lists all offerings; it opens the calendar for that.
- **Offerings calendar**: a season strip with each offering's window, price per guest, capacity band and standing delta; out-of-season rows are greyed with `opens day 250`. Selecting a row opens the host dialog.
- **Host dialog**, one calm form: offering summary, a headcount stepper with plus/minus and a text field, a capacity warning (`60 max for u-pick - 80 total per day`), then a money block with `Gross estimate`, `Standing bonus (x1.08)`, `Labour estimate` and `Net` as separate labeled lines. `This is an estimate; the engine settles on host.`
- **Policy banner** above the form: green `Policy active` or amber `A policy is required above 20 guests` with `Get covered`, which opens the non-crop policy action in place.
- **Day-of checklist** after confirmation: setup, parking, signage, staff, first aid and weather plan, each with a checkbox, an owner and a crew cost; `Gates open` stays disabled until the required items are done.
- **Event history** table: date, offering, guests, gross, labour, standing change and net, sorted newest first, with a margin chip and a link back to the checklist.
- **Primary flow**: card > calendar > host dialog > policy gate if needed > preview > host > checklist > settlement > history.
- **Empty state**: `No events this season. The first offering opens in spring - build a barn and a field to host guests.`

## Data and server needs

- Project the offering catalog (id, label, price per head, labour minutes, max heads, season, standing delta) into a typed `TurnContext` view; it is engine data today (`diversified-enterprises.ts:35-76`).
- Type and bound `desks.ecology.diversified` (`protocol.ts:935-938`) so the calendar and history have real rows; `AgritourismEvent` is already engine state (`diversified-enterprises.ts:209-258`).
- Expose today's booked heads and owner hours plus the daily caps in the host preview (`diversified-enterprises.ts:531-563`).
- Return a pre-submit quote with gross, standing factor, labour and net, and keep the engine's cash check as the authority (`diversified-enterprises.ts:568-578`).
- Surface `INSURANCE_REQUIRED` with `enablingTool: enroll_non_crop_policy` and add that tool to the action catalog so the fix is one click (`diversified-enterprises.ts:523-530`; `insurance.ts:1270`).
- Map `offer_agritourism` into a real domain in the decision trace (`decision-trace.ts:85-97`).

## Accessibility

- Keyboard path: card > calendar row > host dialog > stepper > policy link > preview > host > checklist; focus moves to the settlement and returns to the card.
- Season and status use text plus icon (`In season`, `Opens day 250`), never color alone.
- The headcount stepper has buttons and a direct text field with a min/max hint; the estimate lines use tabular figures and a consistent currency format.
- Every estimate is labeled `estimate`; the settled gross and labour are labeled with the day they posted.
- Reduced motion disables the event-day animation; the checklist and settlement remain fully usable.
- The checklist is a real list of labeled checkboxes with owners, operable by keyboard.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has seasons, a barn and fields, and that an insurance policy is a document you buy.
- **Likely misconception:** anyone can visit any time for free. An event needs a season window, capacity, staffing and - above 20 guests - an active non-crop policy, so the host dialog surfaces all four.
- **First success:** host one small hayride within season and capacity, complete the day-of checklist and read the settlement.
- **Teaching order:** choose an offering, check the season and capacity, staff it, pass the policy gate, host, then read gross versus labour.
- **Safe practice:** the first offering is small and under the policy threshold, with a coach marking the checklist.

## Usability risks

- **Hosting out of season** - prevention: the calendar greys closed windows and the host button carries the reason; recovery: `See other offerings` for the open ones.
- **Setting a big headcount without a policy** - prevention: the policy banner turns amber at 20 guests in the stepper; recovery: `Get covered` links to the non-crop policy.
- **Overbooking crew against farm chores** - prevention: the staffing step shows owner-hour conflicts with harvest work; recovery: `Reduce headcount` or `Hire crew`.
- **Reading gross as profit** - prevention: the host dialog and journal keep gross and labour separate; recovery: event history shows the margin per row.

## Emotional experience and pacing

- **Before:** festive optimism as the season window opens.
- **During:** busy event-day energy - checklist, parking, staff, weather.
- **After:** community goodwill and a clean margin; a wince if the labour bill outran the gate.
- **Peak and ending:** the gates opening with a full guest count is the peak; the event history row with standing change is the ending. Remove the feeling that guests appeared from nowhere.

## Juice and feedback moments

- **Event hosted** (level 3, first event of a season): the gate opens, guest icons fill the field and the gross posts; reduced motion: instantly filled guest count and gross; sound: crowd murmur, opt-in.
- **Checklist complete** (level 1): each task ticks with its owner beside it; reduced motion: same; sound: none.
- **Policy banner** (level 1): the banner flips to green when coverage is active; reduced motion: instant flip; sound: none.
- **Settlement** (level 2): gross and labour post as separate lines and net counts up, ending on the settled value; reduced motion: final lines; sound: register chime, opt-in.

## Open questions

- Is a pumpkin patch or a hayride the better first offering for a student?
- Should weather cancel an event, and how fair is that if it does?
- Do standing bonuses feel earned, or does the multiplier make gross feel arbitrary?
- Is the owner-hour cap better taught through a conflict warning or by letting the player overbook once?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can host an event without reading JSON or a tool name.
- [ ] Out-of-season offerings and over-limit headcounts are refused with the reason and the fix.
- [ ] The non-crop policy requirement is visible before the player sets a large headcount.
- [ ] Gross revenue and labour are shown as separate numbers before and after the event.
- [ ] Standing's effect on gross is explained in one sentence.
- [ ] The event result appears in the journal/inbox and event history.
- [ ] A refused event leaves cash and standing unchanged.

## Core dependencies (out of scope)

- The offering catalog, per-guest prices and season windows are catalog data.
- The standing-to-gross multiplier, phase income cap and labour rates are engine calibration.
- Non-crop policy encoding and the 20-guest threshold check are engine rules.
- Owner-hour conflict resolution comes from the labour system.

## Progress (2026-12-13)

- **Ledger:** Needs core work - status: core-deferred.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** area wave work only - market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. The partial plan still lists this report among the open items.
- **Still open:**
  - There is no agritourism desk. The only trace in the client is a catalog button (`action-catalog.ts:894-898`); the engine's `diversified` observation slice is typed as `unknown` (`protocol.ts:935-938`) and no component reads it.
  - The offering catalog is invisible. Names, per-head prices, seasons, capacity and standing deltas live only in `AGRITOURISM_OFFERINGS` (`diversified-enterprises.ts:35-76`).
  - The season gate is a post-submit refusal. `OUT_OF_SEASON` is returned by the engine (`diversified-enterprises.ts:517-522`) with no calendar and no next-window hint before the player fills the form.
  - The policy gate is a dead end. `INSURANCE_REQUIRED` names `enroll_non_crop_policy` (`diversified-enterprises.ts:523-530`), but that tool has no action-catalog entry (`insurance.ts:1270`), so a Guided player cannot get covered from the refusal.
  - Headcount and owner hours are blind. The form has a number field and nothing shows `60 max for u-pick`, `80 heads/day total`, `8 owner hours/day` or how much is already booked (`diversified-enterprises.ts:258-266,531-563`).
  - The money is not previewed. Gross = price x heads x standing factor and labour = minutes x heads x rate (`diversified-enterprises.ts:568-575`), and neither appears before commitment; there is no net, no standing line and no margin.
  - No checklist and no history. Setup, parking, signage, staff, first aid and weather have no representation, and past events cannot be reviewed for margin.
  - No conflict with farm work. Owner hours are capped in the engine but the UI never says an event competes with a harvest work order.
  - The profit opportunity is unprojected. `profit-opportunities.ts:196-200` suggests agritourism, but no client view reads it.
  - No juice exists for the event: there is no gate, guest count or crowd moment, only a number in a form.
  - **Core-blocked:** owner-hour conflict.
- **Verification:** Wave audit 2026-12-13; spot-checked in source: `AGRITOURISM_OFFERINGS`, `OUT_OF_SEASON` and `INSURANCE_REQUIRED` exist; the catalog entry now sits at `action-catalog.ts:1296` and the `diversified` slice is still `unknown` (`protocol.ts:2261`).
