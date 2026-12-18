# Strictly crops-only farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/03-crops-only-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The crop path is one of the best-covered surfaces in the current tree: the Crop desk publishes field cards with stage, GDD, rotation verdict, stress chips and nitrogen credit (`src/_astro/src/components/game/crop-desk.tsx:9-23`, `src/_astro/src/components/game/crop-desk.tsx:101-110`, `src/_astro/src/components/game/crop-desk.tsx:1806-1855`), harvest readiness and loss explanations (`src/_astro/src/components/game/crop-desk.tsx:1585-1599`), a bin strip (`src/_astro/src/components/game/crop-desk.tsx:1599`), variety and seed pickers (`src/_astro/src/components/game/crop-desk.tsx:745-746`), a two-step season wizard that opens a pre-selected field form (`src/_astro/src/components/game/crop-season-wizard.tsx:31-88`), and a shared grain sale gate that blocks PHI and moisture above the published severe gate with a remedy (`src/_astro/src/game/sale-estimate.ts:189-295`; `src/_astro/src/components/game/sale-gate-banner.tsx:40-141`). The gap is the fantasy of a *chain you can see*: there is no single Receipt-first sale wizard with margin-by-field, no explicit "harvest equals money" correction surface beyond the itemized ticket, and no crops-only season recap with best/worst decisions. The engine models yield, weather and discounts; the UI displays their outputs.

## What the prompt asks for

