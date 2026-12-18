# Regenerative no-till / cover-crop crop farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/22-regenerative-no-till-cover-crop-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the soil story is unusually well represented for a scenario prompt. The Crop desk renders an amendment drawer with nitrogen credit and elapsed/duration days (`src/_astro/src/components/game/crop-desk.tsx:463-588`), a nitrogen planner with MRTN band, cover/residue/legume credits, nitrate/ammonium pools and mineralisation/denitrification/leaching flux (`:1252-1381`), a rotation timeline with verdict and penalty factor (`:1749-2023`), and the Field desk's companion ribbon says the nitrogen credit settles when the cover is terminated or grazed (`src/_astro/src/components/game/field-desk.tsx:461-499`). Tillage policy is a curated action (`action-catalog.ts:358-362`) and its chip is rendered (`crop-plan.ts:163-165`). What is absent is the *soil workspace*: there is no Soil desk with Field/Cover/Amendments/Plan/Season tabs, no cover age countdown to minimum termination age, no plan-versus-actual two-column variance with an honest "cannot attribute" state, and no harvest lot passport attributing effects to cover and amendment.

## What the prompt asks for

- A Soil desk with Field, Cover, Amendments, Plan and Season tabs, plus field soil/rotation strips and suggestion cards.
- Reading rotation, pH, nutrients, water, tillage policy and cover status before seed goes in.
- Setting no-till/strip-till/conventional policy with visible effects and a useful refusal for a till work order.
- Recording a crop plan whose assumptions are separate from realized ledger costs.
- Ordering cover seed and amendments within caps, with "shows up in N days" timing visible.
- Tending with cover competition for water/nitrogen, work windows and label gates.
- Terminating at the right age for the nitrogen credit and residue.
- Harvest and sale showing rotation/cover/amendment effects reaching grade and value, then a second-cycle comparison.
- In-dialog receipt for termination/amendment with credit settled from its range, residue, cost, cap left and field soil line.
- Accessibility: keyboard map→field→desk→tab→dialog, word-only states, kg/ha and bu/ac units, reduced motion, 8th-grade copy.

## Current UX support

Legend: yes = complete; partial = reachable but missing the soil frame, preview or recovery; no = absent; n/a = no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soil desk with five tabs and field strips | partial | n/a | partial | Crop desk has amendment/nitrogen/rotation sections rather than tabs (`crop-desk.tsx:463-588`, `:1252-1381`); no Soil tab exists in `office-dialog.tsx:76-242`. |
| Read field first: rotation, pH, N-P-K, water, till, cover | yes | yes | partial | Field facts with N/P/K, pH, credits (`crop-desk.tsx:866-957`), soil temp/water (`season-plan.ts:84-99`), tillage chip (`crop-plan.ts:163-165`). |
| Set tillage policy with visible effects | partial | yes | partial | `set_tillage_system` action (`action-catalog.ts:358-362`); policy printed in outcome banner (`outcome-banner.tsx:492-506`); no policy card comparing residue/fuel/wear. |
| Till order refused while no-till set | partial | yes | partial | Plain-language refusal exists (`language.ts:960`) but no two-valid-path dialog. |
| Plan assumptions vs ledger actual | no | partial | partial | No two-column plan-vs-actual surface; `season-plan.ts` prints planning lines only. |
| Cover species, age, days to minimum, credit range | partial | yes | partial | Companion ribbon names companion and credit timing (`field-desk.tsx:483-491`); no age/minimum/range card. |
| Amendments with cost, cap remaining, effect timing | partial | yes | partial | Amendment drawer shows kg/ha N credit and `elapsedDays`/`durationDays` (`crop-desk.tsx:529-560`), but no cap-remaining or "shows up in N days" on the row. |
| Cover competition and work windows | partial | yes | partial | Field stress/window hints (`field-desk.tsx:102`, `season-plan.ts:196-223`); no cover-specific competition line. |
| Terminate for credit and residue | partial | yes | partial | Credit settles at termination/grazing per the ribbon (`field-desk.tsx:490`); no termination receipt stage with settled credit range. |
| Harvest/sale attributing cover + amendment effects | partial | yes | partial | Sale estimate shows grade/moisture/dockage factors (`sale-estimate.ts:44-140`); no cover/amendment attribution in the lot passport. |
| Second-cycle comparison / soil trend | partial | partial | n/a | Rotation timeline and season recap exist (`crop-desk.tsx:1925-2023`, `season-recap.ts`), no two-cycle soil comparison. |
| In-dialog receipt with repeat action | partial | yes | n/a | Shared receipt stage and "Do another" (`action-dialog.tsx:115`, `:1065-1137`) apply to amendment/tillage tools. |
| Accessibility: units, word states, reduced motion | partial | partial | n/a | Units on planner lines (`crop-desk.tsx:1332-1367`); no countdown card to make word-only. |

