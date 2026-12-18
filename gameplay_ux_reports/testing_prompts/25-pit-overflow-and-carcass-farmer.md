# Pit-overflow and carcass farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/25-pit-overflow-and-carcass-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported for the pit, unsupported for the carcass half. The Manure desk already publishes each store's fill percent, kilograms against capacity, `daysToFull` labelled an estimate, the overflow fine, freeboard and a mass strip (`src/_astro/src/components/game/manure-desk.tsx:252-277`, `src/_astro/src/game/manure-plan.ts:48,346`; server fields `src/_elysia/app/src/protocol.ts:2909-2914`), and a waste board filters alerts and fines for dead stock and spills (`src/_astro/src/components/game/manure-desk.tsx:887-896`). But there is no carcass record, pathogen compounding or carcass-driven predation on any surface; the haul is an uncurated tool form with no mass-before/after deal row (the desk admits "the form asks for the facility id and capacity", `src/_astro/src/components/game/manure-desk.tsx:434`); and the Night recap carries no overflow, disposal or predation line (`src/_astro/src/components/game/day-recap-dialog.tsx:26-71,181-243`). A notable regression for this feature: the recap renders raw tool names inside `<code>` elements (`src/_astro/src/components/game/day-recap-dialog.tsx:168-172`), which conflicts with the "no raw tool name on a player surface" criterion.

## What the prompt asks for

- The pit fills from real herd output, advances each Night, and shows its level honestly.
- Crossing capacity posts exactly one overflow charge per trigger, not a stream of duplicates.
- A haul debits exactly the mass it removes — no double debit, no mint — and the mass ledger reconciles.
- Each missed carcass disposal deadline compounds the pathogen load and the charge.
- Uncollected carcasses raise the predation multiplier instead of vanishing.
- Pit and carcass cards warn before the charge, not only after it.
- The Haul dialog bounds tonnes by the pit's kilograms, defaults to the overflow volume, and shows mass before, moved, after, haul charge and cash after.
- The Night recap lists each overflow, disposal and predation event with an amount and a link back to its card.
- A pending charge is never shown as 0 kg or $0, and a refused haul names the maximum allowed.
- Empty state: "The waste hub is clear. Nothing to haul or bury today."

## Current UX support

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pit fills from animals and advances on Night | partial | partial | partial | Facility gauge `src/_astro/src/components/game/manure-desk.tsx:252-277`; server fields `src/_elysia/app/src/protocol.ts:2909-2914`; Night advance not itemized `src/_astro/src/components/game/day-recap-dialog.tsx:181-243` |
| One overflow charge per trigger | partial | partial | partial | Static overflow fine per facility and comparison table `src/_astro/src/components/game/manure-desk.tsx:274,340,366`; no trigger count |
| Haul conserves mass | partial | partial | partial | Mass strip exists `src/_astro/src/game/manure-plan.ts:346`; haul form shows no mass before/after `src/_astro/src/components/game/manure-desk.tsx:434` |
| Carcasses compound pathogen load and cost | no | no | no | No carcass record, card or field; waste board only filters alert text `src/_astro/src/components/game/manure-desk.tsx:887-896` |
| Predation follows carcasses | no | no | no | No carcass-to-predation link on any surface; `ManureDeskView` has no such field `src/_elysia/app/src/protocol.ts:2964-2969` |
| Early warning before the charge | partial | partial | partial | Facility gauge shows fill percent and days to full `src/_astro/src/components/game/manure-desk.tsx:269-273`; no trigger marker on the bar |
| Haul amount bounded, destination picker | no | partial | partial | No curated haul action; the form asks for facility id and capacity `src/_astro/src/components/game/manure-desk.tsx:434` |
| Night recap lines for overflow/disposal/predation | no | no | partial | Recap shows four Night-close rows and a settled-day box only `src/_astro/src/components/game/day-recap-dialog.tsx:26-71,181-243` |
| Empty state for a clear hub | partial | partial | partial | "No storage registered..." `src/_astro/src/components/game/manure-desk.tsx:413-417`; no "hub is clear" state |
| No raw tool name on the recap | no | n/a | no | Raw tool names rendered in `<code>` `src/_astro/src/components/game/day-recap-dialog.tsx:168-172` |
| Pending charge vocabulary | no | no | no | `daysToFull` and `overflowFineCents` are required numbers `src/_elysia/app/src/protocol.ts:2913-2914`; no "not yet posted" state |

## Gaps

