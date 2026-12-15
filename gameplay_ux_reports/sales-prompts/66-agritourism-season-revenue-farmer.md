# Agritourism season revenue - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/66-agritourism-season-revenue-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Not supported** - the engine can already host a seasonal event with a per-head price, a season window, a headcount cap, a non-crop liability gate above 20 guests, a standing-scaled gross, a separate labour posting and a persisted event record, and a `Host an event` action exists in the catalog; but the dashboard shows no offerings, no calendar, no policy status, no preview of gross or labour and no event history, the offering field is a free-text id, and the recorded events are carried in an untyped slice nothing renders.

## What the prompt asks for

- Offerings discoverable and seasonal: each with a season window, a guest capacity and a headline price.
- The gates made explicit: no event out of season, no large crowd without an active non-crop policy.
- Clear money: gross scaled by community standing, with labour posted separately so margin is honest.
- A day-of experience: a checklist of setup, staffing and safety tasks before the gates open.
- The event-versus-chores tradeoff made visible through owner-hour conflicts.
- Guided Farm: an Agritourism card, an Offerings calendar and a Day-of-Event checklist.
- Manual: More Tools > Diversification with the offering tool, headcount input and policy status.
- AI cockpit: an event job view with the offering chosen, gate checks, gross and labour postings and any refusal.
- A host dialog with an offering summary, a headcount stepper with a capacity warning, a gross estimate, a standing bonus line, a labour estimate and net.
- A policy banner, green when active and amber above 20 guests with a "Get covered" button.
- A day-of checklist with setup, parking, signage, staff, first aid and weather plan, each with a checkbox and owner.
- An event history row per event: date, offering, guests, gross, labour, standing change and net.
- In-dialog receipts keeping gross, standing bonus, labour and net as separate lines, with a link to the checklist and "Host another"/"Done".
- A review that labels gross an estimate until the gates close and states a refusal with its fix before the Host button enables.
- Accessibility: keyboard path, text-plus-icon season and status, a stepper with plus/minus and a text field, consistent currency estimates, reduced motion, a 360 px list calendar and bottom sheet, and an axe-clean card and dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Offerings with season, capacity and price | no | no | no | The four offerings and their bands are engine constants (`diversified-enterprises.ts:33-77`); nothing projects them and `offeringId` has no options (`action-fields.ts:911-914`; `action-catalog.ts:1943-2086` has no agritourism case). |
| Agritourism card on the farmstead | no | no | no | The Farmstead board has only field, herd, building and apiary cards (`farm-board.tsx:477-580`); no agritourism card exists. |
| Offerings calendar with windows | no | no | no | Season start and end days live per offering (`diversified-enterprises.ts:42-43, 52-53, 62-63, 72-73`); no calendar renders them. |
| Headcount bounded by capacity | partial | partial | no | `heads` is a plain integer field with `min: 1` and no max or default (`action-fields.ts:913`); the engine caps per offering and per day (`diversified-enterprises.ts:509-517, 549-563`). |
| Non-crop policy gate visible before submission | no | no | no | The 20-guest gate and $250/head liability are engine rules (`programs.ts:1093-1125`; `diversified-enterprises.ts:524-530`), but `enroll_non_crop_policy` (`insurance.ts:1270`) is not in the action catalog and no policy status is projected. |
| Gross, standing bonus, labour and net preview | no | no | no | The tool returns only `revenueCents` on success (`diversified-enterprises.ts:620-637`; `diversification.ts:164-184`); the standing factor (`:571-575`) and labour cost (`:573-575`) are never separated for the UI. |
| Event history | no | no | no | Events are persisted in `extendedSystems.diversified.events` (`diversified-enterprises.ts:209-217`), projected as an untyped `diversified` slice (`protocol.ts:2444`; `observation.ts:3108-3113`) that no desk reads (only `ecology.wildlife` is consumed, `pest-desk.tsx:176`). |
| Day-of checklist | no | no | no | No checklist exists; the event is a single tool call with no setup tasks. |
| Owner-hour conflicts with chores | no | no | no | The 8 owner-hour daily cap is engine-only (`diversified-enterprises.ts:266, 549-563`); no conflict with harvest or other orders is shown. |
| In-dialog receipt with separate lines | partial | partial | no | The action dialog keeps a receipt stage (`action-dialog.tsx:849-980`), but it prints up to four `*Cents` keys (`:920-940`) - here only revenue - with no labour, standing or net lines. |
| Warnings (out of season, policy, crew) | partial | partial | no | Refusals come back as codes (`OUT_OF_SEASON`, `INSURANCE_REQUIRED`, `CAPACITY_EXCEEDED`) from `diversified-enterprises.ts:509-565`, explained only after submission (`language.ts` has no agritourism codes). |
| AI cockpit event job view | no | no | partial | The decision trace groups the `offer_agritourism` call by round with its rejection reason (`decision-trace-panel.tsx:120-278`); no gate, gross or labour summary exists. |
| Empty state | no | no | no | No agritourism surface exists to have an empty state. |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic tool form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- Offerings are engine-only: a student must type `u_pick`, `farm_tours`, `school_visits` or `harvest_dinner` into a free-text field, with no label, price, season or capacity visible (`action-fields.ts:911-914`).
- There is no pre-submit gate feedback: the season window, the 20-guest policy threshold and the daily headcount and owner-hour caps are all discovered as a refusal code after pressing the button (`diversified-enterprises.ts:509-565`).
- The non-crop policy cannot be bought from the dashboard: `enroll_non_crop_policy` is registered (`insurance.ts:1270`) but absent from `action-catalog.ts`, so `Get covered` has nowhere to go.
- Revenue and labour are posted as two ledger lines (`diversified-enterprises.ts:577-609`) but the player sees only the gross in the receipt; the standing change (`:608`) is invisible.
- No event record reaches the UI: the `diversified` slice is `unknown` in the protocol (`protocol.ts:2444`) and no component renders it, so there is no history, no season-to-date revenue and no next-window hint.
- No checklist exists, so the prompt's day-of pacing (setup, parking, signage, staff, first aid, weather) has no surface at all.
- The action description is one line ("Offer agritourism and earn fees.", `action-catalog.ts:1328-1335`) with no mention of season, headcount or policy.
- No suggestion ever mentions agritourism, and no tutorial objective covers it (`suggestions.ts:100-462`; `tutorial.ts:97-172`).
- The AI cockpit sees a call, not an event: it cannot compare the offering against the best expected net or flag an owner-hour conflict.

