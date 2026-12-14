# Potato - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/12-potato.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - potato plants, stresses, harvests, stores and sells through the generic Crop, Storage and Market desks, and the engine already models late-blight pressure, digger bruising, cure outcome and storability, cellar rot at the 4-10 °C band and a 10-30 day holding window, but the dashboard has no potato field page, blight panel, cure dialog, cellar board with a 30-day loss projection, machine-binding check or processor/food-hub/CSA sale gate, and the generic harvest card applies a 15% grain-moisture rule to tubers.

## What the prompt asks for

- An honest stand view: field id, stage and GDD toward 1,350 at the 7.2/29 °C base, seed-piece lot, hilling and spray history, bound planter and harvester, cellar lots, plow obligation and opening NAV.
- A named trigger: planting before Mar 25 or after May 5, a skipped blight spray, tubers past the harvest window, a generic digger, a skipped cure, a warm cellar or a bruised delivery.
- The first effect shown: seed-piece rot in cold soil, crusting emergence loss, blight pressure climbing, frost on unfinished tubers, bruise on the lot, a failed cure.
- Compounding: grade sliding from US No.1 to No.2 to sample, storability falling 1-12% per 30 days, shrinkage and disease in the pile, price falling at every outlet.
- Spread: a solanaceous predecessor feeding blight, a wet lot spoiling neighbours in the same bin, a rejected lot costing cash and rotation.
- Persistence after the year boundary: failed stand, rotation pressure, cellar state, sample lots, plow obligation and receivables.
- A first-warning card naming cause, severity, affected field or lot, deadline and the fixing tool before the loss is irreversible.
- Recovery charged once, bounded, with residual damage kept: replant, spray, careful re-dig, re-cure, sort, cool the cellar, divert to feed, plow.
- One grade and storability truth at processor, food hub and CSA; no relabel, split or donation mints a better price.
- Reconciliation of seed pieces, N, fuel, cure and cellar, freight, cash, receivables, liabilities and NAV exactly once.
- Warnings for cold soil, the final planting day, rising blight, frost, the closing harvest window, a wrong machine, a warm cellar, falling storability and a buyer dock; never hide a downgraded lot, a compounding cellar loss, a refused sample lot or the fact that sorting cannot restore what was lost.
- Estimates labelled: storability is an estimate, the settled ticket is not.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Potato field page: stage/GDD, seed lot, hilling, sprays, bound machines, cellar lots, plow obligation, NAV | partial | partial | partial | Field cards show stage, GDD%, soil temp/water, rain and compaction (`src/_astro/src/game/crop-plan.ts:71-174`; `src/_astro/src/components/game/crop-desk.tsx:984-1029`). Machine binding exists only as a form input (`src/_astro/src/game/action-catalog.ts:44-56`). Plow obligation and cellar lots are absent. |
| Blight panel: pressure, source, next spray window, grade effect | partial | partial | no | The engine computes blight pressure and quality (`src/farmbench/engine/crop-quality.ts:63-110`) and raises a blight alert (`src/farmbench/engine/observe-alerts.ts:1308-1355`). The UI shows a generic field-pest list with pressure and threshold (`src/_astro/src/components/game/pest-desk.tsx:534-553`, `:760-770`) and free-text loss lines (`crop-desk.tsx:1144-1178`); no predecessor source or grade-loss projection. |
| Harvest card with bruise risk and grade estimate | no | partial | no | The harvest-readiness panel applies a generic 15% moisture rule (`crop-plan.ts:338-344`). The engine prices non-scoped digger bruising and cure outcome (`crop-quality.ts:848-870`, `:136-200`, `:218-250`), but no frontend surface reads them. |
| Cure dialog: lot, days, temperature, humidity, outcome, storability | no | partial | no | The engine has a structured cure outcome (`crop-quality.ts:127-200`), and storage hints print a curing sentence (`src/_astro/src/game/lot-quality.ts:733-737`). There is no cure action or outcome display; `hold_produce` is not in the frontend catalog (`action-catalog.ts:44-947`). |
| Cellar board: lots, grades, days held, temperature, humidity, 30-day loss, mixed-bin risk | partial | partial | no | The passport shows holding temp/RH, ventilation, held days and storage loss (`lot-quality.ts:401-434`; `src/_astro/src/components/game/storage-desk.tsx:82-141`), and root guidance names the 4-10 °C band (`lot-quality.ts:708-755`). No 30-day projection, grade chips or mixed-bin risk. |
| Blight/frost warning before tubers are lost | partial | partial | no | The stand card shows a forecast band (`src/_astro/src/components/game/field-stand-card.tsx:133-154`) and alerts surface in the journal; no potato frost or blight card exists.
| Wrong-machine binding explained | partial | no | no | Plant/harvest forms accept `machine_id` (`action-catalog.ts:44-56`, `:139-146`); a scope rejection appears in the action reason and the engine, not as a field-page check.
| Sale gate: processor, food hub, CSA, grade, storability, refusal, release action | partial | partial | no | The quote shows grade discount, moisture and sample grade (`lot-quality.ts:37-244`); contracts live in the market desk (`src/_astro/src/components/game/market-desk.tsx:707`, `:742`); the sale wizard has only lot/channel steps (`src/_astro/src/components/game/grain-sale-wizard.tsx:88-141`). |
| Sample or bruised lot earns less at every outlet | partial | partial | no | Grade discount and sample suspicion are shown (`lot-quality.ts:55-62`, `:180-187`), but there is no per-outlet comparison and no bruise share. |
| Recovery charged once with residual damage visible | no | partial | no | The engine keeps residual rot and cure damage (`crop-quality.ts:1184-1210`); the UI has no sort/re-cure/cool actions, only generic storage tools (`action-catalog.ts:586-593`). |
| Rotation pressure, cellar state and plow obligation survive the year boundary | partial | partial | no | Field history shows seasons and rotation verdicts (`crop-plan.ts:447-503`; `crop-desk.tsx:1039-1067`); the plow obligation is not shown. |
| Estimates labelled apart from settled values | partial | partial | no | The stand forecast is labelled "(estimate …)" (`field-stand-card.tsx:145-153`); storability and loss are printed without an estimate marker (`lot-quality.ts:401-410`). |
| Potato empty state | no | no | no | "No fields reported." (`crop-desk.tsx:978-980`), not the potato copy. |

