# Sugar beet - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/13-sugar-beet.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - sugar beet plants, stresses, harvests and can be delivered to the cooperative through the generic Crop and Market desks, and the engine already computes sucrose, tare, grade and value factor, a 10-30 day clamp window with condition multipliers, frost protection and clamp-age alerts, but the dashboard has no beet field page, clamp board, protection purchase, defoliation or plow action, and the sugar and tare numbers that decide the load's pay are never shown.

## What the prompt asks for

- The baseline: field id, stage and GDD toward 1,550 at the 4.4/30 °C base, soil tare estimate, defoliation and lifter work orders, clamp lots, plow obligation, coop contract and opening NAV.
- A named trigger: planting outside Mar 25-Apr 30, skipped defoliation, a generic lifter, roots past the first hard freeze, a clamp past 30 days or unprotected, a low-sugar/high-tare delivery.
- The first effect: crusting, a GDD shortfall, root breakage, tare rise, sugar loss, freeze injury, clamp temperature drift.
- Compounding: sugar sliding inside 11-21%, tare climbing inside 4-20%, the 0.75-1.2 value factor moving, rot spreading between clamp lots.
- Spread: frost and rot across neighbouring clamp lots, rough lifting raising tare for the whole delivery, a rejected lot going to feed.
- Persistence after the year boundary: failed stand, rotation pressure, clamp state, sample lots, plow obligation and receivables.
- A first warning for defoliation timing, frost forecast, harvest window, lift quality, clamp days and temperature, each before irreversible loss.
- Recovery at a real cost: replant, re-schedule defoliation, careful re-lift, pay to protect the clamp, sort, divert to feed, plow.
- The coop truth with no bypass: the same sugar and tare at contract and fallback; a value factor above 1 is never promised, only the settled ticket is shown.
- Reconciliation of seed, N, fuel, clamp, freight, tare/shrink, cash, receivables, liabilities and NAV exactly once.
- Warnings for frost, clamp day 28, clamp above its safe band, climbing tare, falling sugar and an announced coop sample; never hide the tare dock, the sample refusal, the value-factor cap, or that a protected clamp still loses sugar.
- Numbers tabular with units and stable decimal precision; tare labelled as "dirt and tops", not weight.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Beet field page: stage/GDD, soil tare, defoliation, lifter, clamp lots, plow obligation, coop contract, NAV | partial | partial | partial | Field cards show stage, GDD%, soil temp/water and rain (`src/_astro/src/game/crop-plan.ts:71-174`; `src/_astro/src/components/game/crop-desk.tsx:984-1029`). No tare estimate, clamp lots, plow obligation or NAV; the crop wizard is a generic field/operation picker (`src/_astro/src/components/game/crop-season-wizard.tsx:25-152`). |
| Defoliation and lift work orders | partial | yes | no | `harvest_field` covers lifting (`src/_astro/src/game/action-catalog.ts:139-146`); `start_work_order` only exposes till, stone-pick and weed passes (`action-catalog.ts:58-90`), so defoliation has no Guided entry. Manual's tool browser reaches the engine tools. |
| Clamp board: lots, days held, temperature, protection, sugar and tare estimates, rot | partial | partial | no | The engine publishes sugar %, tare %, grade, clamp days, clamp-hold days, frost protection and storage loss per root lot (`src/farmbench/engine/observe.ts:417-455`), but the storage passport reads only generic holding temp/RH, held days and storability (`src/_astro/src/game/lot-quality.ts:401-434`; `src/_astro/src/components/game/storage-desk.tsx:82-141`); no sugar, tare, protection or clamp condition appears. |
| Store roots into a clamp | no | yes | no | `store_root_crop` exists in the engine (`src/farmbench/tools/registry/storage.ts:2793`) but not in the frontend catalog, which offers only `store_grain` (`action-catalog.ts:507-514`). Manual can find the tool. |
| Protect the clamp as a paid job | no | partial | no | Clamp condition multipliers (protected 1, warm 1.8, wet 2.4, frozen 3) live in `src/farmbench/engine/crop-quality.ts:262-272`; no frontend action or receipt exists. |
| Delivery gate with sugar, tare, value factor, sample refusal, fallback | partial | partial | no | `deliver_to_coop` and `settle_specialty_contract` are in the catalog (`action-catalog.ts:538-544`, `:787-793`), and the market desk lists contracts (`src/_astro/src/components/game/market-desk.tsx:707`, `:742`); no sugar/tare/value-factor comparison is shown before delivery. |
| Clamp days and temperature with a sugar-loss projection | partial | partial | no | Held days against the window and temperature appear in the passport (`lot-quality.ts:411-434`); there is no sugar-loss projection and the clamp overrun alert (`observe.ts:458-468`) is only a message. |
| Frost protection and freeze warning | partial | partial | no | The stand forecast band shows cold (`src/_astro/src/components/game/field-stand-card.tsx:133-154`); the clamp's `frostProtected` flag (`observe.ts:452`) is never displayed. |
| Plow obligation and rotation persistence | partial | partial | no | Field history shows seasons and rotation verdicts (`crop-plan.ts:447-503`; `crop-desk.tsx:1039-1067`); no plow action exists in the catalog and the obligation is not shown. |
| Estimates labelled apart from settled values | partial | partial | no | The forecast is labelled "(estimate …)" (`field-stand-card.tsx:145-153`); sugar, tare and value factor are absent, so their estimate-versus-settled distinction cannot be made. |
| Feed diversion posts once and leaves no saleable lot | partial | partial | no | A feed outlet exists through generic sale channels (`action-catalog.ts:450-480`); there is no beet-specific diversion or receipt view. |
| Sugar beet empty state | no | no | no | "No fields reported." (`crop-desk.tsx:978-980`), not the beet copy. |

