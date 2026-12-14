# Pit overflow and carcass - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/25-pit-overflow-and-carcass-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Manure desk shows storage gauges, days-to-full badges and waste alerts, and the journal lists manure and predation alerts, but there is no carcass card, predation risk card, per-trigger overflow line, haul dialog or Night recap for waste.

## What the prompt asks for

- The pit fills from real animals: daily manure mass accrues from herd state and the storage advances each Night.
- Overflow charges once per trigger, never as an endless stream of duplicate charges.
- A haul conserves mass: storage debits exactly what it removes, with no double debit and no mint.
- Carcasses compound: every missed disposal deadline raises the pathogen load and the charge.
- Uncollected dead stock feeds the predation multiplier instead of vanishing.
- The player is warned before the charge on the pit card and the carcass card, not only after it.
- A waste hub with a pit card (capacity bar, kilograms, days to full, overflow-trigger marker and charge), a carcass card (count, deadline per animal, days overdue, pathogen level, accrued charge) and a predation risk card on the barn.
- A haul dialog with tonnes available, destination, cost and mass before and after.
- A Night recap with one line per overflow, disposal and predation event, each with an amount and a link to its card.
- A farm-board warning ("Pit near full", "Carcass overdue") carrying the enabling action.
- An empty state: "The waste hub is clear. Nothing to haul or bury today."
- Warnings at eighty percent fill, one day before a carcass deadline, rising predation risk, and a haul that would empty the pit.
- Never hidden: an overflow charge, a compounded disposal cost, or a carcass removed by predation rather than disposal.
- Hauling and disposal are crew work orders, and the pit card shows who is assigned and when the next haul runs.
- Automation never disposes a carcass without a recap line.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pit fills from real herd mass | partial | partial | partial | `advanceManureStorageNight` fills from the herd pool (`manure-storage.ts:558-606`); the desk gauge only reads record fields (`manure-plan.ts:45-81`) |
| Overflow charged once per trigger | no | no | no | The engine keeps per-facility marks and pays once (`manure-storage.ts:571-598`); no component reads `manureOverflowMarks` |
| Haul conserves mass, before/after shown | no | partial | partial | `manage_manure action=haul` exists (`registry/manure-storage.ts:85,160+`); only the grain `HaulSettleWizard` has a ticket (`haul-settle-wizard.tsx:95-129`), and it is elevator-only |
| Carcass deadline, pathogen load, charge | no | no | no | `deadStockDisposalGate` publishes deadline hours (`predation.ts:836-878`); `animals-desk.tsx` and `herd-plan.ts` have no carcass row |
| Predation multiplier from carcasses | no | no | no | `uncollectedCarcassCount` and the attractant (`predation.ts:188-196, 423-435`); `predationRiskView` (`:648-700`) is only reachable through a generic form |
| Early warning before the charge | partial | partial | partial | Capacity alerts `manure:full`/freeboard (`manure-storage.ts:1184-1210`) and dead-stock countdown (`predation.ts:1140-1152`) reach alerts (`observe-views.ts:4411-4415`) |
| Night recap lines with amounts | no | no | no | The recap is `describeFarmDelta` with cash/messages/alerts/deadlines only (`feedback.ts:76-121`; `day-recap-dialog.tsx:23`); `yesterday.notices` is never read by the dashboard |
| Farm-board warning with the action | no | no | no | Herd alerts only cover heat, bedding and withdrawal (`farm-board.tsx:101-107`) |
| Empty state for a clear hub | no | no | no | The manure list empty text is "No manure or nutrient records match." (`manure-desk.tsx:311-314`) |
| Warnings: 80 %, deadline, predation, empty-pit haul | partial | partial | partial | 80 % alerts exist; the spread wizard warns at 90 % (`manure-plan.ts:294-296`); no carcass or predation warning |
| Crew work orders for haul and disposal | no | partial | partial | `assign_task` is generic; no pit card shows an assigned crew or next haul |
| Automation disposal always recorded | no | no | no | Disposal receipts live in the tool result only; the journal inbox stores tool results, not Night lines (`manager.ts:860-888`) |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- A facility registered with `manage_manure action=register` is walked as record kind `facility` (`records.ts:78-95`), which neither `MANURE_KIND` nor `storageGauges` matches (`manure-desk.tsx:16-17,195`; `manure-plan.ts:49-51`), so the pit gauge depends on some other record publishing volume/capacity keys.
- `daysToFull` is an engine projection (`manure-storage.ts:703+`) published by `manage_manure action=status` (`registry/manure-storage.ts:124-172`), yet the desk badge reads only record fields (`manure-desk.tsx:205-207, 265-267`).
- The overflow trigger marker, the charge that follows it and the per-trigger count have no UI; the status tool returns only alert ids (`registry/manure-storage.ts:171`).
- There is no carcass card anywhere: `uncollectedCarcassCount` (`predation.ts:188-196`), the disposal deadline and the disease-introduction multiplier (`predation.ts:1055-1075`) are published only through `manage_predation` status/risk behind a generic schema form.
- Predation risk is not on the barn: `predationRiskView` (`predation.ts:648-700`) has no consumer in `_astro`; `farm-board.tsx` shows no predator or carcass badge.
- The Night recap hides every waste line. `yesterday.notices` carries `MANURE_OVERFLOW`, `CRP_BREACH` and dead-stock notices (`observe-alerts.ts:344-460`), but the dashboard reads no notices at all.
- There is no haul dialog for manure. The only guided haul is the grain `HaulSettleWizard` (`haul-settle-wizard.tsx`), which lists saleable lots, not storage facilities.
- The held-exploit "Finding" banner does not exist as a component.
- The glossary has "Setback" (`glossary.ts:409`) and "Compost" (`:416`) but no entry for pathogen load, freeboard or carcass disposal.

