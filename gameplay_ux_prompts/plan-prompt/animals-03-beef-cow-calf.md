# Beef cow-calf herd - gameplay UX prompt

> Adapted from `prompts/plan-prompt/animals-03-beef-cow-calf.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Run a breeding herd where every calf is earned twice - once at breeding, once at calving - and where a good bull, good grass and a calm calving season build a herd that grows year over year.

## Goals

- Make breeding a real decision: sire choice, cow age and body condition, heat, and the calving date it implies.
- Make calving the emotional centerpiece: a calving watch, a colostrum timer, and a dystocia prompt that matters.
- Teach the herd's rhythm: pasture rotation, hay and mineral through winter, weaning, culling open cows, replacement.
- Keep economics honest: a calf is worth money at weaning; a cull cow has a quote; a thin or open cow is a cost.
- Let students see genetics pay off across generations, at least as a visible trait trend.

## Where it appears

- **Guided Farm:** a Cattle card on the map with herd head, BCS, calving countdown and alerts; a Herd detail screen; calving-watch and breeding suggestions.
- **Manual:** livestock tools (`buy_livestock`, breeding, gestation, colostrum, health, sale, pasture/manure) with the herd picker.
- **AI cockpit:** herd tool calls, the breeding/sire decision, calving events and cull decisions in the job transcript.

## Core loop

1. **Notice** the herd strip: head, average BCS, cows bred, next calving, pasture days left, hay reserve.
2. **Choose** - move pasture, feed hay and mineral, breed with a chosen sire, assist a calving, give colostrum, wean, sell, cull.
3. **Confirm** with a preview: cost, conception chance, expected calving date, calf value estimate, cull quote.
4. **See** the result: a calving event card, a calf added to the herd, the journal line and the cash or inventory change.
5. **Plan** the next season: the breeding calendar shows which cows are open and when to rebreed.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy breeding stock | Shop > Animals | Head count (6-40), facility | Debits cash at the published per-head price; adds cows to the herd |
| Move pasture | Herd > Grazing tab | Paddock | Rests the old paddock, sets forage for the herd; overgrazing lowers condition |
| Feed hay + mineral | Herd > Feed tab | Hay, mineral | Daily ration; unbalanced feed lowers condition and milk |
| Breed cow | Herd > Breeding tab | Cow(s), sire | Checks age and BCS gate, rolls conception under heat, sets a 283-day gestation |
| Assist calving | Calving watch card | - | Resolves dystocia; unassisted calving can cost the cow and calf |
| Give colostrum | Calf card, urgent | Calf, 2 L | Protects the calf within the 2-day window; missing it lowers calf health |
| Dehorn / castrate / tag | Herd > Routines | Animals | Seasonal routines with labour and welfare effects |
| Wean and sell calf | Herd > Sell tab | Calf, buyer | Posts the calf price by weight/grade |
| Cull cow | Herd > Sell tab | Cow, buyer | Quote from condition and reproductive status (open cow earns less) |

- **Control notes:** cow and sire are pickers grouped by eligibility (eligible / low condition / too young) with the reason on each disabled row; head count is a bounded whole number (6-40, default 6); colostrum volume is bounded in litres (default 2 L) with the 2-day window as a live countdown.

## Screens and panels

- **Herd header:** head count, average BCS, cows bred / open, calving countdown, health and welfare chips.
- **Tabs:** Grazing, Feed, Breeding, Calving, Calves, Sell, History.
- **Grazing:** paddock cards with forage level, rest days and a rotation timeline; heat (THI) badge.
- **Breeding:** a calendar strip, per-cow rows (age, BCS, last calving, days open, eligible / not eligible with reason), a sire picker showing EPDs in plain language ("easier calving", "heavier weaning weight").
- **Calving watch:** a countdown list of cows due within 10 days, a big "Assist calving" button when a calving starts, and the colostrum timer on each newborn calf card.
- **Calves:** each calf as a mini-card with weight, health, colostrum status and wean-ready chip.
- **Sell:** calf grade quote and cull-cow quote, with the reason ("open 96 days") shown.
- **Empty state:** "No herd yet. Buying 6-40 cows starts your breeding herd; you will also need pasture and winter hay."

## Feedback and consequences

- **Before commitment:** sire EPD summary, conception chance band, expected calving date, hay needed through winter, sale quote.
- **After commitment:** calving event card with cow and calf outcome, colostrum reminder, journal lines, cash lines.
- **Warnings:** heat window (conception down), cow below BCS threshold, dystocia in progress, colostrum window closing, pasture overgrazed, hay running low.
- **Losses are visible:** a lost calf shows the cause ("dystocia, unassisted") and what would have helped.
- **The deal before the button:** the breed dialog shows the conception band as an estimate beside the sire's plain-language EPDs and the expected calving date; the sale dialog shows cash before -> after with the calf grade and weight it assumes.
- **Receipt in the dialog:** breeding, calving and sales end on a receipt line (bred: cow and sire, expected date; sold: weight, grade, price) with the money lines and "Do another", rather than a closing toast.

## Progression and unlocks

- **New player:** "Buy your first cows" -> "Breed a cow" -> "Calve a calf" -> "Wean and sell a calf".
- **Mid game:** sire EPD details, the calving watch and the cull recommendation unlock after the first calving.
- **Later:** multi-herd management, replacement heifer tracking and the genetics trend chart unlock as the herd grows.

## Failure and recovery

- "Cows must be at least 450 days old and BCS 2.5 to breed." -> "Feed up or wait".
- "This pasture is overgrazed. Move the herd or supplement hay." -> "Move herd".
- "Colostrum must be given within 2 days of birth." with a live countdown -> "Give colostrum".
- "A calving is in trouble. Assist now or risk the cow and calf." -> "Assist calving".
- "This cow is open (no calf) and in low condition. Culling is recommended." -> "Get cull quote".
- Every refusal is kept in the journal with the next valid action.

## Workers and automation

- Chores (feeding, pasture moves, calving checks, health observation) become work orders assignable to crew; the crew panel shows who covers what.
- The vet contractor appears as a callable service with a fee, and calving assistance can depend on a worker being available.
- AI mode: the cockpit shows the model's breeding and culling decisions with the reasons it cited.

## Accessibility and comfort

- Keyboard path from map to herd to tabs; calving assist is reachable with a single focusable button and a confirm dialog.
- Gestation countdowns are text ("12 days"), never only a progress ring.
- THI and BCS have text descriptions ("heat stress - moderate") alongside numbers.
- Timers do not flash or play audio by default; optional sound cues respect settings.
- Reduced motion disables the calving animation.
- At 360 px the per-cow breeding rows collapse to stacked cards with no horizontal overflow; "Assist calving" stays a 44 px target inside the calving-watch alert.
- Axe is clean for serious/critical issues with the calving-assist dialog open; its accessible name matches the visible "Assist calving" label.

## Player mental model and learnability

- **Prerequisites:** the student knows a herd is a group of animals with ages and a breeding cycle, and that a calf is worth money at weaning.
- **Likely misconception:** breeding is one click and a calf follows. Conception depends on age, BCS and heat, so the breeding tab must show the gate and the conception band, not just a "Bred" stamp.
- **First success:** breed one eligible cow, follow the calving countdown to a live calf and give colostrum inside the 2-day window.
- **Teaching order:** pasture and winter hay, breeding gates, calving watch and assist, colostrum, weaning and cull decisions.
- **Safe practice:** the guided chain "Buy cows -> Breed -> Calve -> Wean and sell" runs on a starter herd before genetics and multi-herd choices appear.

## Usability risks

- **Missing the colostrum window** - prevention: an urgent timer on every newborn calf card and a herd alert; recovery: the calf card shows the health cost and the next best action.
- **Breeding an ineligible cow** - prevention: the cow row states the age/BCS reason and disables the action; recovery: the row links to feeding up or waiting.
- **Reading a conception band as guaranteed** - prevention: the band is labelled an estimate beside the sire EPDs; recovery: the breeding calendar lists open cows for rebreed.
- **Assisting a calving too late** - prevention: the dystocia prompt is loud with a single focusable button; recovery: the event card names the cause and what would have helped.
- **The sire's calving ease shown as a precise promise** - prevention: EPDs stay in plain language with a direction sign and the conception band is labelled estimate; recovery: the breeding calendar lists the open cows for rebreed.
- **A missing pasture or hay reserve rendered as zero** - prevention: "not measured" is shown instead of 0 when a paddock has no forage reading; recovery: the grazing tab offers a walk-over estimate clearly labelled as such.

## Emotional experience and pacing

- **Before:** stewardship - a herd that needs grass, hay and patience.
- **During:** tension at calving watch, calm routine at pasture moves and feeding.
- **After:** pride when a healthy calf stands, and grief made honest when a calf is lost with a named cause.
- **Peak and ending:** a successful calving with colostrum given is the peak; the weaning sale is the ending. Remove any feeling of randomness - every loss shows its cause.

## Juice and feedback moments

- **Calving event** (level 3): the calf card appears with its weight and the colostrum timer starts; reduced motion: static card with the timer; sound: none by default.
- **Calf weaned and sold** (level 2): the calf card leaves the herd and the price posts by weight and grade; reduced motion: instant list update; sound: opt-in chime.
- **Dystocia assist** (level 1): the button resolves with an outcome line naming cow and calf; reduced motion: same; sound: none.

## Open questions

- How many cows can a first-year student track before the herd rows stop being readable?
- Should a lost calf get a short memorial beat, or is a plain journal line kinder?
- Does the genetics trend chart teach anything before the third generation, and is it worth showing earlier?

## Acceptance criteria

- [ ] A student can buy, feed, breed, calve, wean and sell without reading JSON or a tool name.
- [ ] Breeding, calving assist, colostrum and sale each have a preview and confirmation where irreversible.
- [ ] Calving and sale outcomes land in the journal/inbox and can be inspected.
- [ ] A cow's eligibility to breed shows the age/BCS reason when blocked.
- [ ] Sire choice shows plain-language EPD differences and a conception-risk band.
- [ ] The colostrum window is a visible, urgent timer with one action.
- [ ] Heat stress is shown before it silently reduces conception.
- [ ] Open or low-condition cows get a cull recommendation with a quote.
- [ ] A calf sale and a cull-cow sale show distinct grades and prices.
- [ ] Pasture rotation and hay reserve are visible and actionable.
- [ ] A failed action changes nothing and names the next step.
- [ ] Every number (head count, BCS, litres, days) is bounded, unit-labelled and defaulted; conception chance is labelled an estimate, never a promise.
- [ ] The breed and sell dialogs show cash before -> after and the consequence (calving date, calf value) before commitment.
- [ ] Calving and sale results end on an in-dialog receipt and also land in the journal/inbox.
- [ ] Disabled rows (ineligible cow, overgrazed paddock, closing colostrum window) each state their reason in text beside the control.
- [ ] A test would fail if the colostrum countdown disappeared or if a calf loss stopped naming its cause.

## Core dependencies (out of scope)

- Conception, gestation-loss, dystocia and growth curves are engine calibration.
- Calf and cull grading and buyer prices are catalog/engine truth.
- Pasture growth, THI weather and predation come from environmental systems.
- Genetics/EPD effects on offspring are engine rules; the UI only visualizes their direction.
