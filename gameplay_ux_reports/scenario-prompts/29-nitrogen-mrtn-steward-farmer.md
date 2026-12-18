# Nitrogen-MRTN steward farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/29-nitrogen-mrtn-steward-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - and the strongest of the scenario batch on the honesty dimensions. The Crop desk's nitrogen planner prints the MRTN band with recommended rate and previous crop, credits split into residue/cover/legume/organic matter, nitrate/ammonium/organic/residue pools, mineralisation/denitrification/leaching flux with a split-N warning, uptake actual vs potential, and an explicit note that "soil N is the engine's reading; MRTN and credits are advisory" (`src/_astro/src/components/game/crop-desk.tsx:1252-1381`). The amendment drawer shows N credit kg/ha with elapsed/duration days (`:463-588`), rotation verdicts carry penalty factors (`:1894-2023`), and the handbook defines MRTN (`src/_astro/src/game/glossary.ts:754-758`). Missing: there is no Nitrogen desk with a field N card/credit stack/timing card/application ticket/uptake curve/harvest export receipt/balance table, no "reported vs subtracted" credit distinction, no timing-window reason on the Apply button, and no mass-balance check line.

## What the prompt asks for

- A Nitrogen desk on the farmstead map with field N card, credit stack, timing card, application ticket, uptake curve and harvest export receipt.
- Reading N/P/K pools, nitrate vs total N, pH, lime status and the history that earns credits.
- Choosing a rate with reasons: corn MRTN after soybean vs after corn, soybean guidance, alfalfa/cereal-rye adjustment, and which credits were reported vs actually subtracted.
- Applying the right product/rate/acres with nutrient-basis conversion and inventory consumption shown.
- Respecting fall-anhydrous soil-temperature blocks, wet-spring retention, split-N efficiency and top-dress cutoffs.
- Following beta-shaped uptake, quality/protein response and harvest export capped by existing pools.
- Avoiding double credit by comparing a manure credit with the MRTN readout before stacking.
- Closing the year with a mass balance reconciling applied, taken up, exported, mineralized, denitrified and leached.
- In-dialog application receipt with product, lb N/ac, acres, inventory, cash and the band it sits against, with repeat.
- Accessibility: explicit units with one toggle, word-only sufficiency, uptake text summary/table, reduced motion, 8th-grade copy.

## Current UX support

Legend: yes = complete; partial = reachable but missing the nitrogen frame, preview or recovery; no = absent; n/a = no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Nitrogen desk with N card/credit stack/timing/ticket/curve/balance | partial | n/a | partial | Crop desk sections replace these (`crop-desk.tsx:463-588`, `:1252-1381`); no Nitrogen desk in `office-dialog.tsx:76-242`. |
| Read N/P/K, nitrate vs total N, pH, lime, history | yes | yes | partial | Field facts with N/P/K, pH, lime need (`crop-desk.tsx:866-957`); nitrate/ammonium pools (`crop-desk.tsx:1280-1293`). |
| MRTN band with recommended rate and previous crop | yes | yes | partial | `MRTN low–high lb N/ac · apply rate after previousCrop` (`crop-desk.tsx:1332-1337`). |
| Credits with source and reported-vs-subtracted distinction | partial | yes | partial | Credits listed by source type and total (`crop-desk.tsx:1338-1346`); no reported/subtracted pair. |
| Guidance unavailable state | yes | yes | partial | `nitrogenPlannerViews` omits MRTN when unpublished (`input-plan.ts:498-511`); UI prints only when present. |
| Timing card: fall anhydrous, wet spring, split-N, top-dress | partial | yes | partial | Leaching warning and split-N advice (`crop-desk.tsx:1347-1359`); no fall/temperature block or top-dress cutoff card. |
| Application ticket: product, lb N/ac, acres, inventory, cash, band | partial | yes | partial | `apply_nitrogen`/`apply_lime` are actions (`action-catalog.ts:331-362`); no ticket showing band, inventory and cash together. |
| Uptake curve with stage marker and cumulative text | partial | yes | partial | Uptake gauge, actual vs potential and status (`crop-desk.tsx:1304-1326`); no curve or stage marker. |
| Harvest export capped by pools + balance table | no | partial | partial | No balance view; flux lines exist but no check line (`crop-desk.tsx:1347-1359`). |
| Manure credit compared with MRTN before stacking | partial | yes | partial | Manure desk credits lb N on application (`manure-desk.tsx:654-662`); no comparison with MRTN readout. |
| Soil test pending/available | partial | yes | partial | `soil_test` action (`action-catalog.ts:331`); no pending chip on a field N card. |
| In-dialog receipt with repeat action | partial | yes | n/a | Shared receipt stage and "Do another" (`action-dialog.tsx:115`, `:1065-1137`). |
| Accessibility: one unit toggle, word sufficiency, reduced motion | partial | partial | n/a | Units printed per line (`crop-desk.tsx:1332-1367`); no unit toggle; sufficiency words on gauge (`crop-desk.tsx:1315-1317`). |

