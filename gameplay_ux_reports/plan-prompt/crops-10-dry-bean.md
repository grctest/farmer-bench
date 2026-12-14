# Dry beans - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-10-dry-bean.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - dry beans plant, stress, harvest, store and sell through the generic desks, and the engine enforces the 35 °C drying ceiling and models Sclerotinia shared with sunflower, but the dashboard never shows the drying-air temperature or its safety line, never names sunflower as a shared host in the rotation decision, applies a 15% harvest gate instead of the 16-22% band, and gives no feed-versus-contract comparison.

## What the prompt asks for

- Teach that dry beans are storage-sensitive: harvest at 16-22%, dry to 15% with air below 35 °C, and keep the bin cool.
- Make the three-year rotation and the shared Sclerotinia risk with sunflower visible before planting.
- Show the low 40 lb/ac nitrogen target as intentional, not as a missing input.
- Make split beans and foreign matter part of the grade story in dollars.
- Cover the contract fallback and the feed diversion path.
- Provide a dry-bean guide, rotation-history panel, planting dialog, Field card, Harvest panel, dryer card, bin card, lot card and Market desk.
- Enforce the 35 °C ceiling with an explanation, not a silent cap, and warn before confirmation.
- Keep Guided Farm instructive, Manual exact and quiet, and the AI cockpit honest about drying decisions.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the dry-bean guide | partial | partial | no | The Crop guide card prints name, category, maturity, seed rate and stand life only (`crop-desk.tsx:864-913`, `crop-plan.ts:257-285`); no storage badge, drying ceiling or rotation note. |
| Rotation with shared Sclerotinia risk | partial | partial | no | Field history and the rotation verdict render per field (`crop-desk.tsx:1039-1067`, `protocol.ts:1061-1084`), and pest pressure is projected per field (`protocol.ts:986-992`), but the rotation copy never names sunflower as a shared host. |
| Plant in the May 15 - Jun 20 window | partial | partial | no | `plant` is a generic form (`action-catalog.ts:44-52`); the Guided season preview lists field, acres, stage, soil temp and water, never the crop window (`crop-season-wizard.tsx:34-82`, `season-plan.ts:30-109`). |
| Low 40 lb/ac N shown as intentional | no | no | no | The catalog holds `nitrogen_reference_lb_ac: 40` (`crops/dry_bean.json:103`), but no surface shows it; the fertilize form is generic (`action-catalog.ts:97-104`) and the guide has no N note. |
| Harvest at 16-22% with a 22% severe gate | partial | partial | no | `harvestReadiness` applies one generic 15% rule and a drying charge above it (`crop-plan.ts:292-351`, `crop-desk.tsx:1095-1142`); the 16-22% typical band and 22% severe gate are in `grain-handling.json:167-169` and unread. |
| Dry gently with a 35 °C ceiling | partial | partial | no | The engine enforces the bean ceiling (`drying.ts:1899-1910,1954-1965`), but the only drying verb takes a lot and target moisture (`action-catalog.ts:581-590`), caller temperature overrides are ignored (`storage.ts:1218-1222,1247-1249`), and the dryer card shows throughput and fuel but not `airTemperatureC` (`equipment-desk.tsx:1440-1495`, `protocol.ts:1000-1009`). |
| Store cool and watch spoilage | partial | partial | no | Bins & dryer shows moisture and boolean heating badges (`crop-plan.ts:391-425`, `crop-desk.tsx:1180-1222`); the lot passport shows holding temperature and window (`lot-quality.ts:411-433`) from `protocol.ts:848-853`. |
| Grade: splits and foreign matter in dollars | partial | partial | no | The quality detail prints cracked grain and total dockage (`lot-quality.ts:126-148`) from `SALEABLE_LOT_KEYS` (`observation.ts:186-216`), but no split-bean field exists and there is no per-defect dollar line. |
| Contract fallback and feed diversion | partial | partial | no | Direct sale and disposal exist as actions and engine slices (`action-catalog.ts:566-580`, `protocol.ts:814`, `market-desk.tsx:726`), but no screen compares drying cost, feed diversion and contract fallback side by side. |
| Empty state and season review | no | no | no | The catalog empty text is generic (`crop-desk.tsx:845-848`); the recap is money, score and decision counts (`season-recap.ts:295-304`). |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- The 35 °C ceiling is a silent engine cap: the player cannot see the dryer's air temperature, cannot set it, and gets no heat-damage warning before the batch runs (`storage.ts:1218-1222,1247-1249`; `equipment-desk.tsx:1440-1495`).
- No Sclerotinia rotation story: the engine names sunflower as a shared host and settles an unsprayed wet stand (`crop-completion-harvest.ts:1045-1069`, `pests.ts:489-490,1240-1260`), while the rotation panel shows only a generic first reason (`crop-desk.tsx:1063-1065`).
- Harvest guidance uses the 15% grain rule instead of the 16-22% harvest band and the 22% severe gate (`crop-plan.ts:338-344`; `grain-handling.json:167-169`).
- The 40 lb/ac N reference is invisible, so a student cannot tell a deliberate low-N plan from a missing input.
- Splits are not a lot field and dockage has no dollar attribution; the grade ticket cannot say what each defect cost.
- No feed diversion versus contract fallback comparison, and the disposal slice is an untyped `unknown` rendered generically (`protocol.ts:814`, `market-depth.tsx:614-638`).
- No bin card recommendation beyond a heating badge; no drying cost, time or quality-loss estimate before commit.
- No dry-bean empty state or season review of drying decisions.

