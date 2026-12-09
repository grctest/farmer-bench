# Beef cow-calf herd - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-03-beef-cow-calf.md` against the current FarmBench dashboard.

## Verdict

Partially supported - purchase, breeding, calving assist, colostrum and sales exist as generic livestock tools, but there is no herd screen, breeding calendar, calving watch or colostrum timer in the dashboard.

## What the prompt asks for

- Buy 6-40 breeding cows with a facility, at a published per-head price.
- A Cattle card on the map with head, BCS, calving countdown and alerts, plus a Herd detail screen with Grazing, Feed, Breeding, Calving, Calves, Sell and History tabs.
- Grazing: paddock cards with forage, rest days, rotation timeline and a heat (THI) badge; move pasture.
- Feed: hay and mineral ration, with condition and milk consequences when unbalanced.
- Breeding: a calendar strip and per-cow rows (age, BCS, last calving, days open, eligible/not eligible with reason); a sire picker with plain-language EPD differences and conception-risk band; a 283-day gestation.
- Calving watch: cows due within 10 days, a prominent "Assist calving" action when labour starts, and a colostrum timer on each newborn calf card.
- Calves: mini-cards with weight, health, colostrum status and wean-ready chip; wean and sell with a grade quote.
- Cull-cow quote with the reason ("open 96 days").
- Warnings: heat window, low BCS, dystocia, colostrum window closing, overgrazed pasture, low hay.
- Losses are explained ("dystocia, unassisted") with what would have helped.
- Tutorial chain and mid-game unlocks (EPD details, calving watch, cull recommendation, genetics trend).
- Chores assignable to crew; vet as a callable service; AI cockpit decisions with reasons.
- Keyboard path, text countdowns, THI/BCS descriptions, no flashing timers, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy 6-40 cows with a facility | partial | partial | partial | `buy-livestock` -> generic `ActionDialog` over `buy_livestock` (species `beef_cow_calf`, head, housingId); no price preview or herd summary |
| Cattle card and Herd detail with tabs | no | no | no | `farm-board.tsx` generic herd tile; `selected-entity.tsx` has one summary line and target-scoped buttons |
| Herd header: head, BCS, bred/open, calving countdown | no | no | no | `view-model.ts` `herdTiles` keeps only id/species/head; `calvingDue`, `breeding` and `welfare` are dropped |
| Grazing: paddock cards, rest days, THI | partial | partial | partial | `manage_pasture` is a separate tool; `thi`/`heatDanger` are in the herd observation but not rendered |
| Feed hay + mineral | partial | partial | partial | "Feed a herd" (`manage_livestock` action=feed) plus specialist mineral tool; raw schema fields, no balance meter |
| Breed with sire, eligibility, EPDs | partial | partial | partial | `manage_livestock` action=breed exists; no per-cow rows, sire detail or conception band |
| Calving watch and assist | no | partial | partial | `manage_livestock` action=parturition (assist) exists; no watch list, countdown or prominent action |
| Colostrum timer | no | partial | partial | `manage_livestock` action=colostrum exists; no visible urgent timer |
| Calves, wean and sell with grade | no | partial | partial | No calf cards; sell is a generic `manage_livestock` action |
| Cull quote with reason | no | partial | partial | No cull recommendation; sell result is a generic journal line |
| Warnings with enabling actions | partial | partial | no | Journal Alerts tab shows engine alerts; no herd-linked action or persistent card |
| Chores/crew/vet coverage | partial | partial | no | `workforce-panel.tsx` lists workers but not chore coverage; vet is just a tool |
| AI herd decisions with reasons | no | no | no | `AIScreen.tsx` raw log; `RunDetail.tsx` transcript lists tool names only |

## Gaps