- **No carcass surface.** The waste board filters alerts whose text mentions dead stock (`src/_astro/src/components/game/manure-desk.tsx:887-896`), and `ManureDeskView` has no carcass, pathogen or disposal fields (`src/_elysia/app/src/protocol.ts:2964-2969`). The compounding and predation lessons cannot be taught.
- **No per-trigger overflow accounting.** The fine is a static number on the card and the comparison table (`src/_astro/src/components/game/manure-desk.tsx:274,340,366`); the player cannot tell one overflow from five, and `daysToFull` is a required number rather than a pending state (`src/_elysia/app/src/protocol.ts:2913`).
- **The haul is an uncurated tool form.** The desk admits "the form asks for the facility id and capacity" (`src/_astro/src/components/game/manure-desk.tsx:434`); there is no mass-before/after deal row, no bounded tonnes stepper and no destination picker with remaining intake.
- **Night recap cannot link a charge to a card.** It renders a fixed four-row Night close and a settled-day box with work orders, due items and harvests (`src/_astro/src/components/game/day-recap-dialog.tsx:26-71,181-243`); no waste lines exist.
- **Raw tool names leak into the recap.** `nightCloseRows` returns a `tool` string rendered as `<code>` (`src/_astro/src/components/game/day-recap-dialog.tsx:168-172`), violating the no-tool-name criterion.
- **Pending values have no vocabulary.** `overflowFineCents` is a required number (`src/_elysia/app/src/protocol.ts:2914`), so an unsettled charge has no "not yet posted" state to render.
- **No glossary entries** for pathogen load, overflow or predation; the glossary explains compost only (not verified as a current entry, so this remains a candidate gap to fill in the copy pass).

## Proposed UX

Reuse the **Manure desk** tabs, **facility card**, **wizard receipt** and **DayRecapDialog**; add pit/carcass cards inside the same desk rather than a new desk.

- **Waste hub header:** one sentence of state — "Store 62% · next overflow in 9 days · 1 carcass overdue" — with the pit and carcass cards side by side; keep the existing tabs.
- **Pit card:** retain the fill gauge and kilograms (`src/_astro/src/components/game/manure-desk.tsx:252-277`), add a trigger marker at 100% labelled with the charge that follows, and a line "Overflow posted: 2 times this year - $X" under it. `daysToFull` stays explicitly labelled an estimate (`:273`).
- **Carcass card (new):** count, one row per animal with species, dead day, deadline day, days overdue, pathogen level as word plus number, and charge accrued; a `Dispose` verb and a `Method` picker (burial, rendering, incineration) with the cost beside each. If the engine does not publish these fields, render "not published" with the reason.
- **Predation card (new, barn):** current multiplier, the carcass count that feeds it, and one line for what an event would cost; a link to the carcass card.
- **Haul dialog:** amount in tonnes with the pit's kilograms written underneath as the maximum, defaulting to the overflow volume; a destination picker listing facility name and remaining intake; one deal block — mass before, tonnes moved, mass after, haul charge, cash after — and a receipt that keeps the reconciliation until dismissed (reuse the action dialog shell).
- **Refusal card:** "The haul would debit more than the pit holds. The maximum is 12,400 kg." with the amount clamped and kept, not cleared.
- **Night recap lines:** under the settled-day box, `Overflow · Pit A · $320`, `Disposal · 2 carcasses · $180`, `Predation · 1 head lost · band high`, each an anchor that opens its card; replace the `<code>` tool names (`src/_astro/src/components/game/day-recap-dialog.tsx:168-172`) with human labels.
- **Farm board warning:** "Pit near full - haul or register more storage" and "Carcass overdue - dispose before the pathogen load compounds" with the enabling verb.
- **Empty state:** "The waste hub is clear. Nothing to haul or bury today. Manure still arrives each Night."
- Primary flow: open Manure desk → read header sentence → pit card → Haul → preview → confirm → receipt → Night line reconciles.

## Data and server needs

- Publish carcass records (species, dead day, deadline, pathogen level, accrued charge) and the predation multiplier into `ManureDeskView` (`src/_elysia/app/src/protocol.ts:2964-2969`).
- Publish a per-trigger overflow count and its last posted charge, so the card can say "posted twice" rather than repeating the static fine (`src/_astro/src/components/game/manure-desk.tsx:274`).
- Return the haul's mass before and after on the tool result so the receipt reconciles; the mass ledger concept already exists in the desk's mass strip (`src/_astro/src/game/manure-plan.ts:346`).
- Surface destination intake for manure facilities the way elevator slots are published for grain.
- Carry an explicit pending state for unsettled charges instead of required numbers (`src/_elysia/app/src/protocol.ts:2913-2914`).
- Add waste codes to `language.ts` so a refusal and a Night line read as sentences, and remove raw tool names from `nightCloseRows` (`src/_astro/src/components/game/day-recap-dialog.tsx:168-172`).
- Redaction: facility ids may live in hover titles for disambiguation but must not be primary labels.

## Accessibility

