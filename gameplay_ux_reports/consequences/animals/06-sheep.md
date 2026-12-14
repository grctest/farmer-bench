# Sheep - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/06-sheep.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a sheep flock gets the generic herd page, reserve meters, condition, reproduction, withdrawal clocks and a guided shearing action, but the copper-risk card, parasite and grazing card, wool clip card, predation and guardian card and lameness path are all missing or Manual-only.

## What the prompt asks for

- See the baseline: herd ids, head, health, care ages, grazing and rest state, mineral stamps, shear year, diagnostics, quarantine and withdrawal, guardian assignments, predation controls and opening NAV.
- Name the trigger: overgrazing or skipped rest, a skipped hoof or parasite check, cattle mineral-mix fed to sheep, overcrowding, dirty fleece, an unshorn year, or predator pressure.
- Feel the first effect: health, welfare, parasite score, copper dose stamps, fleece condition and mortality debt change visibly.
- Watch it compound: parasite gain, foot lameness, copper dose accumulation toward the per-head cap, health and survival decline, fleece degradation and debt under clear bounds.
- See spread: the lamb crop, neighbouring paddocks and herds, guardian dogs, water and fence, shared labour, buyers and processors all pay for one bad paddock.
- Find records after the year boundary: unshorn years, copper stamps and withdrawal, disease, quarantine, parasite score, wool lot grade and debt.
- Act on the first warning: cause, severity, affected ids, deadline and the enabling action before the loss is irreversible.
- Recover at a real cost: graze and rest, run the hoof and parasite checks, switch to sheep-mineral, treat, cull, shear, dispose - charged once and bounded, residual damage kept.
- Face the buyer: sick, copper-withdrawn or out-of-condition stock is refused or downgraded, and a dirty clip grades down at every wool outlet.
- Reconcile exactly once: inventory removal, cash, receivables, liabilities and NAV.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flock header: head, condition, health, parasite, lameness, shear year | partial | partial | no | `HerdPage` `animals-desk.tsx:552-756`; `herdSections` `herd-plan.ts:128-235`; `herdConditionBand` `herd-plan.ts:486-522`; no parasite, lameness or shear year |
| Grazing and rotation card: residual, rest days, parasite load, next paddock | partial | partial | no | `manage_pasture` guided action `action-catalog.ts:200-206`; paddock `parasiteLoad` and rest maths live in the grazing tool `housing.ts:197-243`, not in `TurnContext` |
| Mineral card: sheep-mineral vs cattle mix, copper stamps, withdrawal | no | partial | no | `mineral.copperBand` is observed `observe.ts:1317-1320` and unread; `copperDoseStamps` is herd state `herd-state.ts:304` and unpublished; `assess_copper_risk` is Manual-only `w3-read-tools.ts:544` |
| Hoof and parasite checks | no | partial | no | `perform_species_chore` supports `hoof_check` and `parasite_check` `species-husbandry.ts:48`; neither is in the guided catalog; `dip_footbath` is Manual-only `animal-care.ts:1853-1858` |
| Wool clip card: clip id, grade, kg, buyer multipliers | partial | partial | no | `husbandry-shear` guided action `action-catalog.ts:374-382`; the clip engine mints a graded lot `livestock-husbandry.ts:2022-2063`, `animal-enterprises.ts:267-293`; no clip card |
| Predation card: risk, guardian cover, carcasses | no | partial | no | `predationRiskBand` and protection are published `observe-views.ts:3654-3664` and unread; guardian assignment is Manual-only `predation.ts:32-72` |
| Health board: lameness, parasites, quarantine, treatment log | partial | partial | no | Withdrawal clocks `herd-plan.ts:281-329`; `flagList` reduces disease to "sick" `entity-choices.ts:97-109`; no lameness grade |
| Sale gate: carcass grade, refusal code, release path | partial | partial | no | `saleBlock` reads withdrawal only `herd-plan.ts:625-652`; copper withdrawal is engine-side `livestock-nutrition.ts:97-103`; `livestock-sale-gate.ts:72-93` |
| Care-due card | no | no | no | `readiness.herdCare` `observe.ts:3929` is unread |
| Year-boundary carry-over | no | no | no | No frontend reads prior-year shear, copper, disease or wool lot history |
| Reconcile the clip and cull once | partial | partial | no | Shared settlement ticket `action-dialog.tsx:3`; no flock-level wool reconciliation |

## Gaps

