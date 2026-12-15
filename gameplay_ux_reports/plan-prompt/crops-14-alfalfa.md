# Alfalfa (perennial forage) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-14-alfalfa.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the mow/rake/bale verbs, the curing-window projection and the moisture band already exist and the Equipment desk draws a real windrow card, but the alfalfa stand itself is invisible: no four-cut strip, no stand-age potential, no hay barn, no wet-bale confirmation and no grade ticket.

## What the prompt asks for

- Establish one perennial stand and take four cuttings a season across several years.
- Decide cut and bale from a cure-window forecast instead of guesswork.
- Protect hay quality: chase No.1 premiums, avoid rain damage and wet baling.
- Treat the stand as a living asset with correct pH, maintained P/K, trafficable ground and visible stand age.
- Teach why a legume needs no nitrogen, why wet hay is a fire risk and why alfalfa gifts the next crop.
- Guided Farm: an Alfalfa stand card with a four-cut calendar strip, a Hay Barn card and a Cut -> Cure -> Bale -> Store sequence.
- Manual: the crop guide, field status, cut and bale work orders, a lime/fertilizer plan, hay lot sale and a stand review.
- AI cockpit: a per-cut decision log with field snapshots, moisture readings, grade outcomes and a stand-age timeline.
- Honest consequences: rain on the windrow, a heat alert in the barn, a downgraded lot that says why.
- A full keyboard loop with tabular units and moisture bands that never rely on colour.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Four-cut calendar and stand badge | no | no | no | The catalog says months 5/6/8/9 (`alfalfa.json:36-39`), but the crop guide prints only maturity, seed rate and stand life (`crop-desk.tsx:1686-1740`); the only per-cut counter is flower-only (`field-stand-card.tsx:573-594`). |
| Cut, rake and bale verbs | yes | partial | no | Curated mow/rake/bale definitions (`action-catalog.ts:278-312`) feed the Forage planner (`equipment-desk.tsx:2729-2866`); Manual is the raw tool form (`PlayScreen.tsx:762-769`). |
| Cure forecast and cut-now-vs-wait | partial | no | no | Only a three-day dry check is shown (`forage.ts:1307-1319`, `equipment-desk.tsx:2752-2761`); the five-day weather view exists (`protocol.ts:3210-3232`) but no planner compares outcomes. |
| Moisture meter with named bands | partial | no | no | A gauge against the safe maximum (`equipment-desk.tsx:2807-2816`) and the band reason (`forage.ts:651-690`), but no named ideal/risky/hazardous bands and no icon or pattern. |
| Wet-bale protection | no | partial | no | Bales above 22% are refused (`forage.ts:317-322`) and 18-22% bales silently carry a combustion draw (`forage.ts:1124-1137`); the UI only shows a risk badge on an existing lot (`equipment-desk.tsx:2889-2897`), and `language.ts:3-371` has no wet-baling copy. |
| Hay barn with heat check | partial | partial | no | Forage lots list moisture, quality and risk (`equipment-desk.tsx:2869-2904`); the four storage kinds are engine-only (`forage-constants.ts:7-13`) and there is no capacity bar, grade column or test verb. |
| Sale ticket with grade and moisture discount | partial | partial | no | `sell_forage` is a curated verb (`action-catalog.ts:1315-1320`); the hay grade is stamped on the inventory lot (`forage.ts:1224`) but `ForageLotView` drops it (`protocol.ts:3167-3179`) and the lot row shows value only (`equipment-desk.tsx:2898-2900`). |
| Stand review and rotation bonus | partial | partial | no | The rotation hint says only "legume N credit possible" (`crop-plan.ts:528-531`); the +2% predecessor-legume quality credit is engine-only (`field-history.ts:69-88`); no stand review exists. |
| Guide: "why alfalfa is different" | partial | partial | no | Generic Rotation and Cover-crop glossary entries (`glossary.ts:58-70`) plus the catalog crop guide; nothing explains perennial, N-fixing, four cuts or hay-not-grain. |
| Crew and contractor baler quote | partial | partial | no | Mow and bale take machine and operator inputs (`action-catalog.ts:287-288`); the contractor desk exists, but no forage action shows a quote or lead time. |
| Per-cut decision log | no | no | partial | The run transcript lists tool calls (`RunDetail.tsx:642-669`) and the decision trace groups them, but `start_work_order` is filed under workers (`decision-trace.ts:52`), with no per-cut snapshot or stand timeline. |