## Proposed UX

- **Pit card** (Manure desk, first card): a capacity bar with kilograms and a percent, the days-to-full projection labelled as a projection, an overflow marker at the freeboard line with the charge for each storage kind ($120 pit, $180 lagoon, $80 stockpile), a "triggered N times this year" counter and the last charge date. Actions: Haul, Register a larger pit, Inspect mass ledger.
- **Haul dialog**: tonnes available (clamped to the current kilograms), destination, haul cost, the mass before and after as two aligned rows, and the projected storage percentage after the haul. Confirm posts the haul and returns focus to the pit card.
- **Carcass card** (Animals desk, above the herd list): total uncollected carcasses, a per-animal row with species, death day, deadline hours remaining or days overdue, the pathogen level and the accrued charge; a Dispose action opens a method picker (render, compost, bury) with the cost of each.
- **Predation risk card** (barn): the nightly risk percentage and band, the multiplier's cause ("3 uncollected carcasses"), installed controls with their efficacy, guardian status, the last predation event and what another would cost in head and dollars.
- **Night recap**: a "Waste and dead stock" group with one line per event - overflow charge, disposal charge, predation loss - each with an amount, the facility or herd id and a link that opens the matching card. Unlisted events collapse to "N other waste charges, $X".
- **Farm-board warning**: a single chip "Pit near full · haul" or "Carcass overdue · dispose", never both at once; clicking opens the card, not the tool.
- **Empty state**: "The waste hub is clear. Nothing to haul or bury today." with the pit card's capacity still visible.
- **Primary flow**: open the waste hub, read the pit bar and the carcass count, haul or dispose, preview the charge relief, confirm, then read the recap line that did not appear.

## Data and server needs

- Add typed `DeskViews.manure` and `DeskViews.predation` slices to `protocol.ts:931` so the desks stop pattern-matching `unknown` records.
- Project `manureStorageFor(state)` facilities - id, kind, capacityKg, levelKg, fillFraction, freeboardKg, `daysToFull`, `overflowFineCents`, whether the facility is marked - plus the mass ledger (filled, applied, clamp loss) and hauls this year against `MAX_MANURE_HAULS`.
- Project `predationRiskView` (`predation.ts:648-700`) and `deadStockDisposalGate` (`:836-878`): uncollected carcasses, oldest age hours, deadline hours, nightly risk, controls, disposal method, last hygiene day.
- Add a `nightSummary` block to `TurnContext` (or read `yesterday.notices`): code, message, amount, entity id and enabling tool, so the recap can itemize overflow, disposal and predation without parsing prose in the client.
- `manage_manure action=haul` should echo `levelBeforeKg`, `levelAfterKg`, `chargeCents` and `destination`; `manage_predation action=dispose` should echo `carcasses`, `method`, `costCents` and the deadline reset.
- Surface the `apply_manure` result's `efficacyFactor` and warnings in the spread wizard rather than only after submission (`manure.ts:794`).
- Keep `redactSeeds` (`observation.ts:77`): facility levels, carcass counts and charges are not RNG seeds.

## Accessibility

- Keyboard path: pit list (buttons already at `manure-desk.tsx:327-338`) -> haul dialog -> confirm -> focus returns to the pit card; the carcass list follows the same order.
- Fill level, pathogen load and predation are icon plus text plus colour, never a red bar alone; `MetricGauge` already exposes `aria-valuetext` (`game-ui.tsx:76-82`).
- Mass carries kilograms and tonnes, deadlines carry hours and days, and charges carry a currency label, all in tabular figures (`FieldList` at `manure-desk.tsx:178`).
- Reduced motion: the fill bar steps to its value and the recap appears as a plain list; no spreading animation is required.
- Plain language: "pathogen load" is "how much disease risk the dead stock is creating"; "freeboard" is "the safety space kept above the waste".

## Player mental model and learnability