Legend: yes = the surface covers it; partial = some data or step exists but the crop-specific decision is missing; no = nothing today. Evidence cites the current source.

## Gaps

- No potato field page or blight panel: blight pressure and its source (`crop-quality.ts:63-110`; `observe-alerts.ts:1308-1355`) are not on the crop desk, and the predecessor host link (`crop-quality.ts:1613-1618`) is not explained.
- The harvest card is grain-shaped: `harvestReadiness` uses a 15% moisture rule (`crop-plan.ts:338-344`) for a tuber crop whose real issues are bruise and cure.
- No cure flow: `potatoCureOutcome` and `potatoFieldCureForecast` (`crop-quality.ts:136-250`) are never read, and no cure action exists in the frontend catalog.
- The cellar band conflicts with curing: `rootGuidance` tells the player to cure at 10-15 °C (`lot-quality.ts:733-737`) while its own risk band is 4-10 °C (`lot-quality.ts:480-487`, `:708-755`) - during cure the passport would warn "above the root band".
- No 30-day loss projection or grade chips: the engine's cellar rot share (`crop-quality.ts:1189-1210`) and the prompt's 1-12% per 30 days never appear; `StorageLotView` has storageLossPct but no projection (`protocol.ts:838-860`).
- Mixed-bin risk is a generic "bin mixing dockage" line at sale (`lot-quality.ts:134-141`), not a cellar warning.
- Blight and frost are alert text, not cards with cause, severity, deadline and enabling tool.
- `potatoExcessNitrogenGradeFactor` (`crop-quality.ts:112-125`) has no UI; the N form gives no grade warning.
- The sample refusal keeps no lot selected: the sale wizard has no refusal state (`grain-sale-wizard.tsx:88-141`).
- No potato, blight, cure or storability terms in the glossary beyond `grade` and `sample-grade` (`glossary.ts:18-422`).
- `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the desk guesses keys (`crop-desk.tsx:78-98`).

## Proposed UX

- **Potato field page** from the Crop desk potato card: header with acres, stage, GDD against 1,350 at the 7.2/29 base, planted day, final planting day, blight pressure, frost risk, bound machines and plow obligation.
- **Blight panel:** pressure today as a number and band, the source line ("last year's potato field" or "wet weather" or "missed spray"), the next spray window, and the expected grade effect; the spray button opens the labelled form.
- **Harvest card:** bruise risk from the bound digger ("generic digger on stony ground: bruise risk high"), cure forecast, expected grade chips (US No.1 / No.2 / sample) and the harvest-window deadline.
- **Cure card:** lot, cure days against 10-14, temperature 10-15 °C and humidity 90-95%, the outcome ("poor cure: musty, sample at best"), storability estimate labelled as an estimate, and a Sort or Re-cure action with cost.
- **Cellar board:** lots with grade, days held against the window, 4-10 °C band, 90-95% RH, 30-day loss projection, mixed-bin risk and a Cool cellar action.
- **Sale gate:** processor, food hub and CSA columns with contract status, grade, storability, discount, refusal reason and the release action; the same grade truth at every outlet.
- **Primary flow:** Crops desk → potato card → field page → blight or cellar warning → enabling action → preview (cost, grade or storability effect) → confirm → journal → lot → gate → ticket.

## Data and server needs

- Type `TurnContext.fields` (`protocol.ts:1199`) with stage, gddFraction, blight pressure and source, frost risk, machine binding, plow obligation and cure forecast.
- Extend `StorageLotView` (`protocol.ts:838-860`) with grade, cure outcome, 30-day loss projection, rot share and mixed-bin flag.
- Add a cellar projection from `potatoCellarRotSharePct` and `rootHoldingWindowStatus` (`crop-quality.ts:1189-1210`, `:381-420`).
- Expose the cure forecast preview (`crop-quality.ts:218-250`) through the action dialog preview.
- Add `hold_produce` and a sort/re-cure action to the frontend catalog (`src/farmbench/tools/registry/storage.ts:3099`).
- Surface processor/food-hub/CSA contract gates on the crop page (`src/_astro/src/game/desk-views.ts:12`).
- Structure the blight alert (`observe-alerts.ts:1308-1355`) with pressure, source, deadline and grade effect.

## Accessibility

- Keyboard path: farm map field group (`src/_astro/src/components/game/farm-board.tsx:181-234`) → potato card → field page → action → `ActionDialog` (focus trap, `action-dialog.tsx:64`) → Review → Do it.
- Blight, frost, bruise and rot are icon plus text, never colour alone.
- GDD, hundredweight, percent loss and dollars use tabular figures with units.
- Reduced motion for the pressure gauge; no flashing on a blight jump.
- Plain copy for cure, storability and sample grade, with a first-use tooltip (new glossary entries needed).

## Player mental model and learnability

- **Prerequisites:** potatoes are planted in spring, dug in fall and stored; disease can carry from last year's crop; a buyer grades the lot.
- **Likely misconception:** "potatoes keep forever in a cellar." The cellar card must show days held and the 1-12% per 30-day loss so the pile visibly shrinks, not just the harvest count.
- **First success:** one on-time planting, one timely spray, and one cured lot that grades US No.1.
- **Teaching order:** planting window → blight pressure → harvest and bruise → cure → cellar cooling → grade and sale → sample refusal → plow and rotation.
- **Safe practice:** Practice mode with a small field; a sale is previewed and the plow can be undone before the next season.

## Usability risks

- **A bruised lot is read as undamaged** - prevention: the harvest preview names bruise risk and the grade estimate; recovery: sort the lot and see the grade change before selling.
- **Blight pressure is mistaken for a cosmetic number** - prevention: the panel shows the predecessor source and the expected grade loss; recovery: spray and watch pressure fall, not reset.
- **A poor cure is assumed to be fixed by time** - prevention: the cure card shows the outcome and residual rot; recovery: re-cure or sort with the cost shown.
- **The contract quote is read as a guaranteed price** - prevention: the sale gate labels the quote an estimate until the ticket settles; recovery: the settlement ticket shows the dock line by line.

## Emotional experience and pacing

- **Before:** optimism at planting, with a nagging awareness of blight weather.
- **During:** watchful tension through bulking and harvest; satisfaction in a clean dig.
- **After:** relief at a good grade, or a sober reckoning at a sample lot.
- **Peak and ending:** the dig and first grade reading are the peak; the sale ticket and plow line are the ending. Remove the feeling of being punished by hidden numbers.

## Juice and feedback moments

- **First tubers lifted** (level 2): the harvester card fills with hundredweight and grade chips; reduced motion: static count; sound: a short earthy rumble, opt-in.
- **Blight pressure drops after a spray** (level 2): the gauge eases back with the new value; reduced motion: final gauge; sound: none.
- **Cure completes** (level 2): the lot card settles on its outcome and storability; reduced motion: static card; sound: one soft tick, opt-in.
- **Sale ticket settles** (level 3): grade, dock and net land on one ticket; reduced motion: final ticket; sound: quiet paper, no fanfare.

## Open questions

- Should the player see blight pressure as a number, a band, or only an agronomist's advice?
- How long should a cured lot feel safe before cellar loss becomes the main pressure?
- Is the plow obligation best taught as a rule, or discovered as a cost at the next planting?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The field card shows blight pressure and frost risk before the tubers are lost.
- [ ] The cellar card shows days held, temperature and the 30-day loss projection.
- [ ] A sample or bruised lot earns less at processor, food hub and CSA alike.
- [ ] Cure, sort and cool-cellar recovery are charged once and leave residual damage visible.
- [ ] Rotation pressure, cellar state and the plow obligation survive the year boundary.

## Core dependencies (out of scope)

- The blight, bruise, cure and storability models are engine calibration (`src/farmbench/engine/crop-quality.ts:63-250`, `:1130-1210`); the UI displays them.
- Grades, contract terms and buyer gates are catalog and engine truth.
- Cellar loss, freight and settlement are engine settlement; the UI reconciles but never recomputes.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - No potato field page or blight panel: blight pressure and its source (`crop-quality.ts:63-110`; `observe-alerts.ts:1308-1355`) are not on the crop desk, and the predecessor host link (`crop-quality.ts:1613-1618`) is not explained.
  - The harvest card is grain-shaped: `harvestReadiness` uses a 15% moisture rule (`crop-plan.ts:338-344`) for a tuber crop whose real issues are bruise and cure.
  - No cure flow: `potatoCureOutcome` and `potatoFieldCureForecast` (`crop-quality.ts:136-250`) are never read, and no cure action exists in the frontend catalog.
  - The cellar band conflicts with curing: `rootGuidance` tells the player to cure at 10-15 °C (`lot-quality.ts:733-737`) while its own risk band is 4-10 °C (`lot-quality.ts:480-487`, `:708-755`) - during cure the passport would warn "above the root band".
  - No 30-day loss projection or grade chips: the engine's cellar rot share (`crop-quality.ts:1189-1210`) and the prompt's 1-12% per 30 days never appear; `StorageLotView` has storageLossPct but no projection (`protocol.ts:838-860`).
  - Mixed-bin risk is a generic "bin mixing dockage" line at sale (`lot-quality.ts:134-141`), not a cellar warning.
  - Blight and frost are alert text, not cards with cause, severity, deadline and enabling tool.
  - `potatoExcessNitrogenGradeFactor` (`crop-quality.ts:112-125`) has no UI; the N form gives no grade warning.
  - The sample refusal keeps no lot selected: the sale wizard has no refusal state (`grain-sale-wizard.tsx:88-141`).
  - No potato, blight, cure or storability terms in the glossary beyond `grade` and `sample-grade` (`glossary.ts:18-422`).
  - `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the desk guesses keys (`crop-desk.tsx:78-98`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