Legend: yes = the surface carries the requirement end to end; partial = a projection or control exists but the decision is incomplete; no = nothing player-facing exists; every evidence cell names the component, module or route.

## Gaps

- The crop card calls alfalfa "Annual": `stand_life_years` is absent from `alfalfa.json` and `CropCard` falls back to "Annual" (`crop-desk.tsx:443-446`), which is wrong for a perennial stand.
- Stand age, its productivity factor, expected cuts, cut index and forage stage are computed (`observe-views.ts:3399-3413`, `crop-quality.ts:591-596`) but no protocol key or component reads them; the decay to a 65% floor is never explained.
- The four harvest months are invisible, so the player cannot see which cut is next or which were missed (`alfalfa.json:36-39`).
- The windrow lives in the Equipment desk (`equipment-desk.tsx:2729-2866`), not the field card: the field shows no curing state after mowing.
- No cure-forecast planner and no "cut today vs wait" comparison; the only advice is a dry-day sentence (`forage.ts:1315-1317`).
- The moisture gauge has no named bands, no hazardous >22 band and no pattern; the band name exists only inside the advice string (`forage.ts:686-690`).
- Wet-bale risk appears after the fact: a `RiskBadge` on the lot (`equipment-desk.tsx:2892-2897`) and a nightly combustion draw (`forage.ts:830-891`); the bale dialog never holds the number and asks.
- The hay grade is produced at bale time (`crop-quality.ts:597-620`, `forage.ts:1153-1174`) and dropped at the projection boundary (`protocol.ts:3167-3179`), so a No.1 and a Sample lot look alike.
- The Hay Barn is missing: no storage-kind capacity, no days stored, no check-for-heating verb; the barn/field/bag/bunker profiles are only in `forage-constants.ts:7-13`.
- Sale is a generic `sell_forage` form (`action-fields.ts:421-426`); no ticket separates grade, moisture discount, freight and net.
- The legume hand-off is split and weak: a one-line rotation hint in the field strip (`crop-desk.tsx:1873-1879`) and an N-planner credit row buried in `CropInputsCard` (`crop-desk.tsx:1246-1375`).
- There is no guided Cut -> Cure -> Bale -> Store sequence and no first-harvest milestone; "Guided season" only picks a field and an operation (`crop-season-wizard.tsx:64-105`).
- AI mode has no alfalfa-shaped view: the only trace is a generic transcript with the tool domain misfiled (`decision-trace.ts:52`).

## Proposed UX