- Plan the year with rotation, planting window and expected margin visible before committing.
- Order and stage inputs with delivery dates, cash impact and storage space.
- Work the ground and see the field change after every pass.
- Tend from field reports, not a checklist: scout, treat, fertilize and irrigate on thresholds.
- Harvest with moisture, loss and storage risk visible, then dry or store safely.
- Turn grain into money through a full itemized ticket, spot or contract, with the seasonal picture in view.
- A season recap showing what each decision cost and earned.
- Guided Farm: crop desk, farm-board map, season wizard, grain-sale wizard, storage bin strip, suggestions, journal and inbox.
- Accessibility: keyboard path, non-color stress/risk, unit-labelled tabular numbers, chart text summaries, 360 px, 44 px targets and an axe-clean wizard.
- Failure recovery with plain-language reasons and preserved input.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field card with stage / GDD / stress | partial | partial | no | `fieldRows` and stress/rotation helpers project stage, acres and GDD (`src/_astro/src/components/game/crop-desk.tsx:101-110`, `src/_astro/src/components/game/crop-desk.tsx:58-60`, `src/_astro/src/components/game/crop-desk.tsx:1806-1855`). |
| Rotation verdict | yes | yes | no | `rotationHint` and history rows show the engine verdict (`src/_astro/src/components/game/crop-desk.tsx:21`, `src/_astro/src/components/game/crop-desk.tsx:1569-1585`, `src/_astro/src/components/game/crop-desk.tsx:1760`). |
| Season wizard (field → form) | partial | partial | no | Two steps, field picker and prefill, then the generic action form (`src/_astro/src/components/game/crop-season-wizard.tsx:31-88`). |
| Planting window + soil-temp gate | partial | partial | no | `FieldStandCard` shows the engine's stand verdict and forecast band (`src/_astro/src/components/game/field-stand-card.tsx:300`); gates live in the form, not the wizard. |
| Scout / spray / fertilize / irrigate | partial | partial | no | Crop tool group via entity choices (`src/_astro/src/game/entity-choices.ts`), pest and water desks (`src/_astro/src/components/game/pest-desk.tsx`, `src/_astro/src/components/game/water-desk.tsx`); no single "tend from report" loop. |
| Harvest preview (moisture / shrink / drying) | partial | partial | no | `harvestReadiness` and `lossExplanations` surface readiness and named causes (`src/_astro/src/components/game/crop-desk.tsx:1585-1599`); the seat is the field card, not a harvest panel. |
| Bin strip / lot passport | yes | yes | no | `binStrip` and the storage passport render quantity, grade, moisture, holding and risk lines (`src/_astro/src/components/game/crop-desk.tsx:1599`, `src/_astro/src/game/lot-quality.ts:369-552`). |
| Sale ticket with every adjustment | yes | yes | no | `estimateSale` prints base, grade, standing, moisture, dockage, haircut and net (`src/_astro/src/game/sale-estimate.ts:36-144`); `settlementPreview` groups settled rows (`src/_astro/src/game/settlement-preview.ts:201-243`). |
| Sale gate block with remedy | yes | yes | no | PHI blocked, moisture above severe gate blocked, sample-grade warned; remedy actions open the right tool (`src/_astro/src/game/sale-estimate.ts:189-295`, `src/_astro/src/components/game/sale-gate-banner.tsx:98-128`). |
| Typed price ignored | yes | yes | no | Sale wizard states the engine prices from quality and standing and a typed price is ignored (`src/_astro/src/components/game/grain-sale-wizard.tsx:249-252`). |
| Plan queue / work orders | yes | yes | no | Work Orders desk with paused/overdue rows and resume windows (`src/_astro/src/components/game/work-orders-desk.tsx:222-232`, `src/_astro/src/components/game/work-orders-desk.tsx:382-454`). |
| In-dialog receipt | yes | yes | no | Shared receipt stage with seal, money lines and `Do another` (`src/_astro/src/components/game/action-dialog.tsx:115`, `src/_astro/src/components/game/action-dialog.tsx:492-506`). |
| Season recap by field / enterprise | no | no | no | `SeasonRecap` is generic (`src/_astro/src/components/game/season-recap.tsx`, `src/_astro/src/game/season-recap.ts`); no best/worst decision story. |
| AI cockpit crop view | no | no | partial | Decision trace lists calls and rejections by domain (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`, `src/_astro/src/components/game/decision-trace-panel.tsx:122-159`); no per-field deltas. |

## Gaps

- **The season wizard stops at the form.** It selects a field and action, then hands off to the generic action form (`src/_astro/src/components/game/crop-season-wizard.tsx:58-88`); planting window position, soil-temp gate and insurance deadline are not on its Review surface.
- **No single "tend the crop" panel.** Scouting, spraying, fertilizing and irrigating are separate tool groups/desks (`src/_astro/src/components/game/crop-desk.tsx:58-60`, `src/_astro/src/components/game/pest-desk.tsx`, `src/_astro/src/components/game/water-desk.tsx`), so the field report does not drive one next action.
- **Harvest panel is scattered.** `harvestReadiness` and `lossExplanations` are projected (`src/_astro/src/components/game/crop-desk.tsx:1585-1599`), but no panel brings moisture, shrink, drying cost, storage risk and combine booking into one preview.
- **The sale is a wizard plus a form, not one ticket-first flow.** `GrainSaleWizard` picks lot and channel then opens the action form (`src/_astro/src/components/game/grain-sale-wizard.tsx:87-101`, `src/_astro/src/components/game/grain-sale-wizard.tsx:121-122`); the itemized estimate is visible, but the confirmed receipt lives in the separate dialog.
- **No explicit misconception correction.** The sale wizard's "estimate only" note (`src/_astro/src/components/game/grain-sale-wizard.tsx:160-163`) is the closest thing to "harvest ≠ money"; there is no early, purpose-built ticket that teaches discounts.
- **No crops-only recap.** The generic recap cannot say which field decision cost or earned what, nor offer a plain "what to try next year".
- **No hives hazard seam.** A flowering spray near hives is a domain hazard the catalog knows, but the crop spray surface has no adjacency warning of its own.
- **AI cockpit lacks field deltas.** `DecisionTracePanel` has no field id or state-delta column (`src/_astro/src/components/game/decision-trace-panel.tsx:122-159`).

## Proposed UX

- **Crop desk first screen** keeps the field grid but makes one field the focal card: crop, stage, GDD bar, soil water and temperature, stress chips (icon + word), a rotation history strip with the engine verdict, and one `next enabling action` button (`src/_astro/src/components/game/crop-desk.tsx:1806-1855`).
- **Season wizard** extended to a four-step reversible flow — field → crop/variety → seedbed → planting window — reusing `fieldChoices`, `varietyCatalog` and `seedLots` (`src/_astro/src/components/game/crop-season-wizard.tsx:31-50`, `src/_astro/src/components/game/crop-desk.tsx:745-746`). Its Review states acres, seed cost, machinery hours, window position, expected stand and the insurance deadline, all labelled estimate; out-of-band seed rates are explained inline before Review.
- **Tend panel**: one `Field report → next action` card driven by the field card's own stress chips; scouting, spraying, fertilizing and irrigating appear as the report's recommended verbs, each opening the existing tool form with the field prefilled. Keep the pest and water desks one layer down.
- **Harvest panel** on the field card: readiness, moisture against the dry target, expected shrink and drying cost, storage risk and combine booking, using the existing `harvestReadiness`/`lossExplanations` outputs and `SaleGateBanner` for the moisture gate (`src/_astro/src/game/sale-estimate.ts:250-278`).
- **Bin strip → passport** already exists (`src/_astro/src/game/lot-quality.ts:369-552`); add a risk badge and a `not measured` row so a missing moisture reading never reads as dry.
- **Grain sale wizard** keeps lot → channel but promotes the itemized ticket to the centre: base, each discount, each fee, net and cash after, with `estimate` chips and the sale gate beneath (`src/_astro/src/components/game/grain-sale-wizard.tsx:128-171`). The confirmed settlement returns to a receipt in the same shell (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **Season recap** adds net by field and by enterprise, best and worst decisions with their actual numbers, and a plain `what to try next year` card; unpublished margins read `not available`.
- **Spray near hives**: a spatial hazard chip on the spray dialog when the field adjoins an apiary, with the withholding/re-entry interval stated before confirm — a read of published adjacency, never a new engine rule.
- **AI cockpit strip**: `field F-12 · call spray · gate PHI 7d · delta stress -12 · rejected code`, linked to trace rows.

## Data and server needs

- Publish the planting window position (days before/after optimum), soil-temperature gate result and insurance deadline on the field's projected view; `FieldStandCard` already reads a forecast band (`src/_astro/src/components/game/field-stand-card.tsx:300`).
- Publish harvest shrink, drying cost and storage risk per lot so the panel does not reconstruct them.
- Project per-field and per-enterprise net into the season recap; the generic recap currently has no enterprise dimension (`src/_astro/src/game/season-recap.ts`).
- Publish an adjacency/hive hazard flag for spray fields and the product's PHI/re-entry interval.
- Keep moisture shrink, drying physics, grade discounts, elevator settlement, physiological yield and weather generation in the engine; the UI reads and labels them.
- Redaction/privacy: field and lot ids are farm-internal; show crop, stage and buyer words on player surfaces, with ids only in disambiguating titles.

## Accessibility

- Keyboard path: map → field → crop desk → wizard → dialog → confirm, with focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:312-339`).
- Stress, risk and premium chips carry icon plus word; colour is redundant emphasis only (`src/_astro/src/components/game/florist-bench.tsx:29-46` demonstrates the letter/word pattern).
- Units always — `bu/ac`, `%`, `°C`, `mm`, `$/bu` — with tabular figures for money and quantity (`src/_astro/src/components/game/market-depth.tsx:289-337`).
- GDD, moisture and price charts get text summaries and table toggles, following the inspection-gauge pattern (`src/_astro/src/components/game/market-depth.tsx:376-409`).
- Reduced motion removes map transitions and count-ups; numbers land final and the OS query is honoured (`src/_astro/src/styles/global.css:216`).
- 8th-grade copy; agronomy terms resolve through handbook chips (`src/_astro/src/game/glossary.ts`).
- At 360 px the wizard is one field per step, the bin strip scrolls inside itself, and the sale ticket wraps columns instead of widening the page; all targets ≥44 px, names match visible labels (`Seed rate`, not `rate_seed`), and axe is clean with the wizard open.