## Proposed UX

- **Agritourism card** on the Farmstead board: `This week: U-pick day · 24 guests expected · policy active` with a `Host` button. One card, no new desk.
- **Offerings list** inside the host dialog, not a calendar screen: four rows with name, season window (`Day 150-280`), price per guest, capacity band and a `closed - opens day 250` state; only in-season offerings are enabled, with the next window on the disabled row.
- **Host dialog** in three calm steps: offering (row select), headcount (stepper with plus/minus and a text field, default the expected crowd, capped by the offering), review (`gross $480 (estimate) = 24 guests x $20 x standing 1.02`, `labour $132`, `net $348`, `cash $4,120 -> $4,468`). Gross is tagged `(estimate)` until the gates close.
- **Policy banner** above the stepper: green `Policy active - covers up to 80 guests` or amber `A policy is required above 20 guests` with `Get covered` opening the real enrollment form. The stepper flags the crossing as it happens, not at review.
- **Day-of checklist** after hosting: setup, parking, signage, staff, first aid, weather plan - each a checkbox with an owner and a one-line `why`. It is a follow-up card, not a blocking dialog.
- **Event history** rows in the card: date, offering, guests, gross, labour, standing change and net, with the margin on each row.
- **Receipt** stays in the dialog: guests, gross, standing bonus, labour, net, and the standing change, with `Open checklist` and `Host another`/`Done`.
- **Refusal cards**: out of season -> `See other offerings`; policy -> `Get covered`; crew -> `Reduce headcount` or `Hire crew`; each keeps the chosen headcount instead of resetting it.
- **AI cockpit strip**: `offering u_pick · 24 guests · gross $480 · labour $132 · net $348`, with any refusal named and linked to its call.

## Data and server needs

- Project the offering catalogue (id, label, price per head, labour minutes per head, max heads per day, season window, standing delta) into a typed view; it is currently a private engine constant (`diversified-enterprises.ts:33-77`).
- Project this year's events (id, day, offering, heads, revenue, labour) from `extendedSystems.diversified` instead of the untyped `diversified` slice (`protocol.ts:2444`), and expose today's booked heads and owner hours.
- Publish the non-crop policy status and the coverage level it provides, so the 20-guest banner is state, not a guess (`programs.ts:1102-1126`).
- Return the full event breakdown from `offer_agritourism`: gross, standing factor, labour, net and standing delta (`diversified-enterprises.ts:571-612` currently returns revenue only).
- Add `enroll_non_crop_policy` to `action-catalog.ts` with its fields, so the gate has a fix path.
- Keep the standing multiplier, labour rate, season windows and the policy threshold in the engine; the UI displays them.