- **Alfalfa stand card in the Crop desk.** One card per alfalfa field: a header "Alfalfa · Year 2 of 3 · 2 cuts left", a four-cell cut strip (May, Jun, Aug, Sep) with done/open/upcoming/missed states, pH and trafficability chips already published, and a potential line ("stand potential 92% - age factor 0.92, floor 65%").
- **One primary verb that changes with state.** Cut -> Cure -> Bale -> Store, with secondaries Rake and Sell; the verb carries the blocking reason on its face ("Cut - next window opens day 146", "Bale - 24%, above the 18% safe band").
- **Cut planner drawer.** Five forecast cells with a rain icon, mm and humidity; a two-column "Cut today" vs "Wait two days" comparison of expected tonnes band, grade risk and the shift to the next cut; machine and crew pickers; a Review step that restates field, day and estimate before the blade drops.
- **Windrow card on the field.** Status, moisture with band name, quality, rain hits, bale-window estimate, and Rake/Bale. The Equipment desk keeps its fleet view; the field gets the same data where the decision is made.
- **Moisture meter.** Four labelled bands (over-dry, safe 15-18, risky 18-22, hazardous >22) with a sun/leaf/flame icon and one plain sentence each; the hazardous band is a hatch plus flame, never red alone.
- **Wet-bale confirmation.** A level-1 dialog that holds the number: "24% moisture - spontaneous combustion risk", with "Dry first" as the default and "Bale anyway" only where the engine allows it; above 22% explain the hard refusal instead of showing a bare code.
- **Hay Barn card under Storage.** Capacity by storage kind, lots sorted by heat risk with grade, tonnes, moisture, days stored and a "Check for heating" action; the test-forage action already exists in `manage_forage`.
- **Sale ticket.** Grade badge, tonnes, $/t, moisture discount, freight and net, with the discount as a line, never a silent subtraction.
- **Stand review at dormancy.** Age, cuts taken, average grade, and a keep-or-rotate card that previews the +2% next-crop quality credit and the legume N credit in lb/ac.
- **Guide entry.** "Why alfalfa is different": perennial, fixes nitrogen, four cuts, hay not grain - four short rows, each with an icon.
- **AI cockpit.** A read-only per-cut table: cut number, day, moisture at bale, grade, tonnes, stand age and the tool call that produced it; no celebration.
- Primary flow: open the stand card -> Cut (planner review) -> watch the windrow cure -> Rake if rain hit -> Bale inside the band -> Store with the heat check -> Sell with the ticket -> review the stand.

## Data and server needs

- Expose `standAgeYears`, `standAgeFactor`, `expectedCutsPerYear`, `standLifeYears`, `cutIndex` and `forageStage` from `observe-views.ts:3399-3413` in the field protocol, with a typed view and units.
- Publish the cut calendar and per-cut GDD target from `alfalfa.json:4-10,36-39` or the stand valuation, and the cuts remaining for the year.
- Add `grade`, `storageId`, `daysStored`, `capacityFreeKg` and the combustion projection to `ForageLotView` (`protocol.ts:3167-3179`; `observation.ts:3420-3426`).
- Surface the windrow band name and a five-day cure series; the projection already has the band reason and bale window (`forage.ts:638-696`).
- Carry the bale grade into the saleable-lot view and the settlement ticket; `SaleableLotView` has `grade` but no hay-specific line (`protocol.ts:1093-1123`).
- Add human copy for `WET_BALING_COMBUSTION_RISK`, `PREREQUISITE` and `STORAGE_FULL` (`language.ts:3-371`, `forage.ts:1107-1121`).
- Project the posted soil-service/legume credit into the inbox and ledger receipts; the engine already banks legume N at harvest (`crop-completion-harvest.ts:840-863,1562-1565`).
- Map `manage_forage` and `start_work_order` to crops/forage in the decision trace instead of workers (`decision-trace.ts:52`).
- Keep the hay barn capacity as a storage-structure projection from `FORAGE_STORAGE_CAPACITY_KG` (`forage-constants.ts:22-32`).

## Accessibility

- Keyboard path: stand card -> cut planner -> Review -> confirm; `ActionDialog` already traps focus and restores it (`action-dialog.tsx:137,217-230`), and Escape closes with a discard guard.
- Moisture bands carry text, icon and hatch pattern, so a grayscale or colour-blind pass keeps the meaning.
- Numbers use tabular figures with units: t, ac, %, $/t; forecast values say "estimate" and settled bale values do not.
- The five forecast cells are a list with one accessible name per day ("day 148, 4 mm rain, estimate"), not a canvas.
- Reduced motion: the gauge steps between bands and the bale card appears without easing; the meaning is unchanged.
- Screen readers: the windrow and barn tables have captions and row headers; bale and store results announce politely through a live region.
- One loud event at a time: no bale beat while the planner or the sale dialog is open (`juice.ts:9-21`).

## Player mental model and learnability

