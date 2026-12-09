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

## Acceptance criteria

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
