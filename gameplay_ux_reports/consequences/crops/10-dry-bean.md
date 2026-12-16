# Dry bean - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/10-dry-bean.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the harvest readiness gauge already shows the 22% severe-moisture gate and the bin strip shows heating and holding windows, but the shatter deadline, the 35 °C drying-air ceiling, the heat-damage receipt and the Sclerotinia predecessor never reach a screen, and the sale gate has no splits, foreign-material or DON row.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/10-dry-bean.e2e.ts` · 13 expected · 0 unexpected · 0 flaky · 239 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The shatter deadline is visible before pod set finishes | gap holds | gap: DB2 - the shatter deadline is absent: the harvest window is an unread catalog field, the generic work-window primitive is only rendered by the Perennial desk, and the shatter curve ignores acres and is absent from zoned settlement [assertion: Error: expect(locator).toBeVisible() failed] |
| The 22% severe-moisture gate is shown at harvest | gap holds | gap: DB1 - the gate is repeated by harvestReadiness only when a moisture reading exists; on the field page it is not shown with the cost of waiting or a harvest-now action, and a pound dry-bean lot cannot enter a bin, dryer or haul [assertion: Error: expect(locator).toBeVisible() failed] |
| The dryer's 35 °C limit is enforced and heat damage is itemised | gap holds | gap: DB1 - the 35 °C ceiling and the stamped heat-damage share exist on the lot but are dropped before the player sees them; no dryer panel or receipt itemises heat damage, and pound dry-bean lots are refused by the dryer [assertion: Error: expect(locator).toBeVisible() failed] |
| Sclerotinia pressure from the sunflower predecessor is visible | gap holds | gap: Gate 4 (Partially functional) propagates Sclerotinia between sunflower and dry bean through the shared host group, but the rotation hint names only a generic previous crop - the sunflower host chain and its pressure band are never shown before harvest [assertion: Error: expect(locator).toBeVisible() failed] |
| Every outlet consumes the same moisture, splits, foreign-material and DON truth | gap holds | gap: DB5 and Gate 8 (Partially functional) - splits and foreign material are settlement inputs with no player-facing row, the mycotoxin index renders only above zero so an untested DON is indistinguishable from a clean one, and a signed specialty contract does not count at harvest [assertion: Error: expect(locator).toBeVisible() failed] |
| The dryer temperature is bounded at 35 °C, unit-labelled, defaulted, and its… | gap holds | gap: DB1 - there is no dryer control on the desk; the curated dry-grain action exposes only target moisture, the engine ignores dryingTempC, and a pound dry-bean lot cannot enter the dryer at all. [assertion: Error: expect(locator).toBeVisible() failed] |
| Review is blocked with a local message above 35 °C rather than silently clamping the… | gap holds | gap: DB1 - no dryer temperature input exists, so neither a local blocking message nor a silent clamp can be observed. [assertion: Error: expect(locator).toBeVisible() failed] |
| An untested DON value reads "not tested", never 0 | gap holds | gap: the mycotoxin index renders only when it is above zero, so "not tested" and "tested clean" look identical and an untested value can read as zero. [assertion: Error: expect(locator).toBeVisible() failed] |
| The dryer receipt shows final moisture, shrink and heat damage together | gap holds | gap: DB1 - no drying receipt exists on the desk, and the action receipt shows only cents fields - final moisture, shrink and heat damage never appear together. [assertion: Error: expect(locator).toBeVisible() failed] |
| The dryer panel at 360 px has no horizontal overflow and no serious or critical axe… | gap holds | gap: DB1 - there is no dryer panel or dryer dialog to open on the Crops desk. [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- Baseline: dry-bean field id, stage/GDD, preceding crop and pathogen pressure, harvest and drying work orders, bins and opening NAV.
- Trigger in the player's words: late planting, skipped harvest, wet harvest, an overheated dryer, a hot bin or a buyer rejection, with the public action that reaches it.
- Immediate damage: the first persisted stand, disease-pressure, grain-moisture, inventory, work-order or liability change.
- Delayed degradation with bounds and integer settlement: pod shatter, moisture gain, shrink, bin spoilage, mycotoxin and sample-grade risk and dock.
- Spread: Sclerotinia from a sunflower predecessor, wet lots damaging shared bins, rejected lots reaching buyers and cash.
- Persistence across tick, phase and crop-year: failed stand, rotation pathogen pressure, hot-bin state, sample-grade lots and receivables.
- Observation: disease pressure, pod set, harvest moisture, dryer temperature and bin heat before irreversible loss.
- Recovery priced once: re-drying, aeration, reconditioning, re-grading, feed diversion and replant, with residual damage kept.
- Refusal and valuation: moisture dock, splits, foreign material and sample grade traced through every outlet.
- Settlement: inventory, shrink, drying, freight, cash, receivables, liabilities and NAV reconciled exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: id, stage/GDD, preceding crop, pathogen pressure, work orders, bins, NAV | partial | partial | no | Stress chips `crop-plan.ts:71-174`; rotation hint `crop-plan.ts:491-532`; bins `crop-desk.tsx:2184-2226`; NAV only in Finance `finance-desk.tsx:984`; no pathogen pressure |
| Shatter card: deadline day, pods standing, loss per day, harvest action | no | partial | no | The generic window primitive names shatter `work-window.ts:1-5` but is only rendered by the Perennial desk `perennial-desk.tsx:482`; the Sep 20-Oct 20 catalog window is projected `observation.ts:4873-4940` and unread for grain |
| Harvest moisture card with the 22% severe gate | yes | yes | no | Moisture gauge and severe-gate line `crop-desk.tsx:2080-2119`; `harvestReadiness` `crop-plan.ts:840-890`; catalog gate 22% `grain-handling.json:160-180` |
| Dryer panel: air-temperature ceiling 35 °C, heat-damage risk, batch plan | partial | partial | no | Equipment dryer readout `equipment-desk.tsx:2488-2530`; curated `dry-grain` only exposes target moisture `action-catalog.ts:830-834`, `action-fields.ts:715-728`; the engine ignores `dryingTempC` `storage.ts:1217-1223` and enforces 35 °C in `drying.ts:866-950` |
| Heat damage itemised on the lot and receipt | no | no | no | The lot carries the ceiling and stamped share `drying.ts:1739-1843`; neither is in the storage whitelist `observation.ts:447-485` or `StorageLotView` `protocol.ts:1441-1481`; the receipt shows only cents fields `action-dialog.tsx:902-934` |
| Bin heat page with aeration | partial | yes | no | Heating badge `crop-desk.tsx:2214-2219`; bin passport `lot-quality.ts:523-535`; `aerate` is a manage_storage action `action-fields.ts:181-194` |
| Sclerotinia rotation note from the sunflower predecessor | no | no | no | `rotationHint` names only a generic previous crop `crop-plan.ts:491-532`; the harvest settlement knows the host chain `crop-completion-harvest.ts:285-345`; the desk history carries no pathogen field `field-history.ts:12-16` |
| Buyer gate: splits, foreign material, moisture, sample grade, DON, fallback | partial | partial | no | Generic gate `sale-estimate.ts:188-299`; mycotoxin index only when above zero `lot-quality.ts:149-156`; the engine docks on splits and foreign material `market-sale-paths.ts:692-702`; food-grade programme `specialty-contracts.ts:793-818` |
| Recovery: re-dry, aerate, recondition, re-grade, feed diversion, replant | partial | yes | no | Quick actions `crop-desk.tsx:2327-2350`; `collect_waste` `action-catalog.ts:822-826`; `sample_lot` `action-catalog.ts:911-915`; no recondition or regrade verb |
| Persistence and history across the year boundary | partial | partial | no | Rotation timeline `crop-desk.tsx:1917-2031`; bin days held `lot-quality.ts:487-497`; no hot-bin or sample-lot carry line |
| Estimates labelled, settled values stamped | partial | partial | no | Estimate tag `game-ui.tsx:136-196`; projected moisture is labelled on the sale row `protocol.ts:1072-1074` |
| Settlement: inventory, shrink, drying, freight, cash, receivables, NAV once | partial | partial | partial | Settlement board `market-depth.tsx:468-618`; haul drying dock text `haul-plan.ts:33-68`; NAV is a separate Finance view |

## Gaps

- The shatter deadline is absent. The window primitive was written for exactly this kind of deadline (`work-window.ts:1-5`) but only the Perennial desk uses it (`perennial-desk.tsx:482`), so dry bean's Sep 20-Oct 20 harvest window is just an unread catalog field.
- The dryer cannot be dialled today: `dryingTempC` is listed among the ignored dryer arguments (`storage.ts:1217-1223`), so the prompt's 35 °C dial is either a read-only ceiling with a target-moisture control, or an engine change. The 35 °C ceiling and heat-damage share exist on the lot (`drying.ts:1739-1843`) but are dropped before the player sees them (`observation.ts:447-485`).
- Harvest readiness repeats the 22% gate but not the cost of being late: no pods standing, no estimated shatter per day, no "harvest now" action beside the gauge (`crop-desk.tsx:2080-2119`).
- Sclerotinia is invisible before the loss. The rotation hint never names the sunflower host (`crop-plan.ts:491-532`), and the field-history record carries only crop, year and yield (`field-history.ts:12-16`).
- DON is dishonest by omission: the mycotoxin index renders only when it is above zero (`lot-quality.ts:149-156`), so "not tested" and "tested clean" look identical, and no gate row offers the test.
- Splits and foreign material are settlement inputs (`market-sale-paths.ts:692-702`) with no player-facing row; the generic gate only covers moisture, PHI, traceability and sample grade (`sale-estimate.ts:188-299`).
- The drying receipt has no final moisture, shrink and heat-damage trio; the action receipt shows up to four cents fields (`action-dialog.tsx:902-934`).
- `saleFamily` sends any `lb` lot to "Sell livestock" (`grain-sale-wizard.tsx:20-36`), which is wrong for dry beans.

## Proposed UX

- **Entry:** Crops desk -> Dry bean group -> field card -> a dry-bean panel with Shatter, Moisture, Dryer and Bin heat cards. The existing harvest readiness gauge moves into the Moisture card instead of standing alone.
- **Shatter card:** a `WorkWindowStrip` for the harvest window, pods standing, estimated loss per day past the deadline, and a primary "Harvest now" that opens the harvest form with the field prefilled.
- **Moisture card:** current moisture, the 22% severe gate, the 15-16% ideal band, the estimated drydown days, and the shrink warning. Above 22% the gate reads "elevator may reject" in danger tone.
- **Dryer panel:** batch lot, batch moisture -> target, the engine air temperature as a read-only meter against the 35 °C maximum ("Dryer air 34 °C, maximum 35 °C for beans"), a heat-damage risk line that updates with target moisture, hours x fuel cost, and cash before -> after. The target-moisture input stays bounded 8-25% with the safe band marked; if the air temperature ever becomes settable, this is where the dial goes.
- **Bin heat page:** temperature, spoilage to date, ventilation state, days held, and the Aerate action with its cost preview.
- **Rotation note:** "After sunflower in Y2 - Sclerotinia host" with the pressure band and the in-window spray action. If pressure is not published before harvest, say "pressure settles at harvest" rather than hiding the host link.
- **Sale gate:** outlet rows carrying splits, foreign material, moisture, sample grade and DON ("not tested" with a Test action, never 0), each gate in text while disabled, and the fallback factor on the fallback row.
- **Receipt:** final moisture, shrink charged, heat damage %, and the grade sheet with "Do another".
- **Primary flow:** plant in the window -> watch pod set -> harvest before the deadline -> dry under 35 °C -> aerate a hot bin -> test and sell clean or divert.
- **Empty state:** "No dry beans yet. Plant from the Crops desk; harvest before the pods shatter."

## Data and server needs

- Add the dryer ceiling and stamped heat-damage share to `STORAGE_LOT_KEYS` (`observation.ts:447-485`) and `StorageLotView` (`protocol.ts:1441-1481`), or to `cropQualityOutlook` on the saleable lot (`observation.ts:329-360`).
- Project a shatter-deadline block: window start/end, pods standing, estimated loss per day and the enabling harvest tool, from the catalog window (`observation.ts:4873-4940`) and the stand.
- Publish splits and foreign material on the saleable lot next to the dock they cause (`market-sale-paths.ts:692-702`), and a DON test state (`not-tested | result`) rather than a silent zero.
- Surface the Sclerotinia predecessor and pressure band, either from the harvest settlement inputs (`crop-completion-harvest.ts:285-345`) or as a new pre-harvest projection in the field observation.
- Keep the dryer batch plan (`drying.ts:1085-1207`) on the wire with its final moisture, shrink and heat share so the receipt can show all three.
- Fix `saleFamily` to read product and crop before unit (`grain-sale-wizard.tsx:20-36`).
- If the air temperature should be player-set, the engine must stop ignoring `dryingTempC` (`storage.ts:1217-1223`); otherwise the UI must present it as engine-owned.

## Accessibility

- Keyboard path: Crops desk -> dry-bean field -> card -> action -> confirm; the dryer panel follows the moisture field in focus order.
- Shatter, moisture, heat damage and DON are icon plus text, never colour alone.
- Numbers in %, °C, bu/ac, lb and ¢/bu, tabular; the dryer ceiling is always written with its unit ("maximum 35 °C").
- The target-moisture input is arrow-adjustable with a 44 px target; the read-only air-temperature meter exposes "34 °C of 35 °C maximum" in its accessible name.
- At 360 px the field page, dryer panel and buyer gate have no horizontal overflow.
- Reduced motion freezes the pod-shatter animation; sound is opt-in; axe is serious/critical clean with the dryer dialog open.

## Player mental model and learnability

- **Prerequisites:** beans mature in pods that drop seed; drying too hot damages them; some diseases share hosts.
- **Likely misconception:** "harvest is harvest - moisture only matters at sale." The moisture card must show that the shatter deadline and the harvest moisture both set the grade before the buyer sees the lot.
- **First success:** a clean harvest just before the deadline and a dryer run at 34 °C.
- **Teaching order:** planting window -> pod set -> shatter deadline -> harvest moisture -> dryer temperature -> bin heat -> buyer grade.
- **Safe practice:** Practice mode with a shatter event and an overheated dryer, both reversible only at a cost.

## Usability risks

- **The shatter deadline is missed silently** - prevention: the deadline is pinned from pod set; recovery: the loss is itemised on the lot.
- **The dryer is set too hot** - prevention: the ceiling is visible and the heat-damage risk updates as the target moves; recovery: lower the target, and the heat-damage discount stays visible.
- **Sclerotinia seems random** - prevention: the rotation note names the sunflower predecessor; recovery: the history shows the pressure chain.
- **A sample lot is shopped to another buyer** - prevention: every outlet reads the same DON and grade truth; recovery: the ticket shows the same result.
- **The 35 °C cap looks like an arbitrary disabled value** - prevention: the meter marks the cap and the heat-damage line says what happens above it; recovery: the receipt shows the damage the over-temperature run caused.
- **An untested DON value reads as zero** - prevention: the gate says "DON not tested" with the test action; recovery: the grade sheet prints the result once tested.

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
- [ ] The 22% severe-moisture gate is shown at harvest with the loss of waiting.
- [ ] The dryer's 35 °C ceiling is visible, and heat damage is itemised on the lot and the receipt.
- [ ] Sclerotinia pressure from the sunflower predecessor is named before harvest.
- [ ] Every outlet consumes the same moisture, splits, foreign-material and DON truth.
- [ ] The dryer temperature is bounded at 35 °C, unit-labelled, defaulted, and its heat-damage risk updates live.
- [ ] An untested DON value reads "not tested", never 0.
- [ ] The dryer receipt shows final moisture, shrink and heat damage together.
- [ ] The dryer panel at 360 px has no horizontal overflow and no serious or critical axe violations.

## Core dependencies (out of scope)

- Pod-shatter, Sclerotinia and drying heat-damage models are engine calibration.
- The 35 °C drying limit, moisture gates and grade discounts are catalog and engine truth.
- A player-set drying-air temperature needs engine work: `dryBatch` currently ignores `dryingTempC`.
- Settlement, shrink and NAV are engine settlement; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