## Player mental model and learnability

- **Prerequisites:** plants need soil, water, light and nutrients; a season has planting and harvest windows; grain is sold by quality and weight.
- **Likely misconception:** harvest equals money. Moisture, grade, storage losses, basis and fees all move the net; the sale ticket is the correction and must appear early, not only at the end (`src/_astro/src/components/game/grain-sale-wizard.tsx:128-171`).
- **First success:** plant one field and watch its stage change on the board.
- **Teaching order:** plant → watch → scout → treat → harvest → store → sell, each step unlocking after the prior one is understood.
- **Safe practice:** practice mode with a forgiving field; a sale is previewed and cancelled, and nothing irreversible happens without confirmation.

## Usability risks

- **Selected field goes stale after a dialog** — prevention: the desk header always shows the active field id and crop; recovery: reselect from the board with a visible highlight.
- **Rain read as soil water** — prevention: separate rainfall from the moisture profile on the field card; recovery: the 7-day forecast band.
- **A price read as net** — prevention: show base quote with `before discounts and fees`; recovery: open the ticket preview (`src/_astro/src/game/sale-estimate.ts:122-136`).
- **A pass booked on an unworkable field** — prevention: trafficability before the wizard opens; recovery: the refusal names the weather window.
- **Trust risk — a bin with no moisture reading reads as dry** — prevention: `not measured` on the bin card, never `0%`; recovery: sample the lot before storing or selling (`src/_astro/src/game/lot-quality.ts:431-442`).
- **Disabled-option risk** — a spray inside PHI keeps its button disabled with `PHI 7 days — cannot harvest/spray`, and the next valid action is offered (`src/_astro/src/game/sale-estimate.ts:202-214`).