- **Prerequisites:** the student can read a field card, knows hay is not grain, and has seen a moisture reading on a harvested lot.
- **Likely misconception:** hay is safe once it feels dry, and a bale is final. The meter names the risky and hazardous bands and the barn shows heat risk on the lot.
- **First success:** take one guided cut, watch the windrow cure, bale inside 15-18% and store it without a heat alert.
- **Teaching order:** the four-cut strip, curing and moisture bands, baling and storage heat, P/K and pH, stand age, then the rotate-or-keep call.
- **Safe practice:** the first cut is one guided sequence, and the cut planner shows both outcomes before the blade drops.

## Usability risks

- **Baling wet hay** - prevention: the meter names the band with a flame icon and the dialog holds the number before baling; recovery: dry first, or bale anyway only where the engine allows it, with the risk written on the lot.
- **Cutting into a rain window** - prevention: the five-day cure forecast sits on the planner with rain icons; recovery: rain hits show on the windrow with a quality drop and a rake action.
- **Mistaking stand-age decline for a bad year** - prevention: the Year badge and potential line stay on the card; recovery: the stand review explains the age factor and the rotate bonus.
- **A missing moisture reading read as dry** - prevention: the gauge says "no reading" and the Bale verb blocks; recovery: re-test or bale with the risk recorded.
- **Trust risk: selling a discounted lot without noticing** - prevention: the sale ticket shows grade, moisture discount and net; recovery: the lot drawer keeps the ticket inspectable.

## Emotional experience and pacing

- **Before:** quiet anticipation - reading the sky before the first cut.
- **During:** attentive curing, with the moisture meter as the main instrument and the forecast as the second.
- **After:** satisfaction at a clean No.1 lot, or an honest cost when rain got there first.
- **Peak and ending:** the bale coming in at the right moisture is the peak; the stand review's keep-or-rotate call is the ending. Remove the feeling that a perennial stand is a spreadsheet.

## Juice and feedback moments

- **Windrow cures** (level 2): the gauge eases from risky to safe across the day and the band name settles; reduced motion: the numeric band updates only; sound: none.
- **Bale formed** (level 2, level 3 on the first No.1 lot): the windrow card settles into a bale card with its moisture and grade stamp; reduced motion: the card appears; sound: opt-in baler thump.
- **Wet-bale hold** (level 1): the risky number stays on screen with the dry-first option; reduced motion: same; sound: none.

## Open questions

- Is the 15-18% safe band narrow enough to teach judgement without feeling like a trick?
- How loud should the barn-fire consequence be before it becomes punishment rather than a lesson?
- Do players understand stand age as an asset, or only as a countdown to replant?

## Acceptance criteria

- [ ] A student can cut, bale, store and sell a hay lot without reading JSON or a tool name.
- [ ] The stand card shows the cut strip, stand age and cuts remaining.
- [ ] The cut planner shows a cure forecast and a cut-now-versus-wait comparison before commitment.
- [ ] Wet baling shows the combustion risk and requires an explicit choice, or explains the hard refusal.
- [ ] Every cut produces a visible windrow and lot plus a journal/inbox entry that can be inspected.
- [ ] Stand age and its effect on next season's cuts are visible on the field card.
- [ ] Grade discounts appear on the sale ticket, not only in the ledger.
- [ ] The rotation bonus is previewed when planning the following crop.
- [ ] The full loop is completable with a keyboard only.
- [ ] Field, cutter, crew and baler are pickers; no player surface accepts a typed field or machine id.
- [ ] Bale moisture is bounded (8-30%), unit-labelled (%), and the sell quantity is bounded by the stored lot.
- [ ] The cut planner's tonne figure is labelled an estimate and the receipt shows settled tonnes, grade and price.
- [ ] The stand card and hay barn at 360 px have no horizontal overflow and no serious or critical axe violations.
- [ ] Escape closes every hay dialog and returns focus to the windrow or field card with the draft intact.

## Core dependencies (out of scope)

- Per-cut GDD windows and stand-age decay must be exposed in field status for the calendar strip to be honest.
- Hay moisture, heating/combustion and rain-damage grading need engine support to show real consequences.
- The rotation quality bonus must be readable at plan time.
- If the forage cutter is not a distinct machine scope, the cut action cannot be trusted to reject a combine - that is a core guarantee, not a UI choice.
