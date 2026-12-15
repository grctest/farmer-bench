# Diesel - gameplay UX prompt

> Adapted from `prompts/plan-prompt/input-12-diesel.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The fuel truck backs up to your tank and you do the maths in your head: a full load is cheaper per litre, but a full tank is money sitting still - and you never want a combine running dry mid-field. Then the market shock hits and suddenly every litre matters.

## Goals

- Give the player a fuel depot with a tank gauge, capacity and a small reserve they can see.
- Show volume-tier pricing and the delivery fee as a ladder before any purchase.
- Put per-operation burn on the machines and work orders, so fuel is a cost the player can reason about.
- Make supply shocks visible with a price or rationing banner and an expiry date.
- Keep delivery honest: no overfill, no free litres, no stale shock price.

## Where it appears

- **Guided Farm:** `Fuel tank` card under `Machines`; `Diesel` in the Shop; a low-fuel alert on machine cards; a market ticker banner during a supply shock.
- **Manual:** `More tools` -> `Machinery` -> `Buy fuel` / `Inspect tank`; delivery form with litres and the price ladder; machine fuel panel.
- **AI cockpit:** a fuel log with deliveries, burns, shock prices and the model's decisions.

## Core loop

1. **Notice** - a machine card says `Fuel 28%` and the tank gauge is low.
2. **Open the depot** - `640 / 1000 L`, `Reserve 5 L`, next tier at 800 L.
3. **Plan a delivery** - enter 400 L; the ladder highlights the tier and the delivery fee.
4. **Confirm** - `400 L at $1.42/L + $35 delivery = $603`; the tank rises once and cash drops once.
5. **Work** - field operations draw litres from the tank and the work order shows the burn.
6. **React** - a shock banner appears: `Diesel +18% until Day 190`; the player fills before the shock or waits it out.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect tank | Fuel card | - | Level, capacity, reserve, tier, days of work left |
| Buy diesel | Shop or fuel card | Litres | Posts one delivery with tier price and fee |
| Set delivery reminder | Fuel card | Threshold | Inbox alert when the tank drops below it |
| View price ladder | Delivery form | Litres | Tier, price per litre, fee, total |
| View machine burn | Machine card | - | L/hour and the last operation's use |
| View shock | Market ticker | - | Price change, rationing and expiry day |

- **Litres field:** whole litres, min 1, max the tank headroom, with a stepper and quick chips (`100`, `400`, `Fill`); the tier, fee and total update on each change, not on submit.
- **Units:** litres carry `L` (or `gal` per the setting) on the field, the gauge and the history; the money line carries `$` and cents, and the per-litre price keeps exactly the engine's precision rather than a rounded-up display price.
- **Picker over id:** with more than one fuel point the tank is a picker labelled by location and capacity ("Yard tank - 1000 L"), and a delivery in history is opened from its row, never by typing an id.

## Screens and panels

- **Tank gauge:** a vertical gauge with litre labels, the reserve line near the bottom, the current tier marked, and `Days of work at current pace`.
- **Price ladder:** a table - tier, minimum litres, price per litre, delivery fee - with the player's entered volume highlighted.
- **Delivery review:** litres, tier, price per litre, fee, total, tank after; a `Max 360 L` button when the entry would overfill.
- **Machine burn table:** machine, L/hour, last use, fuel now.
- **Shock banner:** `Diesel +18%` or `Rationing: max 60% of usual delivery`, with `Until Day 190` and a countdown.
- **Fuel history:** deliveries and burns by day, with a running balance.

## Feedback and consequences

- **Before delivery:** price per litre, fee, total, the tank after, and whether a shock is active.
- **On delivery:** one journal line, the gauge rises once, and the delivery appears in history with a unique id.
- **On operations:** each work order shows litres used and the remaining tank.
- **On shock:** the banner and the new quote appear together; the old price is never used after expiry.
- **Warnings:** `Tank near reserve - refill before the next operation`, `This delivery would overfill by 40 L`, `Shock price ends in 2 days - wait or fill now`.

- **In-dialog receipt:** after a delivery the review stage stays on screen with the seal, `400 L delivered - $603 settled`, the tier and fee lines, the tank before -> after and cash before -> after, and `Do another`; the journal line is a pointer to it, not the only record.
- **Deal before commitment:** the review always shows litres, tier, price per litre, fee, total, tank after and cash after, plus whether a shock is active and when it expires - the player never learns the fee only after paying.
- **Shock honesty:** an active shock price is labelled with its expiry day wherever it appears, and once it ends the quote is refreshed with the old and new price shown together, never silently reused.

## Progression and unlocks

- Unlocks with the first fuel-burning machine.
- Tutorial 1: read the gauge and refuel. Tutorial 2: read the ladder and see why volume is cheaper. Tutorial 3: react to a shock.
- Later layers: tank expansion, a delivery calendar around shocks, and a `Fuel planner` badge.

## Failure and recovery

- `This delivery would overfill the tank.` Offers the maximum litres and keeps the form filled.
- `Not enough cash for this delivery.` Shows the gap and offers a smaller volume.
- `The shock ended on Day 190 - the quote has been refreshed.` Shows the old and new price.
- `This machine has no fuel - the operation is paused.` Offers `Refuel from tank`.
- A rejected delivery adds no litres and posts no cash.

## Workers and automation

- Deliveries come from a supplier; the player schedules them, and a low-fuel automation rule can create an Inbox reminder.
- Machine operators draw from the tank through work orders; the plan queue shows the expected burn.
- In AI mode the cockpit shows when the model bought fuel, the tier it got and the shock it considered.

## Accessibility and comfort

- The gauge has a numeric value and unit, plus a text status (`Low`, `Reserve`, `Full`).
- Prices show currency per litre and total; volumes show L or gal per the setting.
- The ladder is a real table with headers and keyboard navigation.
- Shock changes are announced as text, not only a ticker colour.
- Reduced motion stops ticker scrolling and shows the banner statically.

- Keyboard path: fuel card -> delivery form -> litres field -> review -> receipt -> `Done`, returning focus to the fuel card; Escape closes the form with a discard guard when litres are entered.
- At 360 px the gauge, ladder and review stack in one column with no horizontal overflow, the stepper and quick chips keep 44 px targets, axe reports no serious/critical violations, and the accessible names match the visible labels (`Litres`, `Delivery fee`, `Tank after`).

## Player mental model and learnability

- **Prerequisites:** the student knows machines burn fuel and that a tank can be refilled.
- **Likely misconception:** filling the tank is always best. The ladder must show the cheaper per-litre tier beside the cash tied up and the tank capacity, so the trade-off is visible.
- **First success:** plan a delivery inside the tank limit, see the tier price and fee, and confirm once.
- **Teaching order:** read the gauge and reserve, read the ladder, deliver within capacity, watch a machine burn, react to a shock.
- **Safe practice:** the delivery form previews litres, tier, fee and total before any cash moves.

## Usability risks

- **Overfilling the tank** - prevention: the review shows tank after and a `Max 360 L` button; recovery: the refusal offers the maximum and keeps the entry.
- **Buying into an expiring shock price** - prevention: the shock banner carries the expiry day and the quote; recovery: the refreshed quote shows the old and new price.
- **Running a machine dry mid-operation** - prevention: a low-fuel alert on the machine card and the reserve line on the gauge; recovery: `Refuel from tank` sits beside the paused operation.
- **An overfill refusal with no next step** - the `Max 360 L` offer appears beside the refusal and the entered litres stay in the field; a refusal that cleared the form would read as "nothing happened".
- **A shock price read as the standing price** - prevention: every quote during a shock carries `until Day 190`; recovery: the expired quote is replaced side by side with the old and new price.
- **An empty tank read as zero cost** - prevention: the gauge shows `0 L` with the reserve line and `Days of work: 0` in words, never a blank; recovery: the delivery form opens with the last tier preselected.

## Emotional experience and pacing

- **Before:** routine maintenance with a budget eye.
- **During:** planning around tiers, fees and a shock - a small market game.
- **After:** confidence, or a wince when the shock ends and the price moves.
- **Peak and ending:** the shock banner is the peak of urgency; the running tank balance in history is the quiet ending.

## Juice and feedback moments

- **Delivery confirmed** (level 2): the gauge rises once and the ladder row settles; reduced motion: instant gauge; sound: none.
- **Shock banner** (level 1): a static text banner with the percent, expiry and countdown; reduced motion: same; sound: none.
- **Machine low fuel** (level 1): the machine card shows the percentage and a refill link; reduced motion: same; sound: none.

## Open questions

- Should the ladder recommend a volume, or only show the tiers?
- Is a shock best taught by a banner, a price history sparkline, or both?
- How many litres of reserve make an operation feel safe without encouraging hoarding?

## Acceptance criteria

- [ ] A student can explain why a larger delivery is cheaper per litre and when not to buy one.
- [ ] The price ladder, fee and total are visible before confirming.
- [ ] Overfilling is refused with the maximum shown, never silently clamped.
- [ ] Machine operations draw from the tank and show their burn.
- [ ] A shock changes the quote while active and stops changing it after its end date.
- [ ] Litres and cash move exactly once per delivery.
- [ ] No raw tool name, JSON or engine id appears on the fuel card, ladder or receipt; the delivery row is opened from history, not typed.
- [ ] The litres field is bounded to the tank headroom, unit-labelled (`L`) and steppable, and the review shows tier, fee, total, tank after and cash after before `Confirm`.
- [ ] Every delivery ends in an in-dialog receipt with the settled total and `Do another`, and the shock quote is labelled with its expiry day.
- [ ] At 360 px the gauge, ladder and review do not overflow horizontally, axe reports no serious/critical violations, and a test names "overfill is refused with the maximum offered, never clamped".

## Core dependencies (out of scope)

- The bulk-discount rates, delivery cost, base diesel price, shock and rationing rules and per-operation burn rates are engine-owned.
- Tank capacity and the reserve are engine state; the UI must display the same numbers the engine enforces.
- Fuel price shocks are part of the market event system.