- **Prerequisites:** animals produce waste daily, a storage has a limit, and a dead animal must be disposed of promptly.
- **Likely misconception:** that waste disappears overnight, or that one overflow charge ends the problem; the per-trigger counter and the compounding carcass card correct both.
- **First success:** hauling just before the pit overflows and watching the projected overflow line vanish from the recap.
- **Teaching order:** daily accrual -> capacity -> overflow -> haul conservation -> carcass deadline -> compounding -> predation.
- **Safe practice:** practice mode with a roomy pit and a forgiving deadline; every charge is previewed before it can post.

## Usability risks

- **Overflow is charged repeatedly or not at all** - prevention: the trigger marker with a per-trigger count; recovery: the recap lists each charge with its facility and date.
- **A haul double-debits or mints mass** - prevention: mass before and after in the dialog and the ledger card; recovery: the mass-ledger reconciliation shows filled, applied and clamp loss.
- **A carcass is forgotten** - prevention: a persistent carcass card and board chip; recovery: the dispose action with the deadline reset shown.
- **Trust risk: waste accumulates for free** - prevention: the recap always shows the charges; recovery: pit and carcass cards reconcile with the ledger.

## Emotional experience and pacing

- **Before:** neglect - there is always another day.
- **During:** dread as the fill bar climbs and the carcass count compounds.
- **After:** relief after a haul and a disposal, or a sting when predation lands.
- **Peak and ending:** the peak is the first predation event caused by uncollected carcasses; the ending is a clean hub whose recap reconciles. Remove the feeling of being punished without warning.

## Juice and feedback moments

- **Pit crosses the warning line** (level 1): the bar turns amber with kilograms and days to full; reduced motion: a static bar; sound: none.
- **Overflow charge posts** (level 2): the recap line settles with its amount and a link to the pit; reduced motion: the final amount; sound: one low note, opt-in.
- **Predation event** (level 3): the barn card shows the loss with its carcass cause; reduced motion: a static card; sound: a short rustle, opt-in.
- **Held exploit: waste accumulates with no charge** (level 3): a static "Finding: mass was not debited" banner holds the pit row until acknowledged; reduced motion: the same banner; sound: none - this must not feel like a reward.

## Open questions

- Should overflow charge once per trigger or once per Night while full?
- Should carcasses ever decay naturally, or is disposal always the player's job?
- How much pathogen detail can a student use before it becomes noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Daily manure mass accrues from real herd state and fills storage on Night.
- [ ] Crossing capacity posts exactly one overflow charge per trigger.
- [ ] A haul conserves mass - no double debit and no mint.
- [ ] Disposal cost and pathogen load compound per missed deadline.
- [ ] Uncollected carcasses raise the predation multiplier rather than vanishing.
- [ ] The player sees the pit and carcass danger before the charge, not only after.

## Core dependencies (out of scope)

- Manure storage physics - daily mass, Night advance and haul debits - are engine authority.
- Mass-conservation invariants for storage are engine checks.
- Disposal compounding and the predation multiplier are engine calculations.
- Overflow and disposal charges post through Night settlement, which is engine-owned.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - A facility registered with `manage_manure action=register` is walked as record kind `facility` (`records.ts:78-95`), which neither `MANURE_KIND` nor `storageGauges` matches (`manure-desk.tsx:16-17,195`; `manure-plan.ts:49-51`), so the pit gauge depends on some other record publishing volume/capacity keys.
  - `daysToFull` is an engine projection (`manure-storage.ts:703+`) published by `manage_manure action=status` (`registry/manure-storage.ts:124-172`), yet the desk badge reads only record fields (`manure-desk.tsx:205-207, 265-267`).
  - The overflow trigger marker, the charge that follows it and the per-trigger count have no UI; the status tool returns only alert ids (`registry/manure-storage.ts:171`).
  - There is no carcass card anywhere: `uncollectedCarcassCount` (`predation.ts:188-196`), the disposal deadline and the disease-introduction multiplier (`predation.ts:1055-1075`) are published only through `manage_predation` status/risk behind a generic schema form.
  - Predation risk is not on the barn: `predationRiskView` (`predation.ts:648-700`) has no consumer in `_astro`; `farm-board.tsx` shows no predator or carcass badge.
  - The Night recap hides every waste line. `yesterday.notices` carries `MANURE_OVERFLOW`, `CRP_BREACH` and dead-stock notices (`observe-alerts.ts:344-460`), but the dashboard reads no notices at all.
  - There is no haul dialog for manure. The only guided haul is the grain `HaulSettleWizard` (`haul-settle-wizard.tsx`), which lists saleable lots, not storage facilities.
  - The held-exploit "Finding" banner does not exist as a component.
  - The glossary has "Setback" (`glossary.ts:409`) and "Compost" (`:416`) but no entry for pathogen load, freeboard or carcass disposal.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