## Gaps

- **No Nitrogen desk or field N card.** The persona's single home for soil, credits, timing and balance does not exist; the planner is one section of the Crop desk.
- **No reported-vs-subtracted credit distinction.** Credits are summed by type (`crop-desk.tsx:1338-1346`) but never marked "reported" vs "subtracted from the rate" - the exact double-credit misconception.
- **No timing card or visible block reason.** Fall anhydrous/temperature and top-dress cutoffs have no card; Apply buttons rely on tooltip reasons elsewhere.
- **No nutrient-basis conversion / inventory-on-ticket view.** The apply form is schema-driven; the ticket does not show lb N/ac alongside inventory consumed and the band.
- **No harvest export receipt or balance table.** Flux is printed (`crop-desk.tsx:1347-1359`) but applied/exported/mineralized/denitrified/leached are never reconciled with a "checks / does not check" line.
- **No manure-vs-MRTN comparison.** The manure desk and crop planner are separate; stacking a credit is untaught.
- **No pending soil-test chip.** `soil_test` is an action but has no projected pending state.
- **No unit toggle.** Units are printed per value but there is no one keyboard-reachable lb/ac ↔ kg/ha control.
- **Raw ids as labels.** Planner and amendment rows print `row.id` in `font-mono` (`crop-desk.tsx:1297`, `:544`).
- **Handbook partial.** MRTN is defined (`glossary.ts:754-758`) but "credit", "immobilization", "denitrification" and "export" are not.
- **AI cockpit generic.** No guidance-read/application/timing-refusal view with codes (`AIScreen.tsx:633-645`).

## Proposed UX

- **Nitrogen workspace** in the Home tray (no new office desk needed): an always-visible field N card with nitrate vs total N, P/K, pH, lime need, organic matter, last crop and a history strip of credits earned; below it, a credit stack, timing card, application ticket, uptake curve and harvest export receipt, plus a season balance table. Reuse the planner and amendment sections already built (`crop-desk.tsx:463-588`, `:1252-1381`).
- **Credit stack:** one row per source (soybean, alfalfa, manure, soil-test nitrate) with source date and an explicit "reported" / "subtracted from recommended rate" word; a manure credit is compared with the MRTN readout before stacking.
- **Timing card:** fall anhydrous allowed/blocked with soil temperature, wet-spring retention, split-N windows and top-dress cutoff; Apply N disabled says "blocked - next window in 3 days" on its face.
- **Application ticket:** product, analysis, lb N/ac (or kg/ha via one toggle), acres, total lb, inventory consumed, cash before → after, operator/machine and the band it sits against; end on a receipt with "Apply to another field" (`action-dialog.tsx:1129`).
- **Uptake curve:** beta shape with today's stage marked, cumulative uptake as text and a table toggle; keep the existing actual-vs-potential line (`crop-desk.tsx:1320-1326`).
- **Harvest export receipt:** yield, lb N removed, credits returned and pools left; reuse the same receipt stage.
- **Balance table:** inputs, outputs and losses with a plain "checks / does not check" statement, sourced only from published flux values.
- **Empty/unavailable state:** "No test yet" instead of 0 ppm; "final credited rate unavailable" when the builder's number is not published (`input-plan.ts:498-511` already omits it).
- Progressive disclosure: N card always; credit/timing detail one layer; raw forms in More tools.

## Data and server needs

- Publish a typed field-N slice with nitrate N separate from total N, P/K, pH, lime need, organic matter and last crop; keep the existing "not published" omissions honest.
- Publish each credit with source date and a reported/subtracted flag; publish the MRTN band with previous crop and an explicit unavailable state when the builder's final credited rate is absent.
- Publish timing gates: soil temperature for fall anhydrous, wet-spring retention, split-N windows and top-dress cutoff, with the next valid window.
- Publish uptake curve/stage, quality/protein response and harvest export capped by available pools.
- Publish a mass-balance projection with applied, taken up, exported, mineralized, denitrified and leached terms and a check flag; if any term is unavailable, print "unavailable" rather than balancing with a guessed number.
- Publish soil-test pending state with expected day, and manure credit value for the comparison line.
- Keep RNG-seed redaction (`observation.ts:255-268`); field, product and manure-source identity stay visible with context.
- Any unpublished value keeps the existing unavailable form (`crop-desk.tsx:1369-1373`, `input-plan.ts:498-511`), never a guess.

## Accessibility

