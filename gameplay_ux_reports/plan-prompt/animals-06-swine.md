# Swine herd - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-06-swine.md` against the current FarmBench dashboard.

## Verdict

Partially supported - pigs can be housed, fed, quarantined and sold through generic livestock tools, but there is no swine barn screen, ration-completeness card, sow calendar or persistent biosecurity banner.

## What the prompt asks for

- Buy 0-100 swine and assign a nursery/small/commercial finisher facility with capacity and ventilation profile.
- A Swine barn card on the map and a Herd detail screen with Home, Feed, Breeding, Nursery, Health, Sell and History tabs.
- A four-slot ration recipe (grain, soy-meal, roots, mineral): a missing component is unmissable with a Shop shortcut; silage is accepted for one slot only with a protein/mineral warning.
- Water at ~8 L/head/day and a ventilation setting; a gap or overcrowding with poor airflow raises heat risk and mortality.
- Breeding: sow rows (age, BCS, last farrow, days open), 114-day gestation, farrowing countdown, expected litter and a 160-day interval calendar.
- Nursery: piglet lots by weight with a 7 kg wean-ready chip and a 140 kg market target.
- Health: disease cards (ASF/PRRS), a standstill banner with radius and days left, a trace-back lock countdown, a withdrawal list and a DON refusal warning.
- Quarantine for bought-in stock; treatment starts withdrawal.
- Sell graded pork per lb and piglets per head, with a market-weight target and the FCR cost of holding.
- Warnings: soy missing, heat/airflow, water empty, sow overdue, ASF standstill, DON refusal, pen over capacity.
- Biosecurity is a persistent state on every swine screen, not a toast.
- Tutorial chain, sow calendar and biosecurity drills, chores/work orders, automation machine cards, AI decisions with resulting locks.
- Keyboard path, text+icon ration slots, tabular units, chart text summaries, reduced motion and no flashing disease alerts.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy swine and assign facility | partial | partial | partial | `buy-livestock` generic dialog (`buy_livestock` species `swine`, head, housingId); facility profile not shown |
| Swine barn card and Herd detail | no | no | no | `farm-board.tsx` generic herd tile; `selected-entity.tsx` single summary line |
| Herd header: sows, kg, days on feed, ration 4/4, heat | no | no | no | `view-model.ts` `herdTiles` keeps only id/species/head |
| Four-slot ration with missing component | partial | partial | partial | "Feed a herd" over `manage_livestock` (components); `schema-form.tsx` renders raw fields, no 4-slot card or Shop shortcut |
| Water and ventilation | partial | partial | partial | `manage_water` and `feed`/housing actions exist; no barn climate panel |
| Sow breeding calendar and farrowing | partial | partial | partial | `manage_livestock` action=breed and parturition exist; no sow rows, countdown or calendar |
| Wean litter at 7 kg | partial | partial | partial | No nursery UI; only raw `manage_livestock` actions |
| Standstill / trace-back lock banner | partial | partial | no | `report_disease`/`standstill_status` tools exist; locks surface only as alerts text, no persistent banner |
| Quarantine / treatment / withdrawal | partial | partial | partial | `quarantine_herd` and treat exist; `WITHDRAWAL_ACTIVE` is explained post-hoc |
| Graded pork and piglet sales | partial | partial | partial | Generic `manage_livestock` sell and `sell_product`; no grade quote |
| Chores/work orders and automation cards | partial | partial | no | `workforce-panel.tsx` lists workers, no chore binding; automation tools only in More tools |
| AI decisions and resulting locks | no | no | no | `AIScreen.tsx` raw log; transcript lists tool names only |

## Gaps

- `view-model.ts` discards `avgWeightKg`, `healthPct`, `feedReserveKg`, `welfare`, `breeding` and heat fields from `HerdObservation`.
- `selected-entity.tsx` has no recipe card, sow rows, nursery lots or biosecurity banner.
- `action-catalog.ts` has no swine verbs; `manage_livestock` feed exposes component fields without a completeness indicator.
- `journal-panel.tsx` Alerts tab is plain text; a standstill lock cannot persist across screens or block Sell visibly.
- `action-dialog.tsx` previews do not show missing-ration consequences, litter expectation or grade/price.
- `suggestions.ts`/`tutorial.ts` have no swine-specific nudges or objectives.
- `shop-dialog.tsx` Animals tab has no species entry or feed shortcut for a missing soy slot.

## Proposed UX

- **Swine barn card:** head, sows, average kg, "ration 4/4" chip, heat icon and a lock icon when a standstill is active.
- **Herd header:** head count, sows of 8, average kg, days on feed, ration 4/4, heat and welfare chips. A persistent **biosecurity banner** sits under the header on every tab when a standstill or trace-back lock is active: radius, days left and a "View lock" button; Sell is disabled while it is up.
- **Home:** facility card (capacity, ventilation setting, temperature, water level, stocking density bar), with a ventilation control and a water refill action.
- **Feed:** a four-slot recipe card. Each slot shows stock on hand and a red "Missing" state with a Shop shortcut. The silage substitute is accepted in one slot only and shows the protein/mineral warning. A footer line reads "3 of 4 components - intake, gain and health will suffer" until complete.
- **Breeding:** sow rows (age, BCS, last farrow, days open), farrowing countdown, expected litter and a 160-day interval calendar.
- **Nursery:** piglet lots by weight with a 7 kg wean-ready chip and a 140 kg market target.
- **Health:** disease cards, standstill banner with radius and days left, trace-back countdown, withdrawal list and DON refusal.
- **Sell:** pork grade quote and piglet price with the market-weight target and the FCR cost of holding.
- **Flow:** house -> complete ration -> breed/farrow -> wean -> treat/quarantine -> sell. A failed action stays as a card until resolved.

## Data and server needs

- Add a `SwineHerdDetail` projection: ration component completeness (4 slots with stock), sow calendar, nursery lots, standstill/trace-back lock (radius, days), withdrawal list and market weight.
- Expose ration recipe requirements from the catalog (which products fill which slot) so the client does not hardcode them.
- Add lock state to `TurnContext` (or a typed alert `data` block) so the banner persists across turns and screens.
- Include farrowing, weaning and pork settlement as structured `InboxEntryView` entries.
- Add quote details (grade, price/lb, piglet price) to `PreviewResult.details`.
- Project automation assets/power for the ventilation-controller card.

## Accessibility

- Keyboard path map -> barn -> tabs -> dialog; the breeding and sale dialogs trap focus.
- Ration slots use text + icon + color; "Missing" is always written.
- Weights, prices and countdowns use tabular figures with units.
- Charts have text summaries.
- Reduced motion removes the farrowing animation; disease alerts never flash.
- The standstill banner is announced once, not on every render.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The four ration components are shown as required and a missing one is unmissable.
- [ ] The sow age/BCS gate and 114-day gestation are visible on sow rows.
- [ ] A standstill/trace-back lock shows its radius and countdown and blocks sales.
- [ ] Withdrawal blocks sales with days remaining.
- [ ] Pork and piglet sales show distinct grades and prices.
- [ ] A second farrow-to-finish cycle is possible.

## Core dependencies (out of scope)

- Growth, FCR, heat, disease and reproduction probabilities are engine calibration.
- Pork grading and buyer prices are catalog/engine truth.
- ASF/PRRS radius and trace-back rules are engine compliance rules surfaced as events.
- Feed prices and the DON hazard model come from the input and disease systems.
