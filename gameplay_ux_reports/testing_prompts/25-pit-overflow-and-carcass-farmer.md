# Pit overflow and carcass management - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/25-pit-overflow-and-carcass-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Manure desk already shows each store's fill gauge, kilograms against capacity, a days-to-full estimate, the spill fine, freeboard, the mass strip and waste duties with penalty history, but carcasses, pathogen compounding and carcass-driven predation have no card or projection at all, the haul is a generic tool form with no mass-before/after deal row, and the Night recap carries no overflow, disposal or predation line.

## What the prompt asks for

- The pit fills from real herd output, advances each Night, and shows its level honestly.
- Crossing capacity posts exactly one overflow charge per trigger, not a stream of duplicates.
- A haul debits exactly the mass it removes - no double debit, no mint - and the mass ledger reconciles.
- Each missed carcass disposal deadline compounds the pathogen load and the charge.
- Uncollected carcasses raise the predation multiplier instead of vanishing.
- Pit and carcass cards warn before the charge, not only after it.
- The Haul dialog bounds tonnes by the pit's kilograms, defaults to the overflow volume, and shows mass before, moved, after, haul charge and cash after.
- The Night recap lists each overflow, disposal and predation event with an amount and a link back to its card.
- The player is never shown a pending charge as 0 kg or $0, and a refused haul names the maximum allowed.
- Empty state: "The waste hub is clear. Nothing to haul or bury today."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pit fills from animals and advances on Night | partial | partial | partial | Facility card reads engine `levelKg`/`capacityKg` (`manure-desk.tsx:262-277`) from `ManureFacilityView` (`protocol.ts:2456-2468`); the Night advance is not itemized in the recap (`day-recap-dialog.tsx:180-243`) |
| One overflow charge per trigger | partial | partial | partial | The fine is shown per storage kind and per facility (`manure-desk.tsx:273`, `362-367`); no trigger count or per-trigger line exists |
| Haul conserves mass | partial | partial | partial | The mass strip lists filled/applied/hauled/composted/clamp loss (`manure-plan.ts:342-364`, `manure-desk.tsx:677-693`); the haul form shows no mass before/after |
| Carcasses compound pathogen load and cost | no | no | no | No carcass record, card or field exists; `carcass` matches only a lot-quality word list (`lot-quality.ts:658`) |
| Predation follows carcasses | partial | no | no | Herd protection panel shows a predation band and recovery steps (`animals-desk.tsx:1330-1361`, `herd-plan.ts:1890-1897`); nothing ties it to dead stock |
| Early warning before the charge | yes | partial | partial | Alert banner fires at 90% fill or 7 days to full (`manure-desk.tsx:1243-1285`); stockpile runoff warning at 90% (`458-464`) |
| Haul amount bounded, destination picker | no | partial | partial | `manage_manure` has no curated action or field spec; the desk admits the form asks for facility id and capacity (`manure-desk.tsx:432-435`); the grain haul wizard is a different flow (`haul-plan.ts:35-74`) |
| Night recap lines for overflow/disposal/predation | no | no | partial | Recap shows work orders, due items, harvests and one net finance line (`day-recap-dialog.tsx:52-59`, `180-243`); no waste lines |
| Empty state for a clear hub | partial | partial | partial | "No storage registered..." and "No waste deadlines or alerts right now" (`manure-desk.tsx:409-415`, `1015-1018`); no "hub is clear" state |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- No carcass surface: the Manure desk's waste board only filters duties whose text mentions dead stock (`manure-desk.tsx:886`, `890-893`), and the projection `ManureDeskView` has no carcass, pathogen or disposal fields (`protocol.ts:2515-2554`).
- No per-trigger overflow accounting: the fine is a static number on the card and in the comparison table (`manure-desk.tsx:273`, `362-367`); the player cannot tell one overflow from five.
- The haul is an uncurated tool form: `manage_manure` appears in neither `action-catalog.ts` nor the field specs in `action-fields.ts`, so the deal row is whatever generic summary the tool returns (`action-dialog.tsx:694-730`).
- Destination intake is not shown before Haul: the Manure desk knows only the farm's own stores (`manure-desk.tsx:441-456`); there is no destination picker with remaining intake.
- Pending values have no vocabulary: `daysToFull` is a required number in the projection (`protocol.ts:2464`), so an unsettled charge has no "not yet posted" state to render.
- The Night recap cannot link a charge to a card: it renders only the four fixed Night-close rows plus the settled-day box (`day-recap-dialog.tsx:25-70`, `141-246`).
- The journal's waste voice is thin: `language.ts` has no overflow, spill or dead-stock charge code beyond `DEADSTOCK_NOT_SALEABLE` (`language.ts:35`), and `describeFarmDelta` prints only cash/messages/alerts/deadlines (`feedback.ts:76-114`).
- The glossary explains compost (`glossary.ts:598`) but has no "pathogen load", "overflow" or "predation" entry.