## Gaps

- **No Soil desk or cover card.** The prompt's central object - a cover with age, minimum termination age and a credit range - has no home; the companion ribbon only names the companion (`field-desk.tsx:483-491`).
- **No plan-versus-actual view.** `season-plan.ts` composes assumptions but there is no "your assumptions" vs "ledger actual" column pair, and no "cannot attribute this variance" state.
- **Tillage policy card missing.** The setting is actionable and appears in the outcome banner (`outcome-banner.tsx:504-506`) but residue/fuel/wear effects and the refusal-with-two-paths are not pre-described.
- **No amendment cap or effect-date line.** Drawer shows credit and duration (`crop-desk.tsx:529-560`) but not cap remaining or when the effect will appear.
- **No harvest attribution.** The lot passport (`lot-quality.ts:369-508`) carries quality flags but not cover/amendment-attributed grade effects.
- **Raw ids on cards.** Nitrogen planner rows print `row.id` in `font-mono` (`crop-desk.tsx:1297`) as the primary label.
- **Disabled reason hidden in tooltip.** Amendment/tillage quick actions use `title={action.reason}` (`crop-desk.tsx:577-579`), invisible on touch.
- **Handbook gap.** MRTN is defined (`glossary.ts:754-758`) but "nitrogen credit", "residue", "inoculant" and "termination" are not.
- **AI cockpit generic.** No soil call/gate/rejection view (`AIScreen.tsx:633-645`).

## Proposed UX

- **Soil workspace** as a tab group inside the existing Crop desk (no new desk): Field header always visible with rotation strip, N-P-K, pH, soil water, tillage chip, cover chip and active amendment chips; then Cover, Amendments, Plan and Season tabs reusing the existing drawers (`crop-desk.tsx:463-588`, `:1252-1381`).
- **Tillage policy card:** three systems with the current one marked, each stating residue/fuel/compaction effects in words; a refused till order offers "Change the policy" and "Terminate the cover instead", both previewed.
- **Cover card:** species, planting date, age, days to minimum termination age, and an expected nitrogen-credit range labelled `(estimate)` distinct from settled harvest numbers; Terminate disabled says "18 of 25 days" on its face.
- **Amendments:** each product with cost, cap remaining, "shows up in N days", and the source of the credit, reusing the drawer's elapsed/duration model (`crop-desk.tsx:555-559`).
- **Plan versus actual:** two columns - "your assumptions" and "ledger actual" - with a variance line; when the engine cannot attribute, print "cannot attribute this variance to the field", not a guessed number.
- **Termination/amendment receipts:** reuse ActionDialog's receipt stage (`action-dialog.tsx:1065-1137`) with credit settled from its range, residue, cost, cap left and the field's soil line, plus "Do the next field".
- **Harvest/sale:** add an "effects attributed to cover and amendment" block to the lot passport (`lot-quality.ts:369-508`) sourced from published fields only.
- **Season view:** cover seed, amendments, field work and storage against sale plus the soil trend; second-cycle comparison side by side.
- **Empty state:** "No cover or amendments yet. Start a cover on the field you just harvested."
- Progressive disclosure: field header always; cover/amendment detail one layer; raw forms in More tools.

## Data and server needs

- Publish a typed soil/cover slice: species, planting day, age, minimum termination age, nitrogen-credit range with estimate basis, residue estimate, and which credits are "reported" vs "subtracted".
- Publish amendment cap used/remaining per field per year and an effect-appearance day derived from engine timing; do not reconstruct timing in the UI.
- Publish tillage policy per field and the two valid recovery actions for a refused till order.
- Publish plan assumptions and ledger actuals with an attribution flag; when attribution is unavailable, publish an explicit unavailable state.
- Publish harvest effects attributed to cover and amendment on the lot record, for the sale ticket and lot passport.
- Keep RNG-seed redaction (`observation.ts:255-268`); soil and credit values are player-facing.
- Any value the engine does not publish keeps the existing "Not published" form (`seed-production-card.tsx:105-116`), never a guess.

## Accessibility