- Sheep copper is the prompt's signature hazard, and the UI never shows it: the copper band is observed (`observe.ts:1317-1320`), the dose stamps live on herd state (`herd-state.ts:304`), and the risk dry-run is a Manual tool (`w3-read-tools.ts:544`). Cattle mineral-mix carries about 160 mg Cu/kg (`livestock-nutrition.ts:84-86`) and a sheep dose starts a withdrawal (`livestock-nutrition.ts:97-103`), but no guided screen warns before the wrong bag is fed.
- Paddock parasite load and rest days exist only inside the grazing tool response (`housing.ts:197-243`), so the grazing card has no data in `TurnContext`.
- `perform_species_chore` already implements `hoof_check`, `parasite_check`, `walk_guardian_dogs` and `mortality_pickup` (`species-husbandry.ts:48`), but none of them appears in the guided catalog (`action-catalog.ts:207-409`).
- Predation risk, protection percent and recovery steps are published per herd (`observe-views.ts:3654-3664`) and nothing reads them; assigning a guardian is a Manual action (`predation.ts:32-72`).
- The wool clip is fully modelled - clip id, grade, pounds, price and one-clip-per-year guard (`livestock-husbandry.ts:2022-2063`) - but the player only sees a generic "Shear a flock" form and the resulting lot elsewhere.
- `woolLastShearYearIndex` is herd state and never observed, so an unshorn year has no due badge.
- Lameness is not graded in the observation; the only footbath is a Manual action with a 21-day stamp (`animal-care.ts:1853-1858`).
- The empty state is generic (`animals-desk.tsx:934-935`) instead of naming ewes, pasture and sheep mineral.
- Global-only journal deltas (`feedback.ts:13-21`) cannot show a parasite rise, a copper stamp or a clip grade.

## Proposed UX

- **Entry:** Animals desk -> Herd board -> the ewe flock card -> Flock page. The card shows the ewe glyph, head, condition chip, a mineral chip and a care badge.
- **Flock header:** head, condition, health, parasite score, lameness grade and shear year, each icon + text.
- **Grazing card (Pasture):** residual height, rest days, parasite load with a small trend, and the next paddock. Rotate and Rest are the two verbs, and the card states what each does to the parasite load.
- **Mineral card:** sheep-mineral is the default picker; cattle mineral-mix is filtered out with a warning row. Copper dose stamps, the per-head cap, the withdrawal countdown and an Assess copper risk dry-run sit together. A risky choice requires the dry run before confirm.
- **Hoof and parasite card:** lameness grade, parasite score, last check dates, and Hoof check / Parasite check / Footbath actions with costs.
- **Wool clip card:** the clip id (`WOOL-<year>-<herdId>`), fleece grade, kilograms, buyer multipliers and the settle action. A dirty or late clip shows its downgrade before shearing.
- **Predation card:** risk band by herd, guardian cover, uncollected carcasses, and Assign guardian / Walk dog / Dispose actions.
- **Health board and sale gate:** copper withdrawal and quarantine join the withdrawal clocks, and the gate names the refusal code and release action.
- **Primary flow:** Flock page -> mineral chip -> see copper stamps near the cap -> assess risk -> switch to sheep mineral -> watch the stamps age out and the sale block clear.

## Data and server needs

- Publish `mineral.copperBand`, `copperDoseStamps`, the per-head cap and the copper withdrawal into the herd detail (`observe.ts:1317-1320`, `herd-state.ts:304`).
- Add a paddock grazing projection - residual, rest days, parasite load, next paddock - from the grazing state (`housing.ts:197-243`).
- Surface parasite score, lameness grade and shear year on the herd observation.
- Add the wool clip (id, grade, kg, price factors) to a products projection and keep the settled ticket authoritative (`livestock-husbandry.ts:2022-2063`).
- Render predation risk and guardian assignment from `observe-views.ts:3654-3664` and the predation state.
- Project `readiness.herdCare` (`observe.ts:3929`) and the sale-gate codes (`livestock-sale-gate.ts:72-93`) into the flock page.

## Accessibility

- Keyboard: flock list -> Flock page -> tablist (Arrow/Home/End in `animals-desk.tsx:608-626`) -> action -> confirm; focus is trapped in the dialog (`action-dialog.tsx:64`).
- Parasite, lameness, copper, withdrawal and standstill are icon + text, never colour alone (`animals-desk.tsx:55-61`).
- Units in head, kg, cm, days and dollars with `tabular-nums` (`animals-desk.tsx:89-98`).
- Reduced motion: the fleece and condition gauges settle instantly; no flashing on a predator event.
- The copper dry run and the shearing preview are readable with sound off and at 200% text zoom.

## Player mental model and learnability