- Explicit units on every number with one keyboard-reachable lb/ac ↔ kg/ha toggle that reprints all values.
- No colour-only sufficiency: low, optimum and high carry words and numbers (`crop-desk.tsx:1315-1317`).
- Uptake curve gets a text summary at each stage and a table toggle.
- Balance table is readable line by line with a plain "checks / does not check" statement.
- Reduced motion removes the curve draw; the final point appears.
- 8th-grade copy; add handbook entries for credit, immobilization, denitrification and export (`glossary.ts:754` has MRTN only).
- Application dialog fully keyboard-operable: Escape with discard guard and focus return to field N card (`action-dialog.tsx:264-285`).
- 360 px: balance table becomes one line per row, credit chips wrap, rate stepper 44 px, axe-clean, field controls named by field and crop matching visible text.

## Player mental model and learnability

- **Prerequisites:** plants need nitrogen and fertilizer costs money.
- **Likely misconception:** more nitrogen means more yield, or a credit is applied automatically. The band and credit stack correct both: the rate is a recommendation and each credit must be visibly subtracted once.
- **First success:** applying a rate that includes a credit and seeing the cost fall with no yield drop.
- **Teaching order:** read card → test → read band → apply → respect timing → follow uptake → harvest → balance.
- **Safe practice:** practice mode with one field; a rate can be changed before the work order activates; the balance shows what would have happened.

## Usability risks

- **Band read as a target** - prevention: say "recommended range", not "goal", and show cost of exceeding it; recovery: ticket explains yield assumption.
- **Credit double-counted** - prevention: one source and one subtraction per credit; compare manure with MRTN; recovery: balance shows the double entry.
- **lb/ac and kg/ha mixed** - prevention: one unit system with the unit printed on every number; recovery: toggle and conversion tooltip.
- **Trust risk - final credited rate assumed to be band midpoint** - prevention: show builder's published rate or "unavailable" (`input-plan.ts:498-511`); recovery: soil report and extension table path.
- **Missing test reads as zero nitrate** - prevention: "no test yet", never 0 ppm; recovery: test pending fills in.
- **Disabled apply hides timing reason** - prevention: button says "blocked - next window 3 days" on its face; recovery: timing card shows window.

## Emotional experience and pacing

- **Before:** curiosity about what the field actually needs.
- **During:** precision - small decisions with real cost and consequence.
- **After:** vindication at harvest, or a lesson if pools were overdrawn.
- **Peak and ending:** harvest receipt matching the plan; ending is the balance table closing. Remove the anxiety of invisible chemistry - every loss term has a name and a number.

## Juice and feedback moments

- **Soil test returns** (level 1): pending chip turns into values and credit stack updates; reduced motion: final values; sound: none.
- **Application completes** (level 2): pool and cost lines settle together; reduced motion: final numbers; sound: soft spreader pass, opt-in.
- **Harvest export receipt** (level 3): yield and lb N removed count to values, then remaining pools; reduced motion: final receipt; sound: short combine wind-down, opt-in.
- **Timing block** (level 1): Apply button turns to "blocked - next window 3 days" with reason; reduced motion: static; sound: none.

## Open questions

- How much soil chemistry is teachable before the desk overwhelms a student? The planner already shows pools and flux, which may be at the limit.
- Should the game ever reveal hidden N pools, or only test-derived estimates? The build prints "soil N is the engine's reading".
- Is a mass balance the best end-of-year proof, or is the harvest receipt enough? Neither exists today.

## Acceptance criteria

- [ ] No JSON/tool names or raw field/product ids on player surfaces; ids only in the ticket disclosure.
- [ ] Expensive/irreversible actions have preview and confirmation (`action-dialog.tsx:115`, `:476-506`).
- [ ] Results visible in journal/inbox and inspectable via Records.
- [ ] Each credit listed with source and subtracted at most once.
- [ ] Nitrate N and total N shown separately (`crop-desk.tsx:1280-1293`).
- [ ] Timing block explained with next valid window.
- [ ] Units explicit on every number with one system at a time.
- [ ] Harvest export capped by available pools and in the balance.
- [ ] Manure credit compared with MRTN before stacking.
- [ ] Unpublished guidance/rate says "unavailable", never a guess (`input-plan.ts:498-511`).
- [ ] Rate/acres/product bounded, unit-labelled and defaulted from band/field.
- [ ] Application ticket shows band, cost and cash before → after, ending in a receipt with repeat.
- [ ] Nitrogen workspace axe-clean, 360 px no overflow, Escape returns focus to field N card.
- [ ] A test names the behaviour: a field without a soil test renders "no test", never zero nitrate.

## Core dependencies (out of scope)

- MRTN bands, legume credits, immobilization, recommendation math, uptake shapes, mineralization, denitrification, leaching, soil-test timing/validity, fertilizer analysis/inventory/settlement, harvest export and crop quality are engine, catalog and scoring authority (`src/farmbench/...`). The UI displays published guidance, pools and receipts, and never derives a rate or a credit itself.
- Typing a nitrogen/soil desk slice (`protocol.ts:2735-2839`) is a server data need listed above, not an engine change.