## Proposed UX

- **Dry-bean guide:** a storage-sensitive badge, a drying-ceiling card ("Air above 35 °C damages seed quality"), a rotation diagram naming sunflower as a shared host, and the 40 lb/ac N note with one sentence on the crop's nitrogen behaviour.
- **Rotation-history panel:** field-by-field history with a Sclerotinia pressure meter, the named sunflower cause, the recommended break, and a "why three years?" explainer.
- **Planting dialog:** population (105,000 seeds/ac), expected stand, low N target with the explanation, cost and harvest-window estimate.
- **Harvest panel:** moisture against the 16-22% band, the 22% severe gate, a drydown forecast and shatter warnings.
- **Dryer card:** an air-temperature dial with the 35 °C hard safety line, target moisture, expected time, fuel cost, and a heat-damage warning that appears before confirmation; the post-batch result shows the quality loss if the line was crossed.
- **Bin card:** moisture, temperature, days held, spoilage risk, aeration advice and one recommended action.
- **Lot and Market desk:** grade, splits, foreign matter, moisture and net settlement, with drying cost versus feed diversion versus contract fallback side by side.
- **Empty state:** "No dry beans yet - a gentle harvest" with a plant link.
- Primary flow: plan board with rotation warning → plant (population, N note) → pod fill and disease scouting → harvest at 16-22% → dryer below 35 °C → cool storage → graded lot → sell, divert or contract.

## Data and server needs

- Expose the dryer's `airTemperatureC` setting and the batch's `maxDryingAirTempC` and heat-damage share in the action preview (`protocol.ts:1000-1009`; `drying.ts:1188,1844,1954-1965`); the manage_storage result should echo the ceiling it applied.
- Add a dryer-temperature control to the storage tool or explain in the form why the persisted setting is authoritative (`storage.ts:1218-1222,1247-1249`).
- Carry the crop handling profile's harvest band and severe gate (`grain-handling.json:160-179`) into the harvest readiness projection instead of the 15% constant (`crop-plan.ts:338-344`).
- Put a rotation reason for the shared host into `RotationAcceptanceView.reasons` (`protocol.ts:1074-1084`) from the existing dry-bean/sunflower Sclerotinia model (`pests.ts:1240-1260`).
- Project `splitsPct` and defect-level dollar dockage onto `SALEABLE_LOT_KEYS` and the settlement preview (`observation.ts:186-216`, `sale-estimate.ts:16-55`).
- Type the disposal/cull slice instead of `unknown` (`SalesDeskView`, `protocol.ts:797-817`) so feed diversion can be priced against the contract fallback.

## Accessibility

- The temperature dial has a numeric input and keyboard control, with the 35 °C threshold announced in text and drawn as a labelled line.
- Warnings pair text, icon and colour; heating and spoilage are never colour-only.
- Tables announce units and can sort by net price; the moisture band is readable as text.
- Reduced motion keeps the dryer progress as a static bar with final values.
- The rotation diagram has a text equivalent naming sunflower and the break years.

## Player mental model and learnability

