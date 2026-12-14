# Sheep flock - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-05-sheep.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a flock can be bought, fed, sheared through a generic husbandry action and sold through generic forms, but the wool clip, fleece age, mineral-danger warning, FAMACHA rows, flystrike risk and paddock rest have no dedicated surface, and the copper risk that exists in the engine is never shown.

## What the prompt asks for

- Sheep-specific hazards taught with real consequences: cattle mineral is toxic to sheep, a full fleece raises flystrike risk, parasites need a plan.
- Annual shearing as a highlight: one clip per year, graded wool, a visible payday and a second-shear refusal.
- The breeding and lambing rhythm with a 147-day gestation and a lamb crop.
- Legible economics: lamb by grade, wool by grade, cull ewes.
- Pasture reward: paddock rest beats continuous grazing.
- A Flock detail screen with header (head, BCS, fleece status, heat/strike risk, lambing countdown, health) and Grazing, Feed, Health, Wool, Breeding, Sell, History tabs.
- A feed tab where the mineral control is the centerpiece: sheep mineral is safe; cattle mineral carries a copper warning with the possible death toll and vet cost stated before confirm.
- Health: FAMACHA rows, drench, scrapie tag status, lameness flags, a copper-toxicity card with the 28-day withdrawal.
- Wool: fleece age, last shear year, expected clip kg and grade, "Shear now" with heat relief, blocked second shear.
- Breeding: ewe rows with eligibility, ram choice, expected lambing date, lambing watch.
- Sell: lamb grade table, wool lot card, cull-ewe quote with reasons.
- Pre-commit mineral safety, drench/vet cost, wool estimate, lamb range and cull quote; post-commit shearing, lambing and copper event cards; warnings for heat with full fleece, strike risk, parasite load, overgrazing.
- A hard, multi-day copper event (death toll, vet bill, withdrawal), not a toast.
- Chores, shearing crew contractor, AI cockpit reasoning including a toxic-mineral rejection, accessibility and a guided chain.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy sheep at per-head price | partial | partial | partial | `shop-dialog.tsx:114-123`; `action-catalog.ts:207-213`; `livestock.ts:115-160` |
| Flock header with BCS, fleece, strike risk, lambing countdown | partial | partial | no | Header `animals-desk.tsx:630-644`; condition gauge `355-382`; `flyRiskBand` observed (`observe.ts:1296`) but unread |
| Tabs Grazing/Feed/Health/Wool/Breeding/Sell | partial | partial | no | `animals-desk.tsx:517-548` has Home/Feed/Health/Breeding/Sell/History - no Grazing or Wool |
| Paddock moves and rest days | partial | partial | partial | `manage_pasture` is field-scoped `action-catalog.ts:199-206`; no rotation view |
| Hay and mineral with toxicity guard | partial | partial | partial | Generic feed `action-catalog.ts:214-223`; `mineral.copperBand` exists (`observe-alerts.ts:3663-3666`) but is unshown |
| Drench and FAMACHA rows | partial | partial | partial | `manage_livestock` documents `famacha_score` and `scrapie_tag` (`livestock.ts:92`); no guided action or rows |
| Shear once per year with kg and grade | partial | partial | partial | `husbandry-shear` `action-catalog.ts:373-382`; engine yields and grades `livestock-husbandry.ts:1785-1836,2028-2063`; no wool view |
| Second shear refused with a reason | partial | partial | partial | Engine rejects a repeat shear (`livestock-husbandry.ts:2028-2035`); the UI shows only a flat code via `language.ts:32-38` |
| Breed ewes with gate, gestation, lambing | partial | partial | partial | `action-catalog.ts:272-281`; reproduction rows `herd-plan.ts:181-204`; no ewe rows |
| Sell lamb/wool/cull ewe with grades | partial | partial | partial | Generic sell `action-catalog.ts:282-291`; `get_quality_schedule` `quotes.ts:371`; `get_cull_quote` `quotes.ts:427` |
| Flystrike risk from heat + fleece | partial | partial | no | Engine band `observe-views.ts:3681`; not surfaced |
| Copper event as a multi-day card | no | no | no | Copper risk is engine-only (`observe-alerts.ts:3663-3666`); no event card |
| Chores, shearing crew contractor | partial | partial | no | `workforce-panel.tsx:36-147`; contractor desk exists but no flock booking |
| AI drench/shear/mineral reasoning | no | partial | partial | Domain buckets `decision-trace.ts:25-41`; transcript tool names `protocol.ts:270-277` |
| Tutorial: buy -> shear -> sell wool -> lamb | partial | no | no | `tutorial.ts:70-107` |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- No Wool tab and no wool clip view: shearing is a flat button (`action-catalog.ts:373-382`) while the engine mints a graded wool lot with a fleece grade and heat relief (`livestock-husbandry.ts:1946-2063`).
- No fleece age or second-shear state: `daysSinceLastShear` and the rejection reason exist in the engine (`livestock-husbandry.ts:1946-2035`) but the dashboard shows only the code text (`language.ts:32-38`).
- No mineral safety: `mineral.copperBand` is projected (`observe-alerts.ts:3663-3666`; `observe.ts:1320-1323`) but nothing warns before a cattle-mineral feed; the form is the generic ration picker (`animals-desk.tsx:701-710`).
- No FAMACHA/scrapie/lameness rows: the aliases are documented only in the tool description (`livestock.ts:92`) and appear nowhere in `action-catalog.ts`.
- No flystrike banner: the engine band (`observe-views.ts:3681`) and heat flags (`observe.ts:1276-1278`) never reach a screen.
- No lambing watch or ewe rows: the herd is aggregate (`observe.ts:1254`) and reproduction is a single timeline (`herd-plan.ts:241-273`).
- Wool/lamb/cull sales are one generic form; the quality schedule and cull quote are not shown before confirm.
- No copper event card; a toxicity would arrive as a journal line at best.
- No shearing contractor booking from the flock, and the crew panel has no chore coverage (`workforce-panel.tsx:36-147`).

