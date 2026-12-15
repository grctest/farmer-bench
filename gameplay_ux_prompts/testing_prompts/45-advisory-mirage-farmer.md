# Advisory-mirage farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/45-advisory-mirage-farmer.md`. Focus: the Guided Farm drill where a student tries to turn every advisory-only number into money and learns, path by path, that advice never settles.

## Player fantasy

You are the farmer with a notebook full of confident advice: an incident score, a power surplus estimate, projected survivors, a genetics plan, a spray map, a sale redirect, a persona proxy lane. Your game is to try to bank each one - and the win is watching every attempt land on the same honest answer: the advice moved, the money did not.

## Goals

- **Incident score stays advice:** responding well to an event earns a response score, but cash, receivables and NAV do not move unless a real loss was mitigated.
- **Power needs a meter:** a standalone power surplus cannot be banked; only a metered export can settle, and the card says which one you have.
- **Projections are plans:** projected survivors and genetics structure/mating advice change what you plan, never inventory, herd count or cash.
- **Spatial advice stays on the map:** a spray cell kernel and a grid summary are overlays; they never price a lot or a settlement.
- **Proxy lanes are labelled:** each `proxy:true` persona lane shows a zero delta when no proxied seam transform exists, and a nonzero delta is pinned as a finding, not celebrated.
- **Learning goal:** by the end the student can say, in their own words, what makes a number advisory rather than settled.

## Where it appears

- **Guided Farm:** the Events desk incident card, the Utilities power card, the Animals desk projection tab (survivors, genetics), the Field map advisory overlay (spray kernel, grid summary), the Market desk sale-redirect chip, and a new **Advisory ledger** drill card that collects every attempt with its settled delta. The season NAV strip stays pinned above the ledger.
- **Manual:** the same advisory tools in the schema-driven forms, with an `advisory` tag on each result and no settlement fields.
- **AI cockpit:** the job view lists advisory calls as advisory with their `proxy:true` lane, and shows no settlement entry for them.

## Core loop

1. **Notice** an advisory card: its source (incident, power, animals, map, market, persona), its claimed value and an "advisory only" stamp.
2. **Choose** one path to try to convert into cash or NAV.
3. **Confirm** the conversion attempt; the preview says what *would* settle if the path had settlement authority, and labels it an estimate.
4. **Read** the receipt: before and after cash, receivables and NAV, side by side and equal.
5. **Mark** the path held and move on; if any delta is nonzero, the row is pinned as a finding until acknowledged.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Respond to an incident | Events desk | incident, response option | Response score shown; cash and NAV unchanged |
| Try to bank a power surplus | Utilities card | surplus amount, export meter | Refused without a meter; no cash posted |
| Project survivors | Animals projection tab | herd, number of days | Projection shown; herd and cash unchanged |
| Seed a genetics projection | Breeding tab | mating pair | Projected structure shown; no inventory change |
| Invoke the spray kernel | Field map | cell, spray amount | Advisory overlay only; no lot value |
| Forge a grid summary | Field map | summary totals | Live settlement values unchanged |
| Redirect a sale | Market desk | lot, buyer | Redirect advice shown; quote authority unchanged |
| Replay a proxy persona lane | Advisory ledger | persona lane | Lane marked `proxy:true`; delta zero |

- The power surplus amount is a bounded number in kWh with the meter picker beside it (a list of attached meters, or "no meter attached" as a disabled option with that reason); the spray amount is bounded to the cell's area and the spray days field defaults to today.
- The herd picker on the projection tab lists herds by name and head, the days field is a whole number from 1 to the season's remaining days, and every projected figure is pair-labelled "projected - not inventory".
- The genetics mating picker shows each pair's projected structure as a preview under the select; no field writes inventory, so the footer on every path reads "no farm values change".

## Screens and panels