- **Prerequisites:** the student has used a grain dryer and seen a rotation lesson, and can read a moisture band and a grade ticket.
- **Likely misconception:** dry beans can be dried like corn with hot air. The dryer card pins the 35 °C ceiling to visible heat damage, not just a cap.
- **First success:** harvest a lot at 16-22%, set the dryer below 35 °C, and watch moisture fall to 15% without a quality loss.
- **Teaching order:** the gentle harvest band, the 35 °C drying ceiling, low N as intentional, the three-year rotation and shared Sclerotinia host, splits and foreign matter, then contract fallback.
- **Safe practice:** the dryer preview shows cost, time and heat damage before the batch runs, and a rejected lot can be compared with feed diversion before choosing.

## Usability risks

- **Cranking the dryer past 35 °C** - prevention: the dial has a hard safety line and a warning before confirmation; recovery: the quality loss is shown afterwards with the grade effect.
- **Planting after sunflower without noticing** - prevention: the rotation-history meter names sunflower as the shared host before planting; recovery: the field card explains any outbreak with the rotation lesson attached.
- **Treating the 40 lb/ac N target as a bug** - prevention: the planting dialog explains the crop's nitrogen behaviour; recovery: the guide's N note is one click away.
- **Assuming a rejected lot still pays** - prevention: the grade ticket shows splits and dockage in dollars; recovery: feed diversion and contract fallback are shown together.

## Emotional experience and pacing

- **Before:** care and caution - a crop that asks for gentleness.
- **During:** attentive drying, with the 35 °C dial as a steady hand.
- **After:** relief when a fragile lot grades well, or an honest lesson when it does not.
- **Peak and ending:** the dryer card holding below the line is the peak; the graded lot ticket is the ending. Remove the feeling that drying is a set-and-forget chore.

## Juice and feedback moments

- **Dryer air set below 35 °C** (level 1): the dial settles under the safety line and the moisture estimate updates; reduced motion: the same values; sound: none.
- **Drying batch completes** (level 2): the moisture bar reaches 15% and the quality meter holds; reduced motion: final values highlighted; sound: opt-in fan wind-down.
- **Sunflower-history warning** (level 1): the Sclerotinia meter rises with a named cause; reduced motion: same; sound: none.

## Open questions

- Is a hard cap at 35 °C clearer than a free dial with damage feedback?
- How much split-bean detail does a student need before the grade ticket makes sense?
- Does the shared sunflower host actually change a rotation plan, or is it a footnote?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands the 35 °C drying ceiling and why it matters.
- [ ] Sunflower history visibly raises Sclerotinia pressure before planting.
- [ ] The low 40 lb/ac N target is explained rather than looking like a bug.
- [ ] Splits and foreign matter affect the grade ticket with dollars shown.
- [ ] A rejected lot offers feed diversion or contract fallback without minting money.

## Core dependencies (out of scope)

- The drying, heat-damage and storage-rot models.
- The shared Sclerotinia pathogen model across sunflower and dry bean.
- The 60 lb/bu grain profile and grade rules.
- Market pricing for dry beans.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - handling profile
- **Still open** (this report's own Gaps):
  - The 35 °C ceiling is a silent engine cap: the player cannot see the dryer's air temperature, cannot set it, and gets no heat-damage warning before the batch runs (`storage.ts:1218-1222,1247-1249`; `equipment-desk.tsx:1440-1495`). - still open
  - No Sclerotinia rotation story: the engine names sunflower as a shared host and settles an unsprayed wet stand (`crop-completion-harvest.ts:1045-1069`, `pests.ts:489-490,1240-1260`), while the rotation panel shows only a generic first reason (`crop-desk.tsx:1063-1065`). - still open
  - Harvest guidance uses the 15% grain rule instead of the 16-22% harvest band and the 22% severe gate (`crop-plan.ts:338-344`; `grain-handling.json:167-169`). - still open
  - The 40 lb/ac N reference is invisible, so a student cannot tell a deliberate low-N plan from a missing input. - still open
  - Splits are not a lot field and dockage has no dollar attribution; the grade ticket cannot say what each defect cost. - still open
  - No feed diversion versus contract fallback comparison, and the disposal slice is an untyped `unknown` rendered generically (`protocol.ts:814`, `market-depth.tsx:614-638`). - still open
  - No bin card recommendation beyond a heating badge; no drying cost, time or quality-loss estimate before commit. - still open
  - No dry-bean empty state or season review of drying decisions. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