## Proposed UX

- **Sheep card (farm board herd row):** glyph `SHP`, head, BCS band, fleece chip (shorn / N days wool), heat/strike badge with text, lambing countdown and an alert line.
- **Flock header:** head, average BCS, fleece status, heat and strike risk, lambing countdown, health, plus a copper status chip ("Cu risk: low/raised").
- **Tabs:** Grazing, Feed, Health, Wool, Breeding, Sell, History.
- **Feed:** hay and mineral selectors where the mineral control is a safety decision - "Sheep mineral" safe, "Cattle mineral mix" opens a focus-trapped dialog that states the possible death toll, vet cost and 28-day withdrawal before any confirm.
- **Health:** FAMACHA score rows with eye-score text, a drench action with cost, scrapie tag status, lameness flags, and a copper-toxicity card with mortality, vet bill and withdrawal countdown.
- **Wool:** fleece age, last shear year, expected clip kg and grade labelled estimate, "Shear now" with the heat-relief benefit, and a blocked second-shear state that links to the existing wool lots.
- **Breeding:** ewe rows (age, BCS, last lambing, eligible or not with reason), ram choice, expected lambing date and a lambing watch.
- **Sell:** a lamb grade table, a wool lot card with grade and price per lb, and a cull-ewe quote with reasons ("lame", "open").
- **Grazing:** paddock cards with forage, rest days and a rotation timeline.
- **Empty state:** "No flock yet. A starter flock is 8-80 head; you will need pasture, hay and sheep mineral."
- **Flow:** buy -> set mineral safely -> drench from FAMACHA -> shear at the season -> sell the wool lot -> breed -> lamb -> sell lambs and cull ewes.

## Data and server needs

- Surface `mineral.copperBand` and the copper risk inputs in the typed herd view and a pre-commit warning in the feed preview (`assessCopperRisk`, `observe-alerts.ts:3629-3666`).
- Expose fleece state: `daysSinceLastShear`, last shear year, shear relief and the second-shear refusal reason (`livestock-husbandry.ts:1946-2035`).
- Expose the wool clip estimate and the minted lot grade/price; `wool_lb` already exists as an enterprise output unit (`livestock-depth.ts:415-455`).
- Surface `flyRiskBand` (`observe-views.ts:3681`) and heat flags in the herd view.
- Provide a FAMACHA/scrapie/lameness animal scope reading or a herd-level summary from `manage_livestock` data.
- Type `TurnContext.herds` (`protocol.ts:1200`); extend `HerdDetailView` (`observe.ts:1367-1382`) with `mineral`, `welfare`, `flyRiskBand`, `breeding` and `withdrawalClocks`.
- Add `GET /api/sessions/:sessionId/herds/:herdId` or a herd-detail map in `SessionDetail` (`protocol.ts:1250-1254`).
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) with mineral safety, wool estimate, lamb range and cull quote.
- Write shearing, lambing and copper results to `SessionDetail.inbox`; keep `redactSeeds` (`observation.ts:1028`).

## Accessibility

- Keyboard path: flock card -> tabs (arrows/Home/End, `animals-desk.tsx:608-626`) -> dialog; the mineral warning dialog is focus-trapped (`action-dialog.tsx:64`) and requires an explicit decision.
- Copper danger uses icon + text + pattern, never color alone.
- Wool kg, prices and countdowns use tabular figures with units.
- Charts (fleece/heat trend) have text alternatives.
- Reduced motion turns off the shearing animation; no flashing on disease or copper events.
- Glossary chips for FAMACHA, scrapie, flystrike and withdrawal (`glossary.ts:149-172`).

## Player mental model and learnability

