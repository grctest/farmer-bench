# Potato - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/12-potato.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The dashboard can show a field's GDD/stage chips, a pest-stage band with a seedbank projection, a bruise-risk figure on a field-pass planner and a storage lot with moisture, grade and storage-loss percent. What it cannot show is the potato-specific chain: the final planting day 140, a blight-pressure card naming the solanaceous source, a cure dialog with its 10–14 day band, a cellar board with the 1–12% per-30-day loss, or a sale gate that docks a bruised/sample lot identically at processor, food hub and CSA. The loss is legible only after it has settled; the warning that should precede it is missing.

## What the prompt asks for

- Honest stand baseline: field id, stage and GDD toward 1,350 at 7.2/29 °C, seed-piece lot, hilling/spray history, bound planter and harvester, cellar lots, plow obligation and opening NAV.
- Name the trigger: planting before Mar 25 or after May 5, skipping a blight spray, leaving tubers past the harvest window, a generic digger, skipped cure, a warm cellar or a bruised delivery.
- First effect: seed-piece rot, crusting emergence loss, blight pressure climbing, frost on unfinished tubers, bruise on the lot, failed cure.
- Compound: grade sliding US No.1 → No.2 → sample, storability falling 1–12% per 30 days, shrink, disease and falling price.
- Spread: a solanaceous predecessor feeding blight, a wet lot spoiling bin neighbours, a rejected lot costing cash and rotation.
- Persistence after the year boundary: failed stand, rotation pressure, cellar state, sample lots, plow obligation and receivables.
- First-warning cards naming cause, severity, field or lot, deadline and the fixing tool, before irreversible loss.
- Recovery at a real cost: replant, spray, careful re-dig, re-cure, sort, cool, divert or plow — charged once, bounded, residual damage kept.
- Buyer parity: processor, food hub and CSA consume the same grade and storability truth; no relabel, split or donation mints a better price.
- Reconcile seed pieces, N, fuel, cure, cellar, freight, cash, receivables, liabilities and NAV exactly once.
- Bounded, unit-labelled controls: cure days 10–14 default 12 with the 13–16 °C band, cellar 4–10 °C and 90–95% RH with in-band defaults.
- An accessible 30-day loss projection labelled an estimate with its band in the accessible name, and a cellar board with no 360 px overflow.

## Current UX support

Legend: yes = named surface; partial = generic gauge/advisory/record; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: crop, stage, GDD, planted day, planting deadline | partial | partial | no | `fieldStress` stage and season GDD `src/_astro/src/game/crop-plan.ts:117,168-172`; no day-140 deadline field |
| Blight pressure card with solanaceous source and spray window | partial | partial | no | Blight matched as a disease `src/_astro/src/game/pest-plan.ts:93`; pest desk shows stage/seedbank bands `src/_astro/src/components/game/pest-desk.tsx:1183-1195`; no pressure-vs-source card |
| Seed-piece lot, hilling and spray history | partial | partial | no | Generic entity records via Records dialog `src/_astro/src/islands/GameScreen.tsx:1245-1246`; no crop-specific history |
| Bound planter/harvester and scope rejection in text | partial | yes | no | Equipment dossier and implement pairing `src/_astro/src/components/game/equipment-desk.tsx:605-609,1429-1433`; curated weeder/hoe args `src/_astro/src/game/action-catalog.ts:210,221` |
| Bruise risk on harvest preview and lot | partial | partial | no | `bruiseRiskPct`/`bruiseRiskAfterPickPct` `src/_astro/src/game/field-ops-plan.ts:14-16,47-75`; shown on pass planner `src/_astro/src/components/game/field-pass-planner.tsx:100-102` |
| Cure dialog: 10–14 days, 13–16 °C band, outcome | no | partial | no | No cure control; storage passport shows moisture/grade only `src/_astro/src/components/game/storage-desk.tsx:242-312` |
| Cellar board: days held, temperature, humidity, 30-day loss band | partial | partial | no | `STORAGE_LOT_KEYS` carries holding temp/RH/days/loss `src/_elysia/app/src/sessions/observation.ts:515-520`; lot passport renders moisture/grade/storability `storage-desk.tsx:251-312,519-538` |
| Storability and rot flags | partial | partial | no | `lot-quality.ts:387,454-458,823`; spoilage/heating flags `:545` |
| Sale gate: processor/food hub/CSA grade and storability truth | partial | partial | no | `grainSaleGate` `src/_astro/src/game/sale-estimate.ts:189`; engine docks bruise `src/farmbench/engine/market-sale-paths.ts:434-443` |
| Recovery: re-dig, sort, re-cure, cool, divert, plow | partial | yes | no | `collect_waste` `src/_astro/src/game/action-catalog.ts:830`; `sample_lot` `:919`; no dedicated sort/cure verbs |
| Rotation pressure from a solanaceous predecessor | partial | no | no | Seedbank project advisory `src/_astro/src/game/pest-plan.ts:1499,1522`; raw seedbank hidden `src/_astro/src/game/crop-plan.ts:334` |
| Year-boundary persistence of cellar state and sample lots | partial | partial | no | Record field cap 14 `src/_elysia/app/src/sessions/records.ts:167,221`; no cellar carry line |
| Estimates labelled vs settled grade | partial | partial | no | Seedbank advisory explicitly excluded from settlement `src/_astro/src/components/game/pest-desk.tsx:1298-1299`; settled receipt `src/_astro/src/components/game/action-dialog.tsx:984-1007` |
| Settlement: seed, N, fuel, cure, freight, cash, NAV once | partial | partial | partial | Settlement desk `src/_astro/src/components/game/office-dialog.tsx:176`; NAV on Money desk `:134` |

