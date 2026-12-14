# Dry bean - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/10-dry-bean.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - dry bean plants, stresses, harvests, stores and sells through the generic Crop, Storage and Market desks, and the engine already settles pod shatter past Oct 20, the 22% severe-moisture gate, the 35 °C drying-air ceiling, Sclerotinia host pressure and splits/foreign-material refusals, but the dashboard has no shatter card, no dryer control, no 22% gate at harvest, no Sclerotinia rotation note and no way to see why a buyer refused the lot.

## What the prompt asks for

- A dry-bean field page with field id, stand stage and GDD, preceding crop and pathogen pressure, harvest and drying work orders, bins and opening NAV.
- A named trigger and the public action that reaches it: late planting, a skipped harvest, a wet harvest, an overheated dryer, a hot bin or a buyer rejection.
- The first persisted consequence shown immediately: stand, disease pressure, grain moisture, inventory, work order or liability.
- Bounded delayed degradation: pod-shatter loss, moisture gain, shrink, bin spoilage, mycotoxin and sample-grade risk and dock.
- Spread: Sclerotinia from a sunflower predecessor, wet lots damaging shared bins, rejected lots reaching buyers and cash.
- Persistence across tick, phase and year boundary: failed stand, rotation pathogen pressure, hot-bin state, sample lots and receivables.
- Observation before irreversible loss: disease pressure, pod set, harvest moisture, dryer temperature and bin heat.
- Recovery priced once with residual damage kept: re-drying, aeration, reconditioning, re-grading, feed diversion and replant.
- Refusal and valuation traced through every outlet: moisture dock, splits, foreign material and sample grade.
- Settlement reconciled exactly once across inventory, shrink, drying, freight, cash, receivables, liabilities and NAV.
- Warnings for the shatter deadline, frost at pod fill, wet harvest, dryer above 35 °C, bin heating, Sclerotinia pressure and sample-grade risk; never hide a heat-damage discount, a sample refusal, a Sclerotinia loss or a partial reconditioning.
- Estimates labelled: projected shatter and drydown are estimates; the settled ticket is not.
- A dry-bean empty state: "No dry beans yet. Plant from the Crops desk; harvest before the pods shatter."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dry-bean field page: stage/GDD, predecessor and pathogen pressure, work orders, bins, NAV | partial | partial | partial | Field cards show stage, GDD%, soil temp/water, rain and crust (`src/_astro/src/game/crop-plan.ts:71-174`; `src/_astro/src/components/game/crop-desk.tsx:984-1029`); the predecessor appears only as "After <crop>" (`crop-desk.tsx:1031-1038`). Pathogen pressure is not on the field card, and NAV is not shown. |
| Pod-shatter deadline card with loss per day and a harvest action | partial | partial | no | The engine settles 12 lb/day past Oct 20 up to 400 lb and raises a high alert (`src/farmbench/engine/crop-quality.ts:2097-2120`; `src/farmbench/engine/observe-alerts.ts:1373-1390`). The client shows the alert only as a free-text loss explanation (`crop-desk.tsx:1144-1178`), with no deadline countdown or loss estimate. |
| Harvest-moisture card with the 22% severe gate | partial | partial | no | The engine gate and dock rows are explicit (`crop-quality.ts:2199-2230`), but the harvest-readiness panel applies a generic 15% rule to every crop (`crop-plan.ts:338-344`) and the storage passport warns at 15% only (`src/_astro/src/game/lot-quality.ts:389-393`, `:648-658`). 22% is never named. |
| Dryer control panel with the 35 °C limit and heat-damage risk | no | partial | no | The engine caps dry-bean air at 35 °C (`src/farmbench/engine/drying.ts:1844`, `:1904`, `:1910-1915`). The frontend has no dryer control: the "Bins & dryer" panel lists lots and risk badges only (`crop-desk.tsx:1180-1222`), and storage guidance is advisory text (`lot-quality.ts:660-706`). Manual reaches drying through generic storage tools (`src/_astro/src/game/action-catalog.ts:586-593`). |
| Bin heat page with temperature, spoilage and aeration | partial | partial | no | The structure card shows heating/wet-holding/sample badges (`src/_astro/src/components/game/storage-desk.tsx:349-357`) and the risk table lists moisture, held days and flags (`storage-desk.tsx:376-447`); there is no temperature trace or aeration action with a preview. |
| Sclerotinia pressure from the sunflower predecessor | partial | partial | no | The host map ties sunflower and dry bean to `sclerotinia` and a timing grade exists (`crop-quality.ts:1624-1626`, `:2054`). The rotation hint only knows legumes and continuous cropping (`crop-plan.ts:216-247`), while the pest desk can list field pest profiles and pressure generically (`src/_astro/src/components/game/pest-desk.tsx:534-553`, `:760-770`). |
| Buyer gate: splits, foreign material, moisture, sample grade, fallback outlet | partial | partial | no | The quote shows moisture, dockage, sample grade and mycotoxin risk (`lot-quality.ts:92-187`); `SaleableLotView` carries no splits or foreign-material fields (`src/_elysia/app/src/protocol.ts:647-679`), and the sale wizard has no refusal or fallback path (`src/_astro/src/components/game/grain-sale-wizard.tsx:88-141`). |
| Rotation note naming the sunflower predecessor | partial | partial | no | "After sunflower" is shown (`crop-desk.tsx:1031-1038`) with no disease note, while the engine enforces a three-year interval for dry bean (`crop-quality.ts:1644-1653`). |
| Warnings: shatter, frost at pod fill, wet harvest, hot dryer, bin heat, sample risk | partial | partial | no | Alerts surface as journal/loss text (`crop-plan.ts:365-389`) and bin badges (`crop-desk.tsx:1210-1215`); the stand card has a forecast band (`src/_astro/src/components/game/field-stand-card.tsx:133-154`). No dryer or shatter warning card exists. |
| Drying preview: temperature against 35 °C, expected heat damage | no | partial | no | `ActionDialog` previews the engine dry-run and ticket (`src/_astro/src/components/game/action-dialog.tsx:133-151`, `:251-354`), but no frontend action exposes a dryer temperature input, so there is nothing to preview. |
| Estimates labelled apart from settled values | partial | partial | no | The stand forecast is labelled "(estimate …)" (`field-stand-card.tsx:145-153`) and attributed loss says "estimate" (`crop-desk.tsx:609-613`); shatter and drydown are not shown at all. |
| Dry-bean empty state | no | no | no | "No fields reported." (`crop-desk.tsx:978-980`), not the dry-bean copy. |