## Accessibility

- Keyboard path: Agritourism card -> offering row -> headcount stepper -> review -> receipt -> checklist.
- Season and status use a word plus an icon (`open`, `closed until day 250`), never colour alone.
- The headcount control has plus/minus buttons and a text input, both labelled `Headcount, 24 guests`.
- Estimates are labelled "estimate" and money is consistently `$480.00`; the standing line is `x1.02` with its band word.
- Reduced motion disables the event-day fill animation; the checklist stays fully usable.
- At 360 px the offerings list stacks in one column and the host dialog becomes a bottom sheet with sticky confirm; the stepper, checkboxes and policy button keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has seasons, a barn and fields, and that an insurance policy is a document you buy.
- **Likely misconception:** anyone can visit any time for free. An event needs a season window, capacity, staffing and - above 20 guests - an active non-crop policy, so the host dialog must surface all four.
- **First success:** host one small hayride-like offering within season and under the policy threshold, read the settlement, and tick the checklist.
- **Teaching order:** choose an offering, check the season and capacity, staff it, pass the policy gate, host, then read gross versus labour.
- **Safe practice:** the first offering is small and under the policy threshold, with a coach marking the checklist.

## Usability risks

- **Hosting out of season** - prevention: closed offerings are disabled with the next window; recovery: `See other offerings`.
- **Setting a large headcount without a policy** - prevention: the stepper flags the 20-guest crossing with `Get covered` beside it; recovery: the refusal keeps the headcount and offers `Reduce to 20` or `Get covered`.
- **Overbooking crew against farm chores** - prevention: the staffing line shows owner hours against the day's cap and the harvest order; recovery: `Reduce headcount` or `Hire crew`.
- **Reading gross as profit** - prevention: gross and labour are separate lines in the dialog, the receipt and the journal; recovery: the history row shows the margin.
- **Trust risk: the standing bonus read as a fixed rate** - prevention: standing and multiplier are separate figures labelled `changes with standing`; recovery: the history row sets the standing change beside the gross.
- **A refused event that resets the form** - prevention: the refusal is a card over the unchanged form; recovery: the fix button edits the same headcount.

## Emotional experience and pacing

- **Before:** festive optimism as the season window opens.
- **During:** busy event-day energy - checklist, parking, staff, weather.
- **After:** community goodwill and a clean margin; a wince if labour outran the gate.
- **Peak and ending:** the gates opening on a full guest count is the peak; the history row with the standing change is the ending. Remove the feeling that guests appeared from nowhere.

## Juice and feedback moments

- **Event hosted** (level 3): the gate opens, guest icons fill the field and the gross posts; reduced motion: instantly filled count and gross; sound: crowd murmur, opt-in.
- **Checklist complete** (level 1): each task ticks with its owner beside it; reduced motion: same; sound: none.
- **Policy banner** (level 1): the banner flips to green when coverage is active; reduced motion: instant flip; sound: none.
- **Settlement** (level 2): gross and labour post as separate lines and net counts up; reduced motion: final lines; sound: register chime, opt-in.

## Open questions

- Is a pumpkin patch or a hayride the better first offering for a student?
- Should weather cancel an event, and how fair is that if it does?
- Do standing bonuses feel earned, or does the multiplier make gross feel arbitrary?

## Acceptance criteria

- [ ] A student can host an event without reading JSON or a tool name.
- [ ] Out-of-season offerings and over-limit headcounts are refused with the reason and the fix.
- [ ] The non-crop policy requirement is visible before the player sets a large headcount.
- [ ] Gross revenue and labour are shown as separate numbers before and after the event.
- [ ] Standing's effect on gross is explained in one sentence.
- [ ] The event result appears in the journal/inbox and event history.
- [ ] A refused event leaves cash and standing unchanged.
- [ ] No raw tool name, JSON or offering id appears on the card or host dialog; offerings are named by their season and price per guest.
- [ ] Every number is bounded and unit-labelled: headcount is whole and capped by capacity, and gross, labour and net carry $ with an "(estimate)" tag before the event.
- [ ] Current state sits beside the choice: policy status, season window and expected crowd are visible while the headcount changes.
- [ ] The host dialog ends in an in-dialog receipt with gross, labour and net as separate lines.
- [ ] A 360 px render of the card and host dialog has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The offering catalog, per-guest prices and season windows are catalog data.
- The standing-to-gross multiplier, phase income cap and labour rates are engine calibration.
- Non-crop policy encoding and the 20-guest threshold check are engine rules.
- Owner-hour conflict resolution comes from the labour system.