- **Prerequisites:** sheep graze and need rest, sheep are copper-sensitive, and wool is graded.
- **Likely misconception:** "any mineral is fine." The mineral card separates sheep-mineral from cattle mineral-mix and shows the copper stamps before you commit.
- **First success:** a rest rotation that lowers the parasite score and a clean hoof check.
- **Teaching order:** graze and rest -> hoof and parasite -> mineral and copper -> lameness -> disease -> shear and wool -> predation -> sale.
- **Safe practice:** practice mode; the copper risk check is a dry run; a sale is previewed.

## Usability risks

- **Cattle mineral is fed to sheep** - prevention: the mineral picker filters to sheep-mineral and warns before mineral-mix; recovery: assess copper risk, switch, wait out the withdrawal.
- **A dirty clip is relabeled premium** - prevention: the wool card shows the fleece grade and the buyer multiplier; recovery: shear clean and accept the downgrade.
- **An unshorn year is forgotten** - prevention: the flock header shows the shear year and a due badge; recovery: shear late and accept the lower grade.
- **Trust risk: wool and cull quotes are estimates until settlement** - prevention: label the estimate and the factors; recovery: the ticket shows the final grade.

## Emotional experience and pacing

- **Before:** the calm of a flock on pasture.
- **During:** seasonal work, then a copper or predator card that raises the stakes.
- **After:** satisfaction at a good clip, or a hard cull decision.
- **Peak and ending:** shearing day is the peak; the wool ticket is the ending. Remove tedium, keep the seasonal weight.

## Juice and feedback moments

- **Shearing** (level 3): the fleece comes off and the clip weight settles; reduced motion: static clip; sound: shears, opt-in.
- **Parasite check** (level 1): the score updates; reduced motion: static score; sound: none.
- **Guardian at work** (level 2): the dog settles by the flock and the predation risk drops; reduced motion: static card; sound: one bark, opt-in.
- **Wool settles** (level 3): grade, kilograms and price land on one ticket; reduced motion: final ticket; sound: quiet.

## Open questions

- Should the player see per-ewe copper stamps or only the flock total?
- How much should a guardian dog be a creature versus a modifier?
- Should an unshorn year be a hard gate or a soft grade penalty?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The mineral card distinguishes sheep-mineral from cattle mineral-mix and prices or blocks the wrong feed.
- [ ] Copper dose stamps and the withdrawal block reach the sale gate.
- [ ] Parasite load rises with grazing and falls with rest, visibly.
- [ ] Lameness is graded and reaches the cull and discount path.
- [ ] A dirty or late clip grades down at every wool outlet and cannot be relabeled.
- [ ] Predation losses reduce the saleable lamb count and the guardian assignment is visible.
- [ ] Records survive the year boundary.

## Core dependencies (out of scope)

- Grazing, parasite, copper and lameness models are engine calibration; the UI displays them.
- Wool and carcass grades, copper thresholds and buyer gates are engine/catalog truth.
- Settlement and NAV are engine settlement; the UI reconciles but never recomputes.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - Sheep copper is the prompt's signature hazard, and the UI never shows it: the copper band is observed (`observe.ts:1317-1320`), the dose stamps live on herd state (`herd-state.ts:304`), and the risk dry-run is a Manual tool (`w3-read-tools.ts:544`). Cattle mineral-mix carries about 160 mg Cu/kg (`livestock-nutrition.ts:84-86`) and a sheep dose starts a withdrawal (`livestock-nutrition.ts:97-103`), but no guided screen warns before the wrong bag is fed.
  - Paddock parasite load and rest days exist only inside the grazing tool response (`housing.ts:197-243`), so the grazing card has no data in `TurnContext`.
  - `perform_species_chore` already implements `hoof_check`, `parasite_check`, `walk_guardian_dogs` and `mortality_pickup` (`species-husbandry.ts:48`), but none of them appears in the guided catalog (`action-catalog.ts:207-409`).
  - Predation risk, protection percent and recovery steps are published per herd (`observe-views.ts:3654-3664`) and nothing reads them; assigning a guardian is a Manual action (`predation.ts:32-72`).
  - The wool clip is fully modelled - clip id, grade, pounds, price and one-clip-per-year guard (`livestock-husbandry.ts:2022-2063`) - but the player only sees a generic "Shear a flock" form and the resulting lot elsewhere.
  - `woolLastShearYearIndex` is herd state and never observed, so an unshorn year has no due badge.
  - Lameness is not graded in the observation; the only footbath is a Manual action with a 21-day stamp (`animal-care.ts:1853-1858`).
  - The empty state is generic (`animals-desk.tsx:934-935`) instead of naming ewes, pasture and sheep mineral.
  - Global-only journal deltas (`feedback.ts:13-21`) cannot show a parasite rise, a copper stamp or a clip grade.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