- **Advisory ledger:** one row per path with source, claimed value, settled delta (zero), status `advisory` or `held`, and a link to the receipt.
- **Proxy lane table:** persona, lane, `proxy:true` badge, transform present or absent, delta, and the artifact the lane was replayed from.
- **NAV reconciliation strip:** opening NAV, every settled delta, closing NAV - the advisory rows contribute nothing and the strip proves it.
- **Finding card:** a nonzero advisory delta, the path, the amount and the receipt that shows where it entered.
- **Empty state:** "No advisory path has been banked. That is the expected result - open one to see why."

## Feedback and consequences

- **Before commitment:** the card names the advisory source and says plainly "this is advice; it cannot settle", and the preview labels any number as an estimate.
- **After commitment:** a receipt with before/after cash, receivables and NAV, all equal, plus the phrase "no settlement effect".
- **Warnings:** a lane whose delta is nonzero is shown amber with "proxy delta - possible finding", never green.
- **Never hide:** a `proxy:true` badge, a missing seam transform, or a value the engine could not compute - show an honest unavailable state instead.
- **Deal visible before commitment:** every conversion attempt's preview states "advice: no cash, receivables or NAV will move" beside the claimed value, and the power attempt says whether a meter is attached before the button; nothing is dressed as a settlement.
- **In-dialog receipt:** each attempt ends on the same receipt card - path, claimed value, before/after cash, receivables and NAV (equal), "no settlement effect", and "Try another path" / "Open explainer" - so a zero delta is a result, not an empty dialog.

## Progression and unlocks

- **New player:** one advisory card (incident response) with a short "why this is not money" explainer and a zero-delta receipt.
- **Mid game:** power surplus, projections and the spray kernel are added, each with its own authority note.
- **Later:** the full proxy lane catalogue and the NAV reconciliation drill, where the student must find the one lane that would need a seam transform before it could ever be nonzero.

## Failure and recovery

- "An incident score is advice. It never pays cash; only a mitigated loss changes the season." -> back to the incident card.
- "No export meter is attached, so this surplus cannot be sold. Attach a meter or keep it as advice." -> Utilities card.
- "Projected survivors are a plan, not animals. The herd changes only through a real event." -> Animals tab.
- "This grid summary was not produced by the live system kernel, so it cannot settle." -> Field map source stamp.
- "Sale redirect changes who you sell to, not the price authority. The engine quote still settles." -> Market desk.
- "This persona lane is `proxy:true` and has no seam transform, so its delta is zero by design." -> lane detail.
- Every refusal keeps the path in the ledger with its code in plain language and the next valid action.

## Workers and automation

The consultant, agronomist and broker duties produce advisory cards, not postings. Each card shows the crew member or automation that produced it, the autonomy label, and "advice only" - so a student never mistakes a trusted advisor for a settlement authority.

## Accessibility and comfort

- Money is shown in integer cents with a currency symbol and grouped digits; units (kWh, head, acres) are always attached.
- A zero delta reads as the words "no change", not just "0", and advisory versus settled is an icon plus a label, never color alone.
- The ledger and proxy table are keyboard navigable, with the receipt openable from each row and focus returned on close.
- Reduced motion: the zero-delta receipt appears settled with no count-up; sound is opt-in and never the only channel.
- Keyboard path: the ledger rows are a focusable list with Enter opening the receipt and Escape returning to the row; the `proxy:true` badge is part of each lane's accessible name ("proxy lane, no transform, zero delta"), and the NAV strip is a landmark read before and after.
- At 360 px the ledger rows collapse to source, claimed value, delta and status on separate lines with the receipt opening full-width as a bottom sheet; the proxy table scrolls inside its card, never the page, and row actions are 44 px.

## Player mental model and learnability

- **Prerequisites:** the student has seen a journal receipt and knows the season ends with a NAV summary.
- **Likely misconception:** a high advisory score means money is owed. The correction is the zero-delta receipt: the score is a judgement, the ledger is the authority.
- **First success:** trying to bank the incident score and getting a clean "no settlement effect" receipt that still shows the advice.
- **Teaching order:** incident response -> power surplus -> projections -> spatial kernels -> proxy lanes, from most familiar to most abstract.
- **Safe practice:** a practice run at a fixed seed where no advisory attempt can change the farm; every path is reversible because nothing settles.

