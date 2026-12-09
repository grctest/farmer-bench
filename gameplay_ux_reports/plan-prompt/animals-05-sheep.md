# Sheep flock - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-05-sheep.md` against the current FarmBench dashboard.

## Verdict

Partially supported - sheep actions (feed, mineral, FAMACHA, scrapie tag, shear, breed, sell) exist behind `manage_livestock`, but the flock screen, mineral-danger dialog, wool tab and copper event card have no UI.

## What the prompt asks for

- Buy 8-80 sheep and rotate paddocks, with continuous grazing visibly costing forage and condition.
- A Sheep card on the map and a Flock detail screen with a header (head, BCS, fleece status, heat/strike risk, lambing countdown, health) and Grazing, Feed, Health, Wool, Breeding, Sell, History tabs.
- Feed hay and mineral, where "Cattle mineral mix" is a hard warning with the death toll and vet cost stated before confirmation; "Sheep mineral" is safe.
- Health: FAMACHA rows, drench, scrapie-tag status, lameness flags, and a copper-toxicity card with a 28-day withdrawal countdown.
- Wool: fleece age, last shear year, expected clip kg/grade, "Shear now" with heat-relief benefit and a blocked second-shear state.
- Breeding: ewe rows with eligibility, ram choice, expected lambing date and a lambing watch (147-day gestation, ~1.5 lamb crop).
- Sell: lamb grade table, wool lot card, cull-ewe quote with reasons.
- Warnings: hot humid spell with full fleece, strike risk, copper toxicity, high parasite load, overgrazed pasture, second shear attempt, unrested paddock.
- Copper poisoning consequences (deaths, vet bill, 28-day withdrawal) shown as a multi-day card, not a toast.
- Empty state with starter flock guidance and the need for sheep mineral.
- Chores as work orders, shearing contractor booking, AI cockpit mineral/shear decisions.
- Keyboard path, icon+text+pattern for copper, tabular units, chart alternatives, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy 8-80 sheep | partial | partial | partial | `buy-livestock` -> generic `ActionDialog` over `buy_livestock` (species `sheep`, head) |
| Sheep card and Flock detail with tabs | no | no | no | `farm-board.tsx` generic herd tile; `selected-entity.tsx` single summary line |
| Flock header: BCS, fleece, strike risk, lambing countdown | no | no | no | `view-model.ts` `herdTiles` discards `welfare`, `breeding`, `flyRiskBand`, `healthPct` |
| Paddock rotation and rest | partial | partial | partial | `manage_pasture` is a separate tool with no flock linkage; no rotation timeline |
| Hay + mineral with toxic-mineral hard warning | partial | partial | partial | Feed and mineral actions exist; `schema-form.tsx` renders a plain mineral field with no copper warning |
| FAMACHA, drench, scrapie tag, lameness | partial | partial | partial | `manage_livestock` documents sheep-only aliases `famacha_score`/`scrapie_tag`; no rows or status display |
| Shearing with annual lock and second-shear refusal | partial | partial | partial | `shear` is a `manage_livestock` action; the second-shear refusal only appears as a result code |
| Wool tab with clip estimate and grade | no | no | no | No wool lot or clip panel anywhere |
| Breeding eligibility and lambing watch | partial | partial | partial | `manage_livestock` action=breed; no ewe rows, gestation countdown or watch list |
| Sell lamb, wool and cull ewe with distinct grades | partial | partial | partial | Generic `manage_livestock` sell and `sell_product`; no quote tables |
| Copper event card with mortality/vet/withdrawal | partial | partial | no | `WITHDRAWAL_ACTIVE` and other codes are only explained in `language.ts`; no persistent card |
| Chores and shearing contractor booking | partial | partial | no | `workforce-panel.tsx` shows workers but not chore coverage or contractor booking |
| AI mineral/shear decisions | no | no | no | `AIScreen.tsx` raw logs; transcript lists tool names only |

## Gaps