Legend: yes = the surface covers it; partial = some data or step exists but the crop-specific decision is missing; no = nothing today. Evidence cites the current source.

## Gaps

- The deciding numbers are invisible: `sugarBeetQuality` returns sucrose, tare, grade and value factor (`crop-quality.ts:320-351`) with published bands (`:253-260`), and `observe.ts:417-455` projects them onto root lots, but no component reads `sugarPct`, `tarePct`, `valueFactor` or `frostProtected` (no client hits outside the engine).
- No clamp board: clamp days, condition and rot multipliers (`crop-quality.ts:262-272`), clamp storability (`:544-568`) and the overrun alert (`observe.ts:458-468`) are not presented as a board or a projection.
- No clamp action: `store_root_crop` (`registry/storage.ts:2793`) and any protection job are missing from the frontend catalog, so a Guided player cannot even enter the clamp, while `deliver_to_coop` is present (`action-catalog.ts:787-793`) - the loop is one-ended.
- No defoliation entry: `start_work_order` exposes only three fixed operations (`action-catalog.ts:58-90`).
- The root curing copy promises forced-air cooling and frost protection (`lot-quality.ts:736`) but the passport's 4-10 °C band is potato-shaped and has no frost marker (`lot-quality.ts:480-487`, `:708-755`).
- No plow action and no plow obligation despite the prompt's rotation rule; the three-year beet interval (`crop-quality.ts:1644-1653`) is only a history verdict.
- Tare is never labelled "dirt and tops": no tare row exists in the UI at all.
- The coop sample refusal is not a kept-selection state: the delivery flow is a generic form, and no fallback outlet is named (`grain-sale-wizard.tsx:88-141`).
- No sugar-beet, tare, clamp or value-factor terms in the glossary (`glossary.ts:18-422`).
- `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the desk guesses keys (`crop-desk.tsx:78-98`).

## Proposed UX

- **Beet field page** from the Crop desk beet card: header with acres, stage, GDD against 1,550 at the 4.4/30 base, planted day, final planting day 130, defoliation state, lifter binding, frost risk and clamp lots.
- **Defoliation card:** timing window, work order, and "late defoliation: lift quality down, tare up" with the estimated tare delta and a Defoliate action.
- **Clamp board:** one row per lot - id, tonnes, sugar % with the 11-21 band, tare % labelled "dirt and tops", grade, days held against 10-30, temperature, frost protection on/off, rot, and the projected sugar loss. A Protect clamp action shows the price against the projected loss; a Deliver action opens the coop gate.
- **Delivery gate:** contract status on the left, the sample verdict on the right - sugar, tare, value factor capped at 1.2 - plus "if refused: fallback outlet or feed diversion", each with its price. The quote is labelled an estimate until the ticket settles.
- **Frost card:** the nightly low, the clamp's protected state, and Lift now / Protect / Accept injury.
- **History:** field and clamp events in one chain, including the plow line.
- **Primary flow:** Crops desk → beet card → field page → defoliation → lift → clamp board → protect or deliver → preview → confirm → journal → ticket.

## Data and server needs

- Type `TurnContext.fields` (`protocol.ts:1199`) with stage, gddFraction, defoliation state, lifter binding, frost risk and clamp lots.
- Add sugar %, tare %, value factor, clamp condition, clamp days, frost protection and the projected loss to `StorageLotView` (`protocol.ts:838-860`) from `observe.ts:417-455`.
- Add a coop delivery preview with sugar, tare, value factor, grade, refusal and fallback (`crop-quality.ts:253-351`; `deliver_to_coop`).
- Add `store_root_crop` and a protect-clamp action to the frontend catalog (`registry/storage.ts:2793`).
- Structure the clamp overrun alert (`observe.ts:458-468`) with days, condition and the enabling tool.
- Surface the coop contract terms on the crop page (`src/_astro/src/game/desk-views.ts:12`).
- Show the plow obligation from the field history projection (`crop-plan.ts:447-503`).

## Accessibility

- Keyboard path: farm map field group (`farm-board.tsx:181-234`) → beet card → clamp board → delivery gate → `ActionDialog` (focus trap, `action-dialog.tsx:64`) → Review → Do it.
- Sugar, tare, value factor and temperature are tabular with units and a stable decimal precision; tare is written as "dirt and tops".
- Frost and rot are icon plus text, never colour alone.
- Reduced motion for the clamp temperature trace; no flashing on a freeze warning.
- Plain copy for tare, sample and value factor, with first-use glossary tooltips (new entries needed).

## Player mental model and learnability

- **Prerequisites:** beets go to a cooperative; sugar and dirt both affect what the load pays; roots can freeze and rot.
- **Likely misconception:** "heavier roots mean more money." Tare and sugar decide, so the clamp card must show that a heavy, dirty load can pay less than a clean one.
- **First success:** delivering one lot that clears the contract's sample line.
- **Teaching order:** planting window → defoliation → lift and tare → clamp holding → frost → coop grade → feed diversion.
- **Safe practice:** Practice mode with a small clamp; delivery is previewed and reversible before the ticket.

## Usability risks

- **Tare is misread as weight** - prevention: label it "dirt and tops" next to the tonnes and show the paid tonnes after tare; recovery: sorting shows the tare change.
- **Clamp protection looks optional or decorative** - prevention: show projected sugar loss versus the protection price at the current temperature; recovery: pay and watch the loss slow.
- **A value factor above 1 reads as a guarantee** - prevention: the quote is labelled an estimate and capped at settlement; recovery: the ticket shows the settled value.
- **A coop refusal reads as a bug** - prevention: the refusal names the sugar and tare thresholds and the fallback; recovery: feed diversion or fallback sale.

## Emotional experience and pacing

- **Before:** contract confidence at planting.
- **During:** the wait at the clamp, the nightly frost watch.
- **After:** the weighbridge verdict - satisfaction or a hard accounting.
- **Peak and ending:** the delivery ticket is the peak; the empty clamp and plowed field are the ending. Remove helplessness at the scale.

## Juice and feedback moments

- **Defoliation pass** (level 1): rows strip and the field card updates; reduced motion: static state; sound: none.
- **Lift begins** (level 2): tonnes tick into the clamp card and a tare chip appears; reduced motion: final count; sound: a low mechanical hum, opt-in.
- **Clamp protection purchased** (level 2): the frost icon settles and the sugar-loss projection drops; reduced motion: static; sound: one soft latch.
- **Coop ticket** (level 3): sugar, tare and the value factor land on one ticket with the net; reduced motion: final ticket; sound: a quiet stamp.

## Open questions

- Should the player see the exact value factor before delivery, or only a band until the ticket?
- Is the clamp one pooled lot or several, and how should shared rot risk be shown?
- How punitive should a missed defoliation be compared with a late lift?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] GDD and frost risk are visible before the roots are lost.
- [ ] Clamp days and temperature are shown with a sugar-loss projection.
- [ ] The protection price is shown against the projected loss before purchase.
- [ ] Every outlet consumes the same sugar and tare truth; no relabel lifts a sample lot.
- [ ] Feed diversion posts once and leaves no saleable lot.
- [ ] Clamp state, rotation pressure and the plow obligation survive the year boundary.

## Core dependencies (out of scope)

- The sugar, tare and value-factor models are engine calibration (`src/farmbench/engine/crop-quality.ts:248-351`).
- The 10-30 day clamp window and protection path are engine rules (`crop-quality.ts:262-272`, `:358-377`; `observe.ts:417-468`).
- Coop terms and fallback are catalog truth; settlement is engine settlement.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The deciding numbers are invisible: `sugarBeetQuality` returns sucrose, tare, grade and value factor (`crop-quality.ts:320-351`) with published bands (`:253-260`), and `observe.ts:417-455` projects them onto root lots, but no component reads `sugarPct`, `tarePct`, `valueFactor` or `frostProtected` (no client hits outside the engine).
  - No clamp board: clamp days, condition and rot multipliers (`crop-quality.ts:262-272`), clamp storability (`:544-568`) and the overrun alert (`observe.ts:458-468`) are not presented as a board or a projection.
  - No clamp action: `store_root_crop` (`registry/storage.ts:2793`) and any protection job are missing from the frontend catalog, so a Guided player cannot even enter the clamp, while `deliver_to_coop` is present (`action-catalog.ts:787-793`) - the loop is one-ended.
  - No defoliation entry: `start_work_order` exposes only three fixed operations (`action-catalog.ts:58-90`).
  - The root curing copy promises forced-air cooling and frost protection (`lot-quality.ts:736`) but the passport's 4-10 °C band is potato-shaped and has no frost marker (`lot-quality.ts:480-487`, `:708-755`).
  - No plow action and no plow obligation despite the prompt's rotation rule; the three-year beet interval (`crop-quality.ts:1644-1653`) is only a history verdict.
  - Tare is never labelled "dirt and tops": no tare row exists in the UI at all.
  - The coop sample refusal is not a kept-selection state: the delivery flow is a generic form, and no fallback outlet is named (`grain-sale-wizard.tsx:88-141`).
  - No sugar-beet, tare, clamp or value-factor terms in the glossary (`glossary.ts:18-422`).
  - `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the desk guesses keys (`crop-desk.tsx:78-98`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