Legend: yes = the surface covers it; partial = some data or step exists but the crop-specific decision is missing; no = nothing today. Evidence cites the current source.

## Gaps

- The shatter deadline is invisible until the alert text appears: `DRY_BEAN_SHATTER_DEADLINE_DAY` and the 12 lb/day curve (`crop-quality.ts:2097-2120`) are never read by the client, and the alert (`observe-alerts.ts:1373-1390`) has no countdown, pod count or projected pounds before the deadline.
- No dryer control exists, so the 35 °C limit (`drying.ts:1904`, `:1910-1915`) cannot be respected or violated deliberately; the "Bins & dryer" panel (`crop-desk.tsx:1180-1222`) is a lot list.
- The 22% severe gate (`crop-quality.ts:2199`) is replaced in the UI by a generic 15% harvest note (`crop-plan.ts:338-344`) and a 15% storage warning (`lot-quality.ts:389-393`, `:648-658`).
- Sclerotinia's sunflower link (`crop-quality.ts:1624-1626`) is not explained by `rotationHint` (`crop-plan.ts:216-247`), which reads only the predecessor id and prints legume notes.
- Splits and foreign material cannot be diagnosed: the protocol lot view has `crackedGrainPct` and `dockagePct` but no splits or foreign-material share (`protocol.ts:647-679`), so a refusal reason from `cropQualityRefusal` (`crop-quality.ts:2260-2310`) cannot be shown line by line.
- Heat damage is not itemised: the engine carries `overheated` into germination and refusal (`crop-quality.ts:2149-2170`, `:2324-2345`), but the lot passport shows no heat-damage line.
- The recondition action is engine-only; the frontend catalog has no reconditioning verb (`action-catalog.ts:44-947`).
- Bin heat is a badge, not a page: `storage-desk.tsx:349-357` shows "heating" with no temperature, trend or aeration preview.
- No dry-bean, shatter, splits or Sclerotinia terms in the glossary (`src/_astro/src/game/glossary.ts:18-422`).
- `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the crop desk guesses keys (`crop-desk.tsx:78-98`).

## Proposed UX

- **Dry-bean field page** from the Crop desk bean card: header with acres, stage, GDD against 1,100 at the 10/30 base, pod set, moisture, disease pressure, days to Oct 20 and NAV.
- **Shatter card:** pod maturity, standing pods, "~12 lb/day past Oct 20 (cap 400 lb)", days left, and a "Cut now" action prefilled with `harvest_field`; after the deadline the accrued pounds and the grade effect stay pinned.
- **Moisture card:** current moisture against the 22% severe gate with a plain sentence of what changes above it (refusal, sample grade, dock), and the 16/18/22 dock steps as a small ladder.
- **Dryer panel:** a batch picker, an air-temperature dial capped at 35 °C with an amber edge from 33 °C, expected moisture removal, fuel cost and heat-damage risk; the preview shows "at 38 °C: heat damage ~11%, germination loss, malting/grade effect".
- **Bin page:** lot temperature, moisture, days held against the window, spoilage to date and an Aerate action with a cost preview; shared-bin warning when a wet lot sits next to a dry one.
- **Rotation note:** "Previous crop: sunflower · Sclerotinia risk · 3-year interval since dry bean in 2023", with the pathogen chain in the history.
- **Buyer gate:** moisture, splits, foreign material, sample grade, mycotoxin and DON per outlet, a fallback outlet, and a refusal that keeps the lot selected with the reason and next valid action.
- **Primary flow:** Crops desk → dry-bean card → field page → shatter or moisture warning → harvest → dryer batch → preview → confirm → journal → bin → gate → ticket.

## Data and server needs

- Type `TurnContext.fields` (`protocol.ts:1199`) with stage, gddFraction, pod set, moisture, disease pressure, days past the shatter deadline and estimated shatter pounds.
- Add splits, foreign material, heat damage, DON risk and germination to `SaleableLotView` (`protocol.ts:647-679`) so refusal reasons can be explained.
- Add `StorageLotView` fields for dryer air temperature, elapsed drying hours, heat damage and the 35 °C limit (`protocol.ts:838-860`).
- Expose a dryer batch preview from `src/farmbench/engine/drying.ts:1075-1190` as a typed preview section.
- Structure the shatter alert (`observe-alerts.ts:1373-1390`) with deadline, accrued pounds and cap instead of a sentence.
- Surface the Sclerotinia host chain from `crop-quality.ts:1624-1626` and the three-year interval (`:1644-1653`) in the field history projection.
- Add reconditioning and aeration actions to the frontend catalog, backed by the existing storage/forage tools.

## Accessibility

- Keyboard path: farm map field group (`src/_astro/src/components/game/farm-board.tsx:181-234`) → bean card → field page → dryer panel → `ActionDialog` (focus trap, `action-dialog.tsx:64`) → Review → Do it.
- Shatter, moisture, heat damage and DON are icon plus text, never colour alone; the 35 °C limit is written on the dial and in the error copy.
- Numbers in %, °C, bu/ac, lb and ¢/bu, tabular; the moisture ladder always shows the unit.
- Reduced motion freezes the pod-shatter animation and the dryer gauge easing; sound is opt-in.
- Plain copy for Sclerotinia, splits, foreign material and sample grade, with first-use glossary tooltips (new entries needed).

## Player mental model and learnability

- **Prerequisites:** beans mature in pods that drop seed; drying too hot damages them; some diseases share hosts across years.
- **Likely misconception:** "harvest is harvest - moisture only matters at sale." The field card must show that the shatter deadline and the harvest moisture both set the grade before the buyer ever sees the lot.
- **First success:** a clean harvest just before the deadline and a dryer run at 34 °C.
- **Teaching order:** planting window → pod set → shatter deadline → harvest moisture → dryer temperature → bin heat → buyer grade.
- **Safe practice:** Practice mode with a shatter event and an overheated dryer, both reversible only at a cost.

## Usability risks

- **The shatter deadline is missed silently** - prevention: the deadline is pinned on the field card from pod set with a projected loss; recovery: the loss is itemised on the lot and the field history.
- **The dryer is set too hot** - prevention: the dial has a hard 35 °C maximum with a warning at the edge; recovery: lower it, and the heat-damage discount stays visible.
- **Sclerotinia seems random** - prevention: the rotation note names the sunflower predecessor; recovery: the history shows the pressure chain.
- **A sample lot is shopped to another buyer** - prevention: every outlet reads the same splits, foreign-material and DON truth; recovery: the ticket shows the same result.

## Emotional experience and pacing

- **Before:** the specialty-premium promise - this crop is worth the care.
- **During:** deadline pressure at harvest, then the patient, careful dryer watch.
- **After:** relief at a clean grade, or the specific frustration of heat damage you caused.
- **Peak and ending:** the peak is the last pod in the tank before the deadline; the ending is the buyer's grade sheet. Remove panic, keep the precision.

## Juice and feedback moments

- **Shatter tick** (level 2): the pod card marks one pod fallen and the loss estimate rises; reduced motion: static count; sound: a dry pop, opt-in.
- **Dryer at the limit** (level 2): the gauge holds at 35 °C with an amber edge; reduced motion: static gauge; sound: none.
- **Buyer grade sheet** (level 3): each dock lands on the ticket in sequence; reduced motion: final sheet; sound: one paper rustle, opt-in.

## Open questions

- How much Sclerotinia history should be visible before planting?
- Should the dryer be a batch plan or a continuous dial for a student?
- Does a sample-grade refusal teach more than a docked price?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The shatter deadline is visible before pod set finishes.
- [ ] The 22% severe-moisture gate is shown at harvest.
- [ ] The dryer's 35 °C limit is enforced and heat damage is itemised.
- [ ] Sclerotinia pressure from the sunflower predecessor is visible.
- [ ] Every outlet consumes the same moisture, splits, foreign-material and DON truth.

## Core dependencies (out of scope)

- Pod-shatter, Sclerotinia and drying heat-damage models are engine calibration (`src/farmbench/engine/crop-quality.ts:2054-2230`; `src/farmbench/engine/drying.ts:1904`).
- The 35 °C drying limit, moisture gates and grade discounts are catalog and engine truth.
- Settlement, shrink and NAV are engine settlement; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The shatter deadline is invisible until the alert text appears: `DRY_BEAN_SHATTER_DEADLINE_DAY` and the 12 lb/day curve (`crop-quality.ts:2097-2120`) are never read by the client, and the alert (`observe-alerts.ts:1373-1390`) has no countdown, pod count or projected pounds before the deadline.
  - No dryer control exists, so the 35 °C limit (`drying.ts:1904`, `:1910-1915`) cannot be respected or violated deliberately; the "Bins & dryer" panel (`crop-desk.tsx:1180-1222`) is a lot list.
  - The 22% severe gate (`crop-quality.ts:2199`) is replaced in the UI by a generic 15% harvest note (`crop-plan.ts:338-344`) and a 15% storage warning (`lot-quality.ts:389-393`, `:648-658`).
  - Sclerotinia's sunflower link (`crop-quality.ts:1624-1626`) is not explained by `rotationHint` (`crop-plan.ts:216-247`), which reads only the predecessor id and prints legume notes.
  - Splits and foreign material cannot be diagnosed: the protocol lot view has `crackedGrainPct` and `dockagePct` but no splits or foreign-material share (`protocol.ts:647-679`), so a refusal reason from `cropQualityRefusal` (`crop-quality.ts:2260-2310`) cannot be shown line by line.
  - Heat damage is not itemised: the engine carries `overheated` into germination and refusal (`crop-quality.ts:2149-2170`, `:2324-2345`), but the lot passport shows no heat-damage line.
  - The recondition action is engine-only; the frontend catalog has no reconditioning verb (`action-catalog.ts:44-947`).
  - Bin heat is a badge, not a page: `storage-desk.tsx:349-357` shows "heating" with no temperature, trend or aeration preview.
  - No dry-bean, shatter, splits or Sclerotinia terms in the glossary (`src/_astro/src/game/glossary.ts:18-422`).
  - `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the crop desk guesses keys (`crop-desk.tsx:78-98`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