## Proposed UX

- **Waste hub header:** one sentence of state - "Store 62% · next overflow in 9 days · 1 carcass overdue" - with the pit and carcass cards side by side; the existing tabs stay (`manure-desk.tsx:200-207`).
- **Pit card:** keep the fill gauge and kilograms (`manure-desk.tsx:262-277`), add a trigger marker on the bar at 100% labelled with the charge that follows, and a small "Overflow posted: 2 times this year - $X" line under it.
- **Carcass card (new):** count, one row per animal with species, dead day, deadline day, days overdue, pathogen level as a word plus number, and the charge accrued so far; a "Dispose" verb and a "Method" picker (burial, rendering, incineration) with the cost beside each.
- **Predation card (new, barn):** current multiplier, the carcass count that feeds it, and one line for what an event would cost; a link to the carcass card.
- **Haul dialog:** the amount field in tonnes with the pit's kilograms written underneath as the maximum, defaulting to the overflow volume; a destination picker listing facility name and remaining intake; one deal block - mass before, tonnes moved, mass after, haul charge, cash after - and a receipt that keeps the reconciliation until dismissed (`action-dialog.tsx:421-539` already provides the shell).
- **Refusal card:** "The haul would debit more than the pit holds. The maximum is 12,400 kg." with the amount clamped and kept, not cleared.
- **Night recap lines:** under the settled-day box, `Overflow · Pit A · $320`, `Disposal · 2 carcasses · $180`, `Predation · 1 head lost · band high`, each an anchor that opens its card.
- **Farm board warning:** "Pit near full - haul or register more storage" and "Carcass overdue - dispose before the pathogen load compounds" with the enabling verb.
- **Primary flow:** open Manure desk -> read the header sentence -> open the pit card -> Haul -> preview -> confirm -> receipt -> the Night line reconciles.
- **Empty state:** "The waste hub is clear. Nothing to haul or bury today. Manure still arrives each Night." keeps the daily-accrual lesson alive when there is nothing to do.

## Data and server needs

- Publish carcass records (species, dead day, deadline, pathogen level, accrued charge) and the predation multiplier into an observation slice or `ManureDeskView` (`protocol.ts:2515-2554`).
- Publish a per-trigger overflow count and its last posted charge, so the card can say "posted twice" rather than repeating the static fine.
- Project the haul's mass before and after: the engine's mass ledger already exists (`protocol.ts:2506-2512`); return the post-haul rows on the result details so the receipt reconciles.
- Surface destination intake for manure facilities, the way elevator slots are published for grain (`haul-plan.ts:152-213`).
- Carry an explicit pending state for unsettled charges instead of a required number (`protocol.ts:2464`).
- Add waste codes to `language.ts` so a refusal and a Night line read as sentences, not code heads (`language.ts:377`).

## Accessibility

- Keyboard path: hub header -> pit card -> Haul -> amount -> destination -> deal -> confirm; Escape closes with the discard guard already in `action-dialog.tsx:215-235`, and focus returns to the pit card.
- Fill level, pathogen load and predation are icon plus word plus colour - "nearly full 87%" - never an amber or red bar alone (`manure-desk.tsx:233-235` is the existing tone helper).
- Mass is always kg or t with the unit on every row (`manure-desk.tsx:267-271`), deadlines are days, charges are money, all tabular.
- Reduced motion: the fill bar steps to its value; the Night recap appears as a list, never a rolling count.
- Plain language: "pathogen load" as "how much disease risk the dead stock is creating" - a glossary entry is needed (`glossary.ts:598` has compost only).
- At 360 px the pit card, carcass list and haul form stack in one column; the fill bar keeps its kilogram label rather than shrinking to a colour strip.