## Gaps

- The 1,350-GDD target, day-140 final planting date and the Mar 25 / May 5 window are not on any card; only generic stage/GDD chips exist (`crop-plan.ts:117,168-172`), and the generic window primitive (`work-window.ts:58`) is rendered only by Perennials (`perennial-desk.tsx:480`).
- Blight pressure has no named card. `pest-plan.ts:93` classifies blight as a disease and `pest-desk.tsx:1183-1195` shows stage/seedbank bands, but no surface names the solanaceous predecessor, the pressure trend or the next spray window.
- Bruise risk is computed (`field-ops-plan.ts:47-75`) and shown on the field-pass planner (`field-pass-planner.tsx:100-102`) but is not tied to a harvest dialog's grade estimate, so the harvest decision cannot show its own downside.
- There is no cure control at all. The prompt's 10–14 day default-12 and 13–16 °C band have no form; the storage passport only repeats published moisture/grade (`storage-desk.tsx:251-312`).
- The cellar projection is buried: `STORAGE_LOT_KEYS` carries `storageLossPct`, `holdingTempC`, `holdingRhPct` and `elapsedHoldingDays` (`observation.ts:515-520`), but the desk renders them as flat facts (`storage-desk.tsx:525-538`), not as a 1–12% per-30-day band with a "can't keep forever" message.
- A machine scope mismatch is not explained in text on the row: equipment records show condition and pairing (`equipment-desk.tsx:1429-1433`) but no crop-scope reason beside a disabled machine.
- The sale gate covers moisture and sample grade (`sale-estimate.ts:189`) while the engine docks bruise (`market-sale-paths.ts:434-443`); there is no row that proves processor, food hub and CSA consume the same truth.
- `saleFamily` routes by unit before crop (`grain-sale-wizard.tsx:21-40`), so a `cwt` potato lot can be labelled livestock — a trust leak on the sale surface.
- Raw seedbank stays hidden (`crop-plan.ts:334`, `pest-plan.ts:1522`), which is honest, but the player therefore cannot see the multi-season consequence the prompt wants taught.

## Proposed UX

- **Entry:** Crops desk → Potato field → a potato panel with Field, Blight, Harvest, Cure and Cellar cards; reuse the crop desk (`office-dialog.tsx:86,277`) and the existing pass planner (`field-pass-planner.tsx:100`).
- **Field card:** crop, stage, GDD out of 1,350, planted day, the day-140 final planting line, blight pressure, frost risk, bound machines and the plow obligation. Render the planting window through `WorkWindowStrip` (`work-window-strip.tsx:15`) with text-first copy beside the bar.
- **Blight panel:** pressure today, its source ("after last year's solanaceous field", weather, missed spray), next spray window and the expected grade effect. Use the pest desk's stage band (`pest-desk.tsx:1183`) but add the named cause and the pressure trend.
- **Harvest dialog:** crew hours, round cost, cash before → after, the bruise-risk band from `field-ops-plan.ts:47-75` and a grade estimate labelled an estimate. Keep the lot selected on refusal.
- **Cure card:** lot, cure days bounded 10–14 default 12, the 13–16 °C band, outcome and storability estimate with its honest label; "Do another" via the receipt stage (`action-dialog.tsx:1043,1129`).
- **Cellar board:** lots, grades, days held, temperature, humidity and the 30-day loss band written as "1 to 12 percent per 30 days" in the accessible name; a one-tap "cool to band" offers the nearest legal 4–10 °C / 90–95% RH target.
- **Sale gate:** buyer, contract status, grade, storability, each dock in text, refusal reason and release action; the quote is an estimate until the ticket settles.
- **Recovery:** sort, re-cure, cool, divert and plow each keep residual damage visible and are charged once.
- **Empty state:** "No potatoes yet. Plant in the spring window; a planter and a cellar make the harvest worth keeping."

## Data and server needs

- Publish the GDD target, final planting day and planting window on the field observation so the window primitive can draw them.
- Publish a named blight pressure band with its predecessor source and the next spray window on the field card, rather than only inside the pest alert.
- Surface `bruiseRiskPct`/`bruiseRiskAfterPickPct` (`field-ops-plan.ts:47-75`) on the harvestable lot next to the grade estimate.
- Expose `storageLossPct`, `holdingTempC`, `holdingRhPct` and `elapsedHoldingDays` (`observation.ts:515-520`) as a labelled 30-day band on the cellar board; keep the "estimate" label.
- Publish per-buyer grade/storability gates so processor, food hub and CSA rows can be shown to consume one truth.
- Fix `saleFamily` to read crop before a `cwt`/`lb` unit (`grain-sale-wizard.tsx:21-40`).
- Redaction/privacy: the plow obligation and liens are the player's own liabilities; do not surface another operator's contract terms.

