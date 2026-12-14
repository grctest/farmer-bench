# Transplant chill and establishment - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/71-transplant-chill-establishment-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Nursery card now reads the engine transplant slice and shows readiness, plugs, health, tonight's seeded low with the 80% band, the establishment estimate, the frost gate, a six-night warm-window comparison and a per-field stand reconciliation, but the hand-off dialog with implied population and warm-window counterfactual, the settled-population reconciliation back to the consumed batch, and the season recap comparison are still absent.

## What the prompt asks for

- Read a batch before hand-off: readiness, plug count, age, night temperature and the planting window.
- Show the chill factor as establishment derived from the seeded night cold, labelled an estimate, never a caller bonus.
- Hand off cleanly: one batch consumed once, population set from the persisted factor.
- Carry the consequence into stand quality and eventual grade through the planting settlement.
- Compare tonight with the next warm night and the expected establishment difference.
- Score the season: a fixed-seed cold night against a warm counterfactual, with yield and cash.
- Warn on frost, an aging batch and a cold hand-off night; never hide the batch consumption or the cost of waiting.
- Support hold/wait, a nursery summary, a hand-off dialog, a stand card and a recap comparison.
- Accessibility: night temperature as number plus band plus frost word, tabular percentages, keyboard dialog with the warm window as an equal option, reduced motion, plain-language tooltips.
- Workers: transplanting as a work order with crew and machine; automation may hold a batch on frost but the commit stays explicit.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Batch card: readiness, plugs, health, night low, window | yes | no | no | `NurseryCard` renders crop, batch id, Ready/Window closed badge, plugs, health, window and tonight's low (`nursery-card.tsx:88-174`); mounted on the Field desk (`field-desk.tsx:1256`) and Crop desk (`crop-desk.tsx:2050`); seven tests cover it (`nursery-card.test.ts:75-286`) |
| Batch age | partial | no | no | The card shows days-to-ready and window days remaining (`nursery-card.tsx:129-159`), not the age since the batch was raised |
| Night band and forecast uncertainty | partial | no | no | Today's 80% band comes from `WeatherDayView.band` (`nursery-card.tsx:27-28,162-173`; `protocol.ts:2915-2944`); the six-night forecast rows carry no band (`observe-views.ts:5993-6005`) |
| Establishment derived from the seeded night, labelled estimate | yes | partial | partial | Engine preview `transplantEstablishmentPreview` (`transplants.ts:374-389`) from `weatherFactorForNightMin` (`transplants.ts:341-355`); projected at `observe-views.ts:5961-5968`; gauge tagged `est.` (`nursery-card.tsx:175-191`; `game-ui.tsx:136-193`); factor returned only after commit in the tool (`crop-animal-expansion.ts:1017-1020`) |
| Hand-off dialog with implied population and warm alternative | no | partial | partial | The Plant button opens the generic schema form with `batchId` prefilled (`nursery-card.tsx:250-266`; `GameScreen.tsx:391-419`; `action-catalog.ts:1490-1499`); the dry-run preview shows an outcome banner only (`action-dialog.tsx:251-292`; `registry.ts:218-236`); no population and no warm-window comparison inside the dialog |
| One batch consumed exactly once | partial | yes | partial | `useTransplantBatch` removes the batch and refuses unknown, not-ready, expired or occupied cases (`transplants.ts:446-520,457-472,515`); the tool result names the batch and factor (`crop-animal-expansion.ts:1052-1067`); the card shows no receipt for the consumed batch |
| Stand population and quality effect after hand-off | partial | partial | partial | Establishment credit, stand and target appear on the stand card (`field-stand-card.tsx:541-567`) and in the Nursery reconciliation (`nursery-card.tsx:321-345`); no quality or grade effect is shown, though the credit enters yield (`crop-completion.ts:994-997`) |
| Recap warm-window counterfactual | no | no | no | The card keeps a `Not published` row (`nursery-card.tsx:309-312`); the season recap has no transplant section (`season-recap.tsx:86-176`; `game/season-recap.ts:283-321`) |
| Frost, aging and cold-night warnings | yes | partial | partial | Alerts are projected and rendered with severity and next step (`transplants.ts:565-619`; `observe-views.ts:6010-6024`; `nursery-card.tsx:272-294`); frost gate and failed-stand risk (`nursery-card.tsx:192-211`); `Window closed` badge (`nursery-card.tsx:125-127`) |
| Hold or wait action | no | no | no | The catalog offers raise and plant only (`action-catalog.ts:1480-1499`); the transplant engine has no hold verb, so there is nothing to automate |
| Nursery summary: batches by readiness, plugs, next window | partial | no | no | The header shows batch count and ready count (`nursery-card.tsx:75-81`), not plugs available or the next window |
| Empty state, glossary and keyboard path | partial | partial | no | Empty copy (`nursery-card.tsx:59-71`); glossary entries for establishment, hardening off and plug (`glossary.ts:79-99`); tabular figures (`nursery-card.tsx:141-174`); no dedicated keyboard hand-off dialog |
| Work order for transplanting | yes | yes | partial | `plant_transplants` creates a planting work order before consuming the batch (`crop-animal-expansion.ts:948-1008`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list, record or alert; no = absent.

## Gaps

- No hand-off dialog: the Plant button opens the generic schema form, which shows no night low, expected establishment, implied population or warm-window alternative (`nursery-card.tsx:250-266`; `GameScreen.tsx:391-419`; `action-dialog.tsx:251-292`).
- No implied population: the card explicitly says the settled population is not published (`nursery-card.tsx:317-320`), because the settlement applies the plug count against the crop target rather than plugs times establishment.
- No reconciliation back to the consumed batch: stand rows key on the field id from `populationBonusSplit` (`nursery-card.tsx:29-58,321-345`; `observe-views.ts:760-777`), so the player cannot tell which batch produced the credit.
- No season comparison: the recap has no transplant row (`season-recap.tsx:86-176`; `game/season-recap.ts:283-321`); the card honestly keeps a `Not published` counterfactual row (`nursery-card.tsx:309-312`).
- No hold/wait verb or automation hold: the catalog has raise and plant only (`action-catalog.ts:1480-1499`), so "wait for a warmer night" is a mental decision, not an action.
- The six-night forecast omits the 80% band even where the weather day publishes one (`protocol.ts:2935-2943`; `observe-views.ts:5993-6005`), so the warm window reads as a point estimate.
- No hardening trend or humidity lever: health is a single reading and the card admits the gap (`nursery-card.tsx:313-316`), while the engine applies nightly disease pressure (`transplants.ts:523-562`).
- Raw tool names leak into player copy in alerts and reconciliation (`nursery-card.tsx:288-290,339-341`), against the "without a tool name" criterion.
- No batch age is shown; the card shows the ready/expiry window instead (`nursery-card.tsx:129-159`).

## Proposed UX

- **Hand-off sheet:** a dedicated dialog led by the batch (`TRANS-0-1 · Pumpkin · 4,800 plugs · health 96%`), the single destination field picker, and a night block `Tonight 3 °C · band -1 to 6 · frost risk low`.
- **Establishment and population:** `Expected establishment 91% (estimate, health x night cold)` then `Implied population about 4,370 plants (estimate; the stand settles at planting)` - both labelled, both from the engine preview, never recomputed in the client.
- **Warm-window alternative as an equal card:** `Wait 2 days: day 42, low 9 °C, establishment 96%, but the window closes in 1 day` - reuse the card's warm/best selection (`nursery-card.tsx:96-112,215-249`) inside the dialog, with the cost of waiting stated.
- **Confirm and receipt:** the button names both objects (`Use batch TRANS-0-1 on F-4`); after commit a receipt `TRANS-0-1 → F-4 · establishment 91% · credit 2.0% · stand 4,370 of 4,900` with a link to the stand card, so the batch is visibly consumed once.
- **Hold control:** a `Hold this batch` action on the row with the next window and the expiry day, plus a held chip; automation can then hold on frost without touching the explicit commit.
- **Stand reconciliation attribution:** extend the row with the batch id and hand-off day (`F-4 · from TRANS-0-1 · day 139 · credit 2% · stand 4,370 of 4,900 target`).
- **Human verbs:** replace `next step raise_transplants` with `Next: raise a batch` and `next step plant_transplants` with `Next: plant this batch` in alerts and reconciliation.
- **Forecast honesty:** each forecast row shows its band when published, otherwise `band not published`; the warm window keeps the frost-override warning (`nursery-card.tsx:245-247`).
- **Recap:** one comparison row only when the engine publishes a warm counterfactual (`cold night vs warm night: stand, yield, cash`); otherwise keep `Not published`.
- **Progressive disclosure:** summary -> batch row -> hand-off sheet -> receipt -> stand -> recap; one expanded batch at a time.
- **Primary flow:** notice readiness and tonight's low -> compare tonight with the warm window -> choose plant or hold -> confirm batch and field with the estimate and implied population -> read the receipt -> see the stand credit -> plan the next batch around the cold risk.

## Data and server needs

- Already published: `TransplantDeskView` on the desks (`protocol.ts:1972-2027,2159`), the seeded night (`observe-views.ts:5895-5906`), the six-night forecast (`observe-views.ts:5983-6007`), alerts (`observe-views.ts:6010-6024`) and per-field `populationBonusSplit` (`observe-views.ts:760-777,3925-3928`).
- Need a non-consuming `plant_transplants` preview that returns the factor, implied population and frost verdict; today the dry run executes the whole tool on a clone and returns only factor and bonus (`crop-animal-expansion.ts:1002-1067`; `action-dialog.tsx:251-292`).
- Need a consumed-batch record (batch id, field, day, factor, population) on the field or as a hand-off receipt entity, so the card can stop at the batch after consumption.
- Need the warm-window counterfactual as an engine projection; no counterfactual run exists in the transplant engine (`transplants.ts`), so the recap must stay `Not published`.
- Need the per-night 80% band joined into `windowForecast`; the weather day already carries `band.tMinC` (`protocol.ts:2935-2943`).
- Need a quality or grade projection from the establishment credit; the credit enters yield at settlement (`crop-completion.ts:994-997`) but no readout shows the expected quality.
- Need a hold verb in the engine and catalog if "wait" is to be an action (`action-catalog.ts:1480-1499`).
- Keep the client formula-free: any new number calls `transplantEstablishmentPreview` (`transplants.ts:374-389`).

## Accessibility

- The night low is a number with a band and a frost word, never colour alone (`nursery-card.tsx:162-173,192-211`).
- Establishment and population use percentages and counts with tabular figures (`nursery-card.tsx:141-174`).
- The hand-off sheet must trap focus, close on Escape and give the warm window equal button weight; today's generic dialog has none of that comparison (`action-dialog.tsx:251-292`).
- `MetricGauge` exposes `aria-valuetext` and appends `estimate` for assistive tech (`game-ui.tsx:188-193`).
- Reduced motion: the card adds no animation today; the receipt and stand fill should end on the settled value.
- Plain-language tooltips already exist for `establishment`, `hardening off` and `plug` (`glossary.ts:79-99`).

## Player mental model and learnability

- **Prerequisites:** plugs must root, cold nights reduce establishment, and a batch is finite and expires.
- **Likely misconception:** "if the batch is ready, plant it" - the card separates `Ready` from the frost gate (`nursery-card.tsx:123-133,192-211`).
- **First success:** a warm hand-off with a full stand and the credit visible on both the stand card and the Nursery reconciliation (`field-stand-card.tsx:541-567`; `nursery-card.tsx:321-345`).
- **Teaching order:** readiness -> tonight's low and band -> establishment estimate -> warm window -> hand-off -> stand -> recap.
- **Safe practice:** practice mode with a hardy crop and a mild first night.

## Usability risks

- **The factor read as a guarantee** - prevention: `est.` tag, band and the "health x night cold" label (`nursery-card.tsx:175-191`); recovery: the stand reconciliation (`nursery-card.tsx:321-345`).
- **The batch double-consumed** - prevention: one batch in the dialog and a button naming batch and field; recovery: the engine refuses a repeat (`transplants.ts:457-472`), but no receipt shows the completed hand-off.
- **The warm-window cost hidden** - prevention: the card states when the window closes first (`nursery-card.tsx:240-244`); recovery: there is no hold action to take.
- **Trust risk: the population disagrees with the factor** - prevention: credit and stand appear together (`field-stand-card.tsx:541-567`); the missing batch attribution leaves the link to the hand-off unproven.

## Emotional experience and pacing

- **Before:** parental pride in the tray and a glance at the sky - the card's tonight line is the only sky.
- **During:** the decision is split between the card and a generic form, so the frost tension has no single stage.
- **After:** the credit and stand land on the field card, but nothing ties them back to the batch the player raised.
- **Peak and ending:** the peak should be the hand-off confirmation, which is still a form submit; the ending is the stand row, which is quiet and honest.

## Juice and feedback moments

- **Batch reaches ready** (level 2): the Ready badge and establishment gauge appear; reduced motion: static badge; sound: a soft chime, opt-in.
- **Warm window found** (level 2): the `Warm window day 42 · 96%` line; reduced motion: static line; sound: none.
- **Hand-off completes** (level 3): today only the generic outcome banner (`action-dialog.tsx:251-292`); the receipt could fill the stand meter to the settled population; reduced motion: final meter; sound: one planter pass, opt-in.

## Open questions

- Should the warm-window comparison live inside the hand-off dialog or stay on the batch card?
- Is the establishment credit the right reconciliation key, or should the stand show the consumed batch id?
- Should the season recap compare a cold hand-off with a warm run, or only report the actual hand-off until the engine can project a counterfactual?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name - the buttons are plain, but alerts print `raise_transplants` and `plant_transplants` (`nursery-card.tsx:288-290,339-341`).
- [ ] Every expensive or irreversible action has a preview and a confirmation - the dialog previews state changes, but the hand-off preview lacks establishment, population and the warm alternative (`action-dialog.tsx:251-292`).
- [x] The result is visible in the journal/inbox and inspectable - the tool result and alerts are published, though no batch receipt exists (`transplants.ts:565-619`; `crop-animal-expansion.ts:1052-1067`).
- [x] The batch card shows readiness, plugs, night temperature and the window (`nursery-card.tsx:88-174`).
- [x] Establishment is derived from the night weather, not a caller-supplied bonus (`transplants.ts:374-389`).
- [x] One hand-off consumes one batch exactly once (`transplants.ts:446-520,515`).
- [ ] The stand population and quality effect appear after hand-off - population and credit appear, quality does not (`field-stand-card.tsx:541-567`).
- [ ] The recap shows a warm-window counterfactual - only a `Not published` row exists (`nursery-card.tsx:309-312`).
- [x] Forecast uncertainty and unpublished values are shown honestly - today's band and the `Not published` rows (`nursery-card.tsx:162-173,309-320`).

## Core dependencies (out of scope)

- Establishment from night temperature, batch consumption and population are engine transplant rules (`transplants.ts`); the UI displays them and never recomputes them.
- Night temperature comes from engine weather (`weatherForRunDay` via `transplants.ts:341-355`); the UI shows the band and the frost flag.
- A warm-window counterfactual requires an engine-published comparison run; without it the recap must not invent one.
- Yield and NAV effects remain engine settlement (`crop-completion.ts:994-997`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No hand-off dialog: the Plant button opens the generic schema form, which shows no night low, expected establishment, implied population or warm-window alternative (`nursery-card.tsx:250-266`; `GameScreen.tsx:391-419`; `action-dialog.tsx:251-292`).
  - No implied population: the card explicitly says the settled population is not published (`nursery-card.tsx:317-320`), because the settlement applies the plug count against the crop target rather than plugs times establishment.
  - No reconciliation back to the consumed batch: stand rows key on the field id from `populationBonusSplit` (`nursery-card.tsx:29-58,321-345`; `observe-views.ts:760-777`), so the player cannot tell which batch produced the credit.
  - No season comparison: the recap has no transplant row (`season-recap.tsx:86-176`; `game/season-recap.ts:283-321`); the card honestly keeps a `Not published` counterfactual row (`nursery-card.tsx:309-312`).
  - No hold/wait verb or automation hold: the catalog has raise and plant only (`action-catalog.ts:1480-1499`), so "wait for a warmer night" is a mental decision, not an action.
  - The six-night forecast omits the 80% band even where the weather day publishes one (`protocol.ts:2935-2943`; `observe-views.ts:5993-6005`), so the warm window reads as a point estimate.
  - No hardening trend or humidity lever: health is a single reading and the card admits the gap (`nursery-card.tsx:313-316`), while the engine applies nightly disease pressure (`transplants.ts:523-562`).
  - Raw tool names leak into player copy in alerts and reconciliation (`nursery-card.tsx:288-290,339-341`), against the "without a tool name" criterion.
  - No batch age is shown; the card shows the ready/expiry window instead (`nursery-card.tsx:129-159`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