- Full keyboard path map → field → Crop desk → tab → dialog → confirm, with focus trap and restore (`action-dialog.tsx:264-285`).
- No colour-only state: cover, amendment, rotation and tillage carry icon and word.
- Units always: kg/ha, pH, %, mm, $/ac, bu/ac; tabular figures for money.
- Soil trend and rotation strip get text summaries and table toggles.
- Reduced motion removes cover-spread and count-up animations; final numbers remain.
- 8th-grade copy; add handbook entries for nitrogen credit, residue, inoculant and termination (`glossary.ts:754` has MRTN only).
- 360 px: plan-vs-actual stacks assumption above actual with variance under both, amendment chips wrap, 44 px tabs/chips, axe-clean, Escape returns focus to the field card.

## Player mental model and learnability

- **Prerequisites:** cover crops feed nitrogen and hold soil; amendments act slowly; tillage changes residue and compaction; rotation affects quality.
- **Likely misconception:** "A cover crop means free nitrogen right now." The credit comes at termination and depends on age and biomass - the cover card must show age, minimum and a range, not a promise.
- **First success:** planting a cover and watching it appear on the field card.
- **Teaching order:** read field → set tillage policy → plant cover → terminate for credit → apply amendment → compare harvest.
- **Safe practice:** practice mode; termination previews the credit; policy change previews effects before confirm.

## Usability risks

- **Cover terminated too early** - prevention: age and minimum on card with the credit estimate; recovery: wait and terminate later.
- **Plan budget read as actual money** - prevention: separate columns with different styling; recovery: variance line or honest unavailable state.
- **Tillage refusal reads as a bug** - prevention: refusal names the policy and offers two valid paths; recovery: change policy with a preview or terminate cover.
- **Trust risk - amendment effect too vague to verify** - prevention: each says when and where its effect appears; recovery: soil history table.
- **Credit range read as a promise** - prevention: label `(estimate)` and style apart from settled numbers; recovery: termination receipt shows settled credit.
- **Disabled terminate with no reason** - prevention: button says "18 of 25 days" on its face; recovery: countdown card waits.

## Emotional experience and pacing

- **Before:** stewardship and curiosity - the field as something you build rather than mine.
- **During:** patient, observant rhythm with small discoveries in the soil numbers.
- **After:** quiet pride when soil moves in the right direction; humility when the season does not cooperate.
- **Peak and ending:** termination credit is the peak; two-cycle comparison is the ending. Remove the feeling that invisible effects are arbitrary.

## Juice and feedback moments

- **Cover established** (level 2): cover layer spreads across the field tile; reduced motion: final tile; sound: soft rustle, opt-in.
- **Termination credit** (level 2): credit line settles from range to value; reduced motion: final value; sound: none.
- **Amendment applied** (level 1): chip appears with "shows up in N days"; reduced motion: static; sound: none.
- **Two-cycle comparison** (level 3): seasons settle side by side with soil trend; reduced motion: final table; sound: warm chime, opt-in.

## Open questions

- How long should an amendment's effect take before a student can feel it in the numbers? The drawer currently shows duration days but no effect date.
- Should plan-versus-actual lead with variance dollars or with yield?
- Is the cover-age countdown enough teaching for the nitrogen credit, or does it need a worked example?

## Acceptance criteria

- [ ] No JSON/tool names or raw species/amendment ids on player surfaces.
- [ ] Expensive/irreversible actions have preview and confirmation (`action-dialog.tsx:115`, `:476-506`).
- [ ] Results visible in journal/inbox and inspectable via Records.
- [ ] Tillage policy visible on the field and persists across operations.
- [ ] A till order on a no-till field is refused with two valid alternatives.
- [ ] Cover shows age, minimum termination age and a credit range labelled estimate.
- [ ] Amendments show cost, cap remaining and when the effect appears.
- [ ] Plan view separates assumptions from actuals; unattributable variance says so.
- [ ] Rotation history visible with quality effect explained at planting (`crop-desk.tsx:1894-2023`).
- [ ] Harvest effects attributed in the lot passport.
- [ ] All rates bounded by cap, unit-labelled and defaulted from species/product.
- [ ] Termination/amendment dialogs show cost, cap after and credit range estimate, ending in a receipt.
- [ ] Soil workspace axe-clean, 360 px no overflow, Escape returns focus to field card.
- [ ] A test names the behaviour: a nitrogen credit renders as a range labelled estimate until termination settles it.

## Core dependencies (out of scope)

- Nitrogen credit/uptake/slow-release curves, tillage effects on residue/compaction/fuel/wear, intercrop profiles and amendment caps, rotation quality factors and plan-variance attribution are engine and catalog authority (`src/farmbench/...`). The UI displays published results and honest unavailable states; it never computes a credit or a variance itself.