- `view-model.ts` throws away `flyRiskBand`, `healthPct`, `welfare`, `breeding` and `nutrition`, all already present in `HerdObservation`.
- `selected-entity.tsx` has no fleece, mineral, copper, wool or lambing surface.
- `schema-form.tsx` renders `mineral` as an ordinary field. The toxic-mineral choice has no warning, no death-toll estimate and no vet cost before confirmation.
- `action-catalog.ts` has no sheep verbs (shear, drench, tag, lamb); the only sheep-specific path is buried in `manage_livestock` arguments.
- `journal-panel.tsx` cannot show a persistent copper event with mortality, vet bill and a 28-day countdown.
- `shop-dialog.tsx`/`suggestions.ts`/`tutorial.ts` have no sheep-specific guidance or empty state.

## Proposed UX

- **Sheep card:** head, BCS band, fleece status (shorn/unshorn), strike-risk icon, lambing countdown.
- **Flock header:** head, average BCS, fleece status, heat/strike risk, lambing countdown and health.
- **Feed tab:** hay and mineral selectors. The mineral control is the centerpiece - "Sheep mineral" is marked safe; choosing "Cattle mineral mix" opens a hard-warning dialog: copper is toxic, estimated deaths, vet bill, 28-day sales block. The confirm button is labelled "Feed cattle mineral anyway" and is only enabled after an explicit checkbox; "Choose sheep mineral" is the primary action.
- **Health tab:** FAMACHA score rows, drench action, scrapie-tag status, lameness flags, and a copper-toxicity card with mortality, vet cost and a 28-day withdrawal countdown.
- **Wool tab:** fleece age, last shear year, expected clip kg and grade, "Shear now" with heat-relief benefit, and a blocked "Second shear" state with the reason.
- **Breeding tab:** ewe rows with eligibility, ram choice, expected lambing date and a lambing watch.
- **Sell tab:** lamb grade table, wool lot card with kg/grade/price, cull-ewe quote with reasons.
- **Flow:** buy -> rotate/feed (mineral guard) -> drench/tag -> shear -> breed -> lamb -> sell wool/lamb/cull. Each result becomes a card in the journal/inbox linked to the flock.

## Data and server needs

- Add a `FlockDetail` projection with fleece age, last shear year, clip estimate, FAMACHA rows, tag status, copper status and withdrawal, lambing watch and paddock rest.
- Expose mineral safety (safe/toxic, copper content) from the catalog so the warning is not hardcoded client-side.
- Include the copper-event outcome as a structured `InboxEntryView` (deaths, vet cost, withdrawal end day) rather than only a turn code.
- Add wool lot and lamb/cull quote details to `PreviewResult.details`.
- Project `flyRiskBand`, `healthPct`, `welfare` and `breeding` through `TurnContext.herds` and type them in `view-model.ts`.
- Add a herd-detail route or `herdDetail` on `SessionDetail` for deep links and refreshes.

## Accessibility

- Keyboard path map -> flock -> tabs; the mineral warning dialog is focus-trapped and requires an explicit "Feed anyway" checkbox.
- Copper danger uses icon + text + pattern, never color alone.
- Wool kg, prices and countdowns use tabular figures with units.
- Charts (mite/worm load, wool history) have text alternatives.
- Reduced motion turns off the shearing animation.
- Plain-language copy with drench, FAMACHA and scrapie explained in tooltips.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The toxic mineral choice has a hard warning before confirmation.
- [ ] A second shear in the same year is refused with a clear reason.
- [ ] Copper toxicity shows mortality, vet cost and withdrawal as multi-day consequences.
- [ ] Flystrike risk rises with heat and full fleece and falls after shearing.
- [ ] Lamb, wool and cull-ewe sales show distinct grades and prices.
- [ ] Paddock rest is visible and continuous grazing has a cost.

## Core dependencies (out of scope)

- Copper toxicity thresholds, mortality, wool grades and growth curves are engine calibration.
- Lamb and wool prices and buyer grading are catalog/engine truth.
- Flystrike, parasite and heat probabilities come from engine disease and weather models.
- Shearing labour availability is a worker/contractor system detail.