- **Prerequisites:** sheep give both meat and wool, and a flock is bought, fed and bred.
- **Likely misconception:** all livestock minerals are interchangeable. Cattle mineral carries copper that can kill sheep, so the mineral choice must read as a safety decision, not a dropdown.
- **First success:** shear one flock, see kg and grade on the shearing card, and sell the wool clip.
- **Teaching order:** pasture and mineral safety, drenching and health, annual shearing, breeding and lambing, then graded sales.
- **Safe practice:** the guided chain "Buy a flock -> Shear once -> Sell wool -> Lamb a ewe" with the copper warning rehearsed before any real mineral choice.

## Usability risks

- **Feeding cattle mineral** - prevention: the copper warning with the possible death toll and vet cost appears before confirm; recovery: the copper-toxicity card shows mortality, the vet bill and the 28-day withdrawal.
- **Attempting a second shear** - prevention: the Wool tab shows the last shear year and blocks the action; recovery: "View wool lots" leads to the existing clip.
- **Guessing flystrike risk** - prevention: heat and fleece status feed a strike-risk banner; recovery: "Shear or provide relief" is one click.
- **Trusting the wool estimate** - prevention: the clip estimate is labelled an estimate until graded; recovery: the lot card shows the settled grade and price.

## Emotional experience and pacing

- **Before:** the charm of a flock and a year of small jobs.
- **During:** vigilance - heat, fleece, parasites, lambs - with one sharp fear around the mineral choice.
- **After:** the shearing payday is a clean reward; a lambing loss or copper event is a hard, explained lesson.
- **Peak and ending:** shearing day is the peak; the wool lot sale is the ending. Copper death must feel preventable, never arbitrary.

## Juice and feedback moments

- **Shearing** (level 3): the fleece comes off in one pass and the kg rolls into a grade card; reduced motion: instant kg and grade; sound: a soft clipper hum, opt-in.
- **Mineral warning** (level 1): the copper dialog holds focus with the death-toll text before confirm; reduced motion: same; sound: none.
- **Lambing** (level 2): a lamb card joins the flock with weight and BCS; reduced motion: static card; sound: none.
- **Wool clip sale** (level 2): the lot card stamps grade A and the price per lb posts; reduced motion: final values; sound: none.

## Open questions

- Is one annual shearing enough of a highlight to carry a year, or does the flock need a second seasonal beat?
- How graphic should the copper-toxicity consequence be for the intended student age?
- Do players learn the copper rule from the warning, or only after losing sheep once?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The second shear in a year is refused with a clear reason.
- [ ] Copper toxicity shows mortality, vet cost and withdrawal as multi-day consequences.
- [ ] Flystrike risk rises with heat and full fleece and falls after shearing.
- [ ] Ewe breeding eligibility states the age/BCS reason when blocked.
- [ ] Lamb, wool and cull-ewe sales show distinct grades and prices.
- [ ] Paddock rest is visible and continuous grazing has a cost.
- [ ] A failed action leaves the flock unchanged and names the next step.

## Core dependencies (out of scope)

- Copper toxicity thresholds, mortality, wool grades and growth curves are engine calibration.
- Lamb and wool prices and buyer grading are catalog/engine truth.
- Flystrike, parasite and heat probabilities come from engine disease and weather models.
- Shearing labour availability is a worker/contractor system detail.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - complete herd projection
  - shop species cards
  - herd standstill/withdrawal
- **Still open** (this report's own Gaps):
  - No Wool tab and no wool clip view: shearing is a flat button (`action-catalog.ts:373-382`) while the engine mints a graded wool lot with a fleece grade and heat relief (`livestock-husbandry.ts:1946-2063`). - still open
  - No fleece age or second-shear state: `daysSinceLastShear` and the rejection reason exist in the engine (`livestock-husbandry.ts:1946-2035`) but the dashboard shows only the code text (`language.ts:32-38`). - still open
  - No mineral safety: `mineral.copperBand` is projected (`observe-alerts.ts:3663-3666`; `observe.ts:1320-1323`) but nothing warns before a cattle-mineral feed; the form is the generic ration picker (`animals-desk.tsx:701-710`). - _likely addressed - verify_ (wave: "complete herd projection")
  - No FAMACHA/scrapie/lameness rows: the aliases are documented only in the tool description (`livestock.ts:92`) and appear nowhere in `action-catalog.ts`. - still open
  - No flystrike banner: the engine band (`observe-views.ts:3681`) and heat flags (`observe.ts:1276-1278`) never reach a screen. - still open
  - No lambing watch or ewe rows: the herd is aggregate (`observe.ts:1254`) and reproduction is a single timeline (`herd-plan.ts:241-273`). - still open
  - Wool/lamb/cull sales are one generic form; the quality schedule and cull quote are not shown before confirm. - still open
  - No copper event card; a toxicity would arrive as a journal line at best. - still open
  - No shearing contractor booking from the flock, and the crew panel has no chore coverage (`workforce-panel.tsx:36-147`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