## Emotional experience and pacing

- **Before:** hope and planning energy at the start of the year.
- **During:** steady attention through the growing season, with spikes at weather, pest and harvest events; routine actions stay at level 1.
- **After:** exhaustion and pride at harvest, satisfaction at the sale, reflection in the recap.
- **Peak and ending:** the first sale ticket is the peak; the season recap is the ending. Remove helplessness: whenever a loss happens, show the cause and the option that remains.

## Juice and feedback moments

- **Planting pass** (level 2): the tile fills with the crop colour and the stage chip appears; reduced motion: colour and chip only; sound: soft engine pass, opt-in.
- **Frost warning** (level 2): a calm amber card with the affected field and action; reduced motion: static card; sound: one low note, opt-in.
- **Harvest completion** (level 3): the bin gauge fills to settled bushels and the field turns to stubble; reduced motion: final numbers; sound: combine wind-down, opt-in.
- **First sale ticket** (level 3): net counts line by line then settles exactly; reduced motion: final ticket; sound: coin settle, opt-in.

## Open questions

- How many fields and crops can a student hold before the desk should become a portfolio view rather than a grid?
- Should the planting window be a hard gate or a warned soft gate — and does a hard gate teach the season better?
- Is the sale ticket the best teaching surface for discounts, or should the field card forecast them earlier so the surprise is removed?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation (`src/_astro/src/components/game/action-dialog.tsx:194-219`).
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Planting shows window position, soil-temp gate and insurance deadline before committing.
- [ ] A yield loss has a named cause, magnitude and suggested response (`src/_astro/src/components/game/crop-desk.tsx:1585-1599`).
- [ ] Harvest previews moisture, shrink, drying cost and storage risk.
- [ ] A badly stored lot visibly loses value and the bin card explains why.
- [ ] The sale ticket itemizes every adjustment with estimate-versus-settled markers.
- [ ] A flowering spray near hives shows the hazard before confirmation.
- [ ] No raw tool name, JSON or id appears on the crop desk; pickers are labelled with crop, stage and buyer.
- [ ] Every number is bounded, unit-labelled and defaulted where safe; a missing reading says "not measured", not zero.
- [ ] The sale wizard shows net and each adjustment before confirm and every pass/sale ends in a receipt.
- [ ] With the sale wizard open: axe clean, keyboard reaches every field, 360 px no horizontal overflow.
- [ ] A test names the honesty rule: a spray inside PHI is refused with the interval, and a moisture discount is itemized on the ticket.

## Core dependencies (out of scope)

- Physiological yield, weather generation, disease pressure and nutrient-uptake curves are engine models; the UI displays their results.
- GDD accumulation, frost dates and hybrid trait values are catalog/engine truth.
- Moisture shrink, drying physics, grade discounts and elevator settlement are engine authority.
- A crops-only margin is only as honest as the engine's enterprise projection; unpublished values read `not available`, never a UI estimate.