- `view-model.ts` `herdTiles` drops every breeding, calving, THI, welfare and genetics field that `HerdObservation` already exposes (`breeding`, `calvingDue`, `thi`, `heatDanger`, `welfare`, `genetics`, `nutrition`).
- `selected-entity.tsx` is the whole herd detail: no tabs, no per-cow rows, no calving list, no calf cards.
- `action-catalog.ts` has generic breed/sell/feed/treat only; no calving-watch or colostrum verbs, and no "open cows" or "wean" flow.
- `suggestions.ts` has no breeding/calving suggestion; `tutorial.ts` has no cow-calf objectives.
- `action-dialog.tsx` previews show code and changed sections, not conception chance, expected calving date, hay needed or cull quote.
- `journal-panel.tsx` Alerts tab is read-only text; there is no action button that opens the enabling tool.
- `farm-board.tsx` cannot express BCS, alert state or a calving countdown on a herd tile.

## Proposed UX

- **Cattle card:** head, average BCS, bred/open counts, "next calving 12d", pasture days left, hay reserve and an alert icon.
- **Herd screen header:** head count, average BCS, cows bred/open, calving countdown, health and welfare chips.
- **Grazing tab:** paddock cards with forage level, rest days and a rotation timeline; a THI badge with text ("heat stress - moderate"); a "Move herd" action.
- **Feed tab:** hay and mineral cards with a balance meter, days of hay remaining, and a warning when feed is unbalanced.
- **Breeding tab:** calendar strip; one row per cow (age, BCS, last calving, days open, eligible/blocked with the age/BCS reason). The sire picker shows plain-language EPDs ("easier calving", "heavier weaning weight") and a conception-risk band. "Breed selected" opens a confirmation with expected calving date.
- **Calving tab:** a due-within-10-days list; when labour starts, a large "Assist calving" button with a confirmation; each newborn calf card carries a live colostrum countdown and one "Give colostrum" action.
- **Calves tab:** calf mini-cards (weight, health, colostrum status, wean-ready chip) with Wean and Sell actions and a grade quote.
- **Sell tab:** calf grade quote and cull-cow quote with the reason shown ("open 96 days").
- **Flow:** buy -> graze/feed -> breed with sire preview -> calving watch -> assist + colostrum -> wean/sell -> cull recommendation. Every step lands in the journal and in an inbox card linked to the herd.

## Data and server needs

- Add a `HerdDetail` projection (or `herdDetail` on `SessionDetail`) with per-animal rows, breeding history, calving due list, colostrum deadline, pasture/forage and hay reserve.
- `HerdObservation` already carries `breeding`, `calvingDue`, `thi`, `windChillC`, `heatDanger`, `welfare`, `genetics` and `nutrition`; type them in `TurnContext.herds` and stop discarding them in `view-model.ts`.
- Extend `PreviewResult.details` for breed/calve/sale previews (conception band, expected calving date, hay needed, cull quote).
- Emit calving, colostrum and sale outcomes as `InboxEntryView` entries with structured `details` and a `herdId` link.
- Add `GET /api/sessions/:id/herds/:herdId/calving` or include the watch list in the turn context so the timer is server-authoritative.
- Surface sire EPDs from the catalog (plain-language labels) rather than raw numbers.

## Accessibility

- Keyboard path: map -> Cattle card -> tablist (arrow keys) -> action -> confirm; the calving assist is a single focusable button with a confirm dialog.
- Countdowns are text ("12 days"), never only a progress ring; the colostrum timer announces its urgency politely (`aria-live="polite"`), not by flashing.
- THI and BCS carry text descriptions alongside numbers.
- No audio or flashing by default; optional sound cues follow settings.
- Reduced motion disables the calving animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A blocked breeding shows the age/BCS reason.
- [ ] Sire choice shows plain-language EPD differences and a conception-risk band.
- [ ] The colostrum window is an urgent timer with one action.
- [ ] Heat stress is visible before it silently reduces conception.
- [ ] Open or low-condition cows get a cull recommendation with a quote.
- [ ] Pasture rotation and hay reserve are visible and actionable.

## Core dependencies (out of scope)

- Conception, gestation-loss, dystocia and growth curves are engine calibration.
- Calf and cull grading and buyer prices are catalog/engine truth.
- Pasture growth, THI weather and predation come from environmental systems.
- Genetics/EPD effects on offspring are engine rules; the UI only visualizes their direction.