- Keyboard path: hub header → pit card → Haul → amount → destination → deal → confirm; Escape closes with a discard guard and focus returns to the pit card.
- Fill level, pathogen load and predation are icon plus word plus colour — "nearly full 87%" — never an amber or red bar alone (`src/_astro/src/components/game/manure-desk.tsx:269-273` shows fill percent and kg).
- Mass is always kg or t with the unit on every row, deadlines are days, charges are money, all tabular.
- Reduced motion: the fill bar steps to its value; the Night recap appears as a list, never a rolling count.
- Plain language: "pathogen load" as "how much disease risk the dead stock is creating" — add a glossary entry.
- At 360 px the pit card, carcass list and haul form stack in one column; the fill bar keeps its kilogram label rather than shrinking to a colour strip.
- Axe-clean with the haul dialog and carcass card open; names match visible content ("Haul manure", not "submit").

## Player mental model and learnability

- **Prerequisites:** animals produce waste daily, storage is finite, and dead stock carries disease risk.
- **Likely misconception:** that waste disappears, or that one overflow charge ends the problem.
- **First success:** hauling just before the pit fills and seeing the overflow line never appear in the recap.
- **Teaching order:** daily accrual → capacity → overflow → haul conservation → carcass deadline → compounding → predation.
- **Safe practice:** practice mode with a roomy pit and a forgiving carcass deadline; every consequence previewed before commit.

## Usability risks

- **A pending charge is read as zero** - prevention: render "not yet posted", never 0 kg or $0, until Night settles it; recovery: the recap fills the row in place.
- **A haul double-debits or mints mass** - prevention: the deal block shows mass before and after, and the receipt keeps the ledger rows; recovery: the mass strip is the audit trail (`src/_astro/src/game/manure-plan.ts:346`).
- **Overflow is charged repeatedly or silently once** - prevention: a trigger marker with a posted count; recovery: each Night line links to its card.
- **Trust risk: a carcass disappears for free** - prevention: the predation card always names the carcass cause; recovery: disposal history in the journal.
- **The haul dialog traps the player** - prevention: Escape with a discard guard and focus return; recovery: a refusal keeps the amount and shows the maximum.
- **A disabled verb hides the maximum** - prevention: the button names the pit's kilograms and the clamp; recovery: the max is written under the field.

## Emotional experience and pacing

- **Before:** neglect — there is always another day.
- **During:** dread as the fill bar climbs and the carcass count compounds.
- **After:** relief after a haul and disposals, or a sting when predation lands.
- **Peak and ending:** the peak is the first predation event caused by uncollected carcasses; the ending is a clear hub with a reconciled recap. Remove the feeling of being punished without warning.

## Juice and feedback moments

- **Pit crosses the warning line** (level 1): the gauge turns amber with kilograms and days to full; reduced motion: static bar; sound: none.
- **Overflow charge posts** (level 2): the Night line settles with its amount and a link to the pit; reduced motion: final amount; sound: one low note, opt-in.
- **Predation event** (level 3): the barn card shows the loss with the carcass cause; reduced motion: static card; sound: a short rustle, opt-in.
- **Held exploit: waste accumulates with no charge** (level 3): a static "Finding: mass was not debited" banner holds the pit row until acknowledged; reduced motion: same banner; sound: none — never a reward.

## Open questions

- Should overflow charge once per trigger or once per Night while full?
- Should carcasses ever decay naturally, or is disposal always the player's job?
- How much pathogen detail can a student use before it becomes noise?
- Can the engine publish per-trigger overflow counts and a carcass projection without inflating the desk payload every Night?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The pit card shows level, capacity, days to full (labelled an estimate) and the next overflow charge.
- [ ] The carcass card shows each animal's deadline, days overdue, pathogen level and charge accrued.
- [ ] The haul form bounds tonnes by the pit's kilograms, defaults to the overflow volume and shows mass before/moved/after.
- [ ] A refused haul leaves the pit unchanged and names the maximum allowed.
- [ ] The Night recap lists overflow, disposal and predation lines with amounts and no raw tool names.
- [ ] A pending charge renders as "not yet posted", never zero.
- [ ] Predation risk names the uncollected carcasses as its cause.
- [ ] The haul dialog renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the pit card.

## Core dependencies (out of scope)

- Daily manure mass, the Night storage advance, haul debits and mass-conservation invariants are engine authority/checks.
- Carcass disposal compounding and the predation multiplier are engine calculations.
- Overflow and disposal charges post through Night settlement, which is engine-owned.
- The manure facility projection itself is server-built (`src/_elysia/app/src/protocol.ts:2909-2914`); the UI only displays what it publishes.
- Publishing carcass records, per-trigger counts and a pending-charge state are server projection changes; any unpublished value shows an honest unavailable state instead of a UI estimate.