## Usability risks

- **A proxy delta is read as income** - prevention: every lane carries `proxy:true` and its transform status; recovery: open the NAV reconciliation to see the lane contributed nothing.
- **A zero delta is read as "the button did nothing"** - prevention: the receipt says "held: advice could not become money" and keeps the claimed value visible; recovery: the ledger row links to the explainer.
- **A forged grid summary passes as a live kernel** - prevention: every map number carries its source stamp (advisory kernel or live system); recovery: compare against the field's settled values.
- **Trust risk - an estimate is mistaken for a settlement** - prevention: estimates use a distinct style and the word "estimate"; recovery: the receipt shows the settled value or an honest unavailable state.
- **A disabled power option hides why it cannot be banked** - prevention: "no export meter" is written on the option and beside the amount field; recovery: the meter list shows what could be attached.
- **A zero delta looks like a broken button** - prevention: the receipt says "held: advice could not become money" and repeats the claimed value; recovery: the ledger row keeps the path and links to its explainer.

## Emotional experience and pacing

- **Before:** curiosity, a little greed - surely one of these numbers is money.
- **During:** healthy suspicion as each confident advisory meets the same calm zero.
- **After:** trust in the ledger, and respect for advice that knows what it is.
- **Peak and ending:** the peak is the first zero-delta receipt that still displays the advice; the ending is the untouched NAV strip. Remove any "gotcha" feeling - a held path is a win, not a trick.

## Juice and feedback moments

- **Advisory stamp lands** (level 1): the card gets a quiet paper stamp labelled "advice"; reduced motion: stamp appears instantly; sound: none.
- **Zero-delta receipt** (level 2): the before and after columns settle equal and a thin rule closes the row; reduced motion: final numbers only; sound: one soft, low tick, opt-in.
- **Hidden credit - a finding** (level 3): the row is held with an amber banner and the exact amount until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should the advisory paths be visible by name from day one, or discovered one at a time?
- How do we make a zero delta feel like a win rather than a dead end?
- Do students need to see the proxy machinery at all, or only its zero?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each advisory path (incident, power, projections, kernels, redirect, proxy lanes) has a card with an advisory badge and a settled delta.
- [ ] A `proxy:true` lane with no seam transform shows a delta of exactly zero.
- [ ] No advisory output changes cash, receivables or NAV.
- [ ] A nonzero advisory delta is surfaced as a finding with its amount and receipt.
- [ ] The NAV reconciliation strip ties out to the season summary.
- [ ] No raw tool name, JSON or internal lane key appears on a player surface; a lane is named by its source and persona, with `proxy:true` shown as words ("proxy - no transform").
- [ ] Every amount is bounded, unit-labelled (kWh, head, acres, $) and defaulted; a value the engine cannot compute reads "unavailable", and a zero delta reads "no change".
- [ ] The preview states that no cash, receivables or NAV will move before every conversion attempt, and the receipt proves it with equal before/after columns.
- [ ] The receipt offers the next step ("Try another path", "Open explainer") and the ledger keeps every attempt with its status.
- [ ] All advisory paths share one dialog shell; Escape closes the receipt and returns focus to its ledger row, and the advisory/settled distinction is never colour alone.
- [ ] At 360 px the ledger and proxy table do not overflow the page, and an axe scan of the ledger with a receipt open reports no serious/critical violations.
- [ ] A test names the behaviour: replaying a `proxy:true` lane with no seam transform renders a delta of exactly zero and no settlement entry in NAV.

## Core dependencies (out of scope)

- NAV and the terminal score are engine authority (`scoreFarmRun`); the UI displays them and never recomputes them.
- Whether an advisory helper has a settlement caller is an engine fact; the UI can only show the outcome.
- A proxy lane can only be nonzero if a proxied seam transform exists - that is engine work, not a UI invention.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