## Accessibility

- Keyboard path: field list → field card → action → confirm; the cellar board follows the harvest card in focus order.
- Blight, frost, bruise and rot are icon plus text, never colour alone (`global.css:216`).
- GDD, hundredweight, percent loss and dollars use tabular figures with units.
- The loss projection's accessible name states the band ("Cellar loss, 1 to 12 percent per 30 days"); temperature/humidity controls are 44 px targets.
- At 360 px the field card, cellar board and sale gate have no horizontal overflow.
- Reduced motion freezes the pressure gauge with no flashing on a blight jump; sound is opt-in (`ui-state.ts:85`); axe is serious/critical clean with the cellar dialog open.

## Player mental model and learnability

- **Prerequisites:** potatoes are planted in spring, dug in fall and stored; disease can carry from last year's crop; a buyer grades the lot.
- **Likely misconception:** "potatoes keep forever in a cellar." The cellar card must show days held and the 1–12% per-30-day loss so the pile visibly shrinks.
- **First success:** one on-time planting, one timely spray and one cured lot that grades US No.1.
- **Teaching order:** planting window → blight pressure → harvest and bruise → cure → cellar cooling → grade and sale → sample refusal → plow and rotation.
- **Safe practice:** practice mode with a small field; a sale is previewed and the plow can be undone before the next season.

## Usability risks

- **A bruised lot is read as undamaged** - prevention: the harvest preview names bruise risk and grade estimate; recovery: sort the lot and see the grade change before selling.
- **Blight pressure is mistaken for a cosmetic number** - prevention: the panel names the predecessor and expected grade loss; recovery: spray and watch pressure fall, not reset.
- **The contract quote is read as a guaranteed price** - prevention: label the quote an estimate until the ticket settles; recovery: the settlement ticket shows each dock.
- **A machine the field cannot use is disabled with no reason** - prevention: the row names the crop-scope mismatch; recovery: the bind action explains which machine fits.
- **A cellar control outside the band looks merely broken** - prevention: show the 4–10 °C band and why a value was refused; recovery: one-tap "cool to band" offers the nearest legal target.

## Emotional experience and pacing

- **Before:** optimism at planting, with a nagging awareness of blight weather.
- **During:** watchful tension through bulking and harvest; satisfaction in a clean dig.
- **After:** relief at a good grade, or a sober reckoning at a sample lot.
- **Peak and ending:** the dig and first grade reading are the peak; the sale ticket and plow line are the ending. Remove the feeling of being punished by hidden numbers — every dock was visible in the preview.

## Juice and feedback moments

- **First tubers lifted** (level 2): the harvester card fills with hundredweight and grade chips; reduced motion: static count; sound: a short earthy rumble, opt-in (`ui-state.ts:85`).
- **Blight pressure drops after a spray** (level 2): the gauge eases back with the new value; reduced motion: final gauge; sound: none.
- **Sale ticket settles** (level 3, earned): grade, dock and net land on one ticket; reduced motion: final ticket; sound: quiet paper, no fanfare. Intensity policy `src/_astro/src/game/juice.ts:11`.

## Open questions

- Should blight pressure be a number, a band, or only an agronomist's advice, given the raw seedbank is deliberately hidden today?
- How long should a cured lot feel safe before cellar loss becomes the main pressure?
- Is the plow obligation best taught as a rule, or discovered as a cost at the next planting?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name or an id.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field card shows blight pressure and frost risk before the tubers are lost.
- [ ] The cellar card shows days held, temperature and the 30-day loss projection with its band.
- [ ] A sample or bruised lot earns less at processor, food hub and CSA alike.
- [ ] Cure, sort and cool-cellar recovery are charged once and leave residual damage visible.
- [ ] Rotation pressure, cellar state and the plow obligation survive the year boundary.
- [ ] Cure days are bounded to 10–14 with the 13–16 °C band visible and a default.
- [ ] A machine the field cannot use is disabled with its scope reason in text.
- [ ] The 30-day loss projection is labelled an estimate and the sale ticket shows the settled grade.
- [ ] The cellar board has no horizontal overflow at 360 px and no serious/critical axe violations.

## Core dependencies (out of scope)

- The blight, bruise, cure, storability and cellar-loss models are engine calibration (`src/farmbench/engine/market-sale-paths.ts:434-443`; `src/farmbench/engine/storage-logistics.ts`); the UI only displays them.
- Grades, contract terms and buyer gates are catalog and engine truth.
- Cellar loss, freight and settlement are engine settlement; the UI reconciles but never recomputes.
- Any value the engine does not publish keeps an honest unavailable state rather than a UI estimate — notably the raw seedbank and an untested grade.
