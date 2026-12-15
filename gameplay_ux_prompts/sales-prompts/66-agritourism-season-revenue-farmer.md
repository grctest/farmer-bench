# Agritourism season revenue - gameplay UX prompt

> Adapted from `prompts/sales-prompts/66-agritourism-season-revenue-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Open the farm gates: host a pumpkin patch, hayrides, a farm dinner or a school visit, fill the season with happy guests, earn goodwill in town and turn the farm's scenery into real income - while keeping the event safe, staffed and insured.

## Goals

- Make offerings discoverable and seasonal: each offering has a season window, a guest capacity and a headline price.
- Make the gates fair and explicit: no event out of season, no large crowd without an active non-crop policy.
- Make the money clear: gross revenue scaled by community standing, with labour posted separately so the margin is honest.
- Make the day-of experience feel real: a checklist of setup, staffing and safety tasks before the gates open.
- Teach the tradeoff between event revenue and farm chores through owner-hour conflicts.

## Where it appears

- **Guided Farm:** an "Agritourism" card on the farmstead map, an Offerings calendar and a Day-of-Event checklist.
- **Manual:** More Tools > Diversification with the offering tool, headcount input and policy status.
- **AI cockpit:** an event job view showing the offering chosen, the gate checks, the gross and labour postings and any refusal.

## Core loop

1. **Notice** the seasonal offering window and the expected crowd on the calendar.
2. **Choose** an offering and a headcount that fits capacity and policy.
3. **Confirm** the event with a preview of gross, standing bonus and labour cost.
4. **Run** the event: complete the setup checklist and see the settlement.
5. **Review** cash, standing and the next window.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View offerings | Agritourism card | - | Lists offerings, seasons, prices and guest limits |
| Host an event | Offering card > "Host" | Offering, headcount, day | Posts the standing-scaled gross and the separate labour posting |
| Buy non-crop policy | Insurance cabinet > "Non-crop policy" | Coverage, sum insured | Encodes a policy that enables large crowds |
| Staff the event | Day-of checklist | Crew, hours | Reserves crew and warns about owner-hour conflicts |
| Set up the site | Day-of checklist | Tasks (hayride, signage, parking) | Marks the event ready to open |
| Review results | Event history | - | Shows gross, labour, standing change and margin |
| Pick an offering | Offerings calendar > offering tile | Only in-season offerings enabled; closed ones greyed with the next window | Prefills capacity, price per guest and season |
| Set headcount | Host dialog > Headcount | Stepper, 1 to the offering capacity, default the expected crowd; above 20 without a policy it is flagged before Review | Recomputes gross, standing bonus, labour and net |
| Choose coverage | Insurance cabinet > Coverage | Select of published coverage levels, default the smallest that covers 20 guests | Shows the premium and the crowd size it enables |

## Screens and panels

- **Agritourism card:** this week's offering, expected guests, weather outlook, policy badge and a "Host" button.
- **Offerings calendar:** season strip with each offering's window, price per guest and capacity band.
- **Host dialog:** offering summary, headcount stepper with a capacity warning, gross estimate, standing bonus line, labour estimate and net.
- **Policy banner:** green "Policy active" or amber "A policy is required above 20 guests" with a "Get covered" button.
- **Day-of checklist:** setup, parking, signage, staff, first aid and weather plan, each with a checkbox and owner.
- **Event history:** rows with date, offering, guests, gross, labour, standing change and net.

## Feedback and consequences

- **Before commitment:** gross estimate, standing multiplier, labour cost and net; a refusal if out of season or over the headcount without policy.
- **After commitment:** journal lines that keep revenue and labour separate ("Agritourism gross $480.00", "Event labour $132.00"), a standing change, and the updated calendar.
- **Warnings:** "This offering is out of season", "More than 20 guests requires a non-crop policy", "This event conflicts with your harvest work order".
- **Never hide:** that standing changes the gross, that labour is deducted separately, or why an event was refused.
- **In-dialog receipt:** hosting ends on a result card in the dialog - guests, gross, standing bonus, labour, net - with a link to the day-of checklist and "Host another"/"Done", not a toast.
- **The deal before commitment:** Review shows gross (with the standing multiplier broken out), labour, net and cash before -> after; the gross is labelled "(estimate)" until the gates close, and a refusal (season, capacity, policy) is stated with its fix before the Host button enables.

## Progression and unlocks

- **New player:** one simple offering (farm stand or hayride) appears once the farm has a field and a barn.
- **Mid game:** larger offerings unlock as standing grows and a policy is purchased.
- **Later:** premium experiences (farm dinners, school programs) and a recurring summer series; the AI cockpit shows a season-to-date revenue chart.

## Failure and recovery

- "This offering is only available in autumn. The next window opens on day 250." -> button "See other offerings".
- "More than 20 guests requires an active non-crop policy." -> button "Get covered".
- "You don't have enough crew for this event." -> button "Reduce headcount" or "Hire crew".
- "The event was refused and nothing was charged." stays in the journal with the reason.

## Workers and automation

- Event staff are crew assigned to setup, guiding, parking and cleanup work orders; the crew panel shows the conflict with farm chores.
- A booking assistant can suggest a headcount that fits capacity and staff; it never hosts an event without confirmation.
- AI mode: the cockpit compares the model's offering choice against the best expected net and flags owner-hour conflicts.

## Accessibility and comfort

- Keyboard path from Agritourism card -> offering -> host dialog -> checklist.
- Season and status use text and icon, not color alone.
- The headcount stepper has plus/minus buttons and a direct text field.
- Estimates are labelled "estimate" and given in a consistent currency format.
- Reduced motion disables the event-day animation; the checklist remains fully usable.
- At 360 px the offerings calendar becomes a list and the host dialog a bottom sheet with a sticky confirm; no horizontal overflow, and the headcount stepper, checkboxes and policy button keep 44 px targets.
- Axe is clean of serious/critical findings on the Agritourism card and host dialog, and the stepper's name matches its visible label ("Headcount, 24 guests").

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has seasons, a barn and fields, and that an insurance policy is a document you buy.
- **Likely misconception:** anyone can visit any time for free. An event needs a season window, capacity, staffing and - above 20 guests - an active non-crop policy, so the host dialog must surface all four.
- **First success:** host one small hayride within season and capacity, complete the day-of checklist and read the settlement.
- **Teaching order:** choose an offering, check the season and capacity, staff it, pass the policy gate, host, then read gross versus labour.
- **Safe practice:** the first offering is small and under the policy threshold, with a coach marking the checklist.

## Usability risks

- **Hosting out of season** - prevention: the offering calendar greys out closed windows and the host button carries the reason; recovery: "See other offerings" for the open ones.
- **Setting a big headcount without a policy** - prevention: the policy banner turns amber at 20 guests in the stepper; recovery: "Get covered" links to the non-crop policy.
- **Overbooking crew against farm chores** - prevention: the staffing step shows owner-hour conflicts with harvest work; recovery: "Reduce headcount" or "Hire crew".
- **Reading gross as profit** - prevention: the host dialog and journal keep gross and labour separate; recovery: event history shows the margin per row.
- **Setting a headcount over 20 without a policy and only learning at Review** - prevention: the stepper flags "20 max without a policy" as it is crossed, with "Get covered" beside it; recovery: the refusal keeps the chosen headcount and offers "Reduce to 20" or "Get covered", not a reset.
- **The standing bonus mistaken for a fixed rate** - prevention: the host dialog shows standing and the multiplier as separate figures with "changes with standing"; recovery: the event history row sets the standing change next to the gross so the next estimate is explainable.

## Emotional experience and pacing

- **Before:** festive optimism as the season window opens.
- **During:** busy event-day energy - checklist, parking, staff, weather.
- **After:** community goodwill and a clean margin; a wince if the labour bill outran the gate.
- **Peak and ending:** the gates opening with a full guest count is the peak; the event history row with standing change is the ending. Remove the feeling that guests appeared from nowhere.

## Juice and feedback moments

- **Event hosted** (level 3): the gate opens, guest icons fill the field and the gross posts; reduced motion: instantly filled guest count and gross; sound: crowd murmur, opt-in.
- **Checklist complete** (level 1): each task ticks with its owner beside it; reduced motion: same; sound: none.
- **Policy banner** (level 1): the banner flips green when coverage is active; reduced motion: instant flip; sound: none.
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