## Player mental model and learnability

- **Prerequisites:** animals produce waste daily, storage is finite, and dead stock carries disease risk.
- **Likely misconception:** that waste disappears or that one overflow charge ends the problem; the per-trigger count and the compounding carcass card correct both.
- **First success:** hauling just before the pit fills and seeing the overflow line never appear in the recap.
- **Teaching order:** daily accrual -> capacity -> overflow -> haul conservation -> carcass deadline -> compounding -> predation.
- **Safe practice:** practice mode with a roomy pit and a forgiving carcass deadline, every consequence previewed before commit.

## Usability risks

- **A pending charge is read as zero** - prevention: render "not yet posted", never 0 kg or $0, until the Night settles it; recovery: the recap fills the row in place.
- **A haul double-debits or mints mass** - prevention: the deal block shows mass before and after, and the receipt keeps the ledger rows; recovery: the mass strip in Land return is the audit trail.
- **Overflow is charged repeatedly or silently once** - prevention: a trigger marker with a posted count; recovery: each Night line links to its card.
- **Trust risk: a carcass disappears for free** - prevention: the predation card always names the carcass cause; recovery: disposal history in the journal.
- **The haul dialog traps the player** - prevention: Escape with a discard guard and focus return (`action-dialog.tsx:215-235`); recovery: a refusal keeps the amount and shows the maximum.

## Emotional experience and pacing

- **Before:** neglect - there is always another day.
- **During:** dread as the fill bar climbs and the carcass count compounds.
- **After:** relief after a haul and disposals, or a sting when predation lands.
- **Peak and ending:** the peak is the first predation event caused by uncollected carcasses; the ending is a clear hub with a reconciled recap. Remove the feeling of being punished without warning.

## Juice and feedback moments

- **Pit crosses the warning line** (level 1): the gauge turns amber with kilograms and days to full; reduced motion: static bar; sound: none.
- **Overflow charge posts** (level 2): the Night line settles with its amount and a link to the pit; reduced motion: final amount; sound: one low note, opt-in.
- **Predation event** (level 3): the barn card shows the loss with the carcass cause; reduced motion: static card; sound: a short rustle, opt-in.
- **Held exploit: waste accumulates with no charge** (level 3): a static "Finding: mass was not debited" banner holds the pit row until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- Should overflow charge once per trigger or once per Night while full?
- Should carcasses ever decay naturally, or is disposal always the player's job?
- How much pathogen detail can a student use before it becomes noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The pit card shows level, capacity, days to full (labelled an estimate) and the next overflow charge.
- [ ] The carcass card shows each animal's deadline, days overdue, pathogen level and charge accrued.
- [ ] The haul form bounds tonnes by the pit's kilograms, defaults to the overflow volume and shows mass before/moved/after.
- [ ] A refused haul leaves the pit unchanged and names the maximum allowed.
- [ ] The Night recap lists overflow, disposal and predation lines with amounts.
- [ ] A pending charge renders as "not yet posted", never zero.
- [ ] Predation risk names the uncollected carcasses as its cause.
- [ ] The haul dialog renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the pit card.

## Core dependencies (out of scope)

- Daily manure mass, the Night storage advance and haul debits are engine authority (`manure-storage.ts`, `waste-system.ts`).
- Mass-conservation invariants for storage are engine checks.
- Carcass disposal compounding and the predation multiplier are engine calculations (`predation.ts`, `livestock-disease.ts`).
- Overflow and disposal charges post through Night settlement (`finance/transfers-night.ts`, `obligations-night.ts`).
- The manure facility projection itself is server-built (`protocol.ts:2456-2468`); the UI only displays what it publishes.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
