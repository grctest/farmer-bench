# Regenerative no-till / cover-crop farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/22-regenerative-no-till-cover-crop-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the field and crop desks publish tillage, residue, amendment and rotation state, the amendment drawer is a real capped-effect surface with duration, and the cover-mix row prints its termination window, but there is no Soil desk, no cover planting or termination action in the Guided catalog, no tillage policy explanation or refusal card, and no plan-versus-ledger variance.

## What the prompt asks for

- A field-first read: rotation, pH, nutrients, water, tillage policy and cover status before any seed goes in.
- A tillage policy card that says what no-till or strip-till changes, and a useful refusal when a till pass violates it.
- A crop plan recorded with assumptions kept separate from realized ledger costs.
- Cover seed and amendments ordered and applied within caps, with the slow effect's arrival made visible.
- Tending that respects cover competition for water and nitrogen, work windows and label gates.
- Termination at the right age, with the nitrogen credit and residue returned or an honest refusal.
- Harvest and sale showing what rotation, cover and amendment did to grade and value, then a second cycle compared.
- Suggestions ("the cover is 3 days from its termination credit"), journal and inbox results.
- Full keyboard, non-colour state, units, chart alternatives, reduced motion and explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field-first read (rotation, pH, N-P-K, water, tillage, cover) | partial | partial | no | Tillage chip `crop-plan.ts:161-165`; residue `crop-plan.ts:342-348`; soil credits `crop-desk.tsx:882-947`; water board `field-desk.tsx:1192-1260`; companion ribbon `field-desk.tsx:445-490` |
| Set tillage policy and see what changes | partial | yes | no | `set_tillage_system` `action-catalog.ts:353-361`; chip `crop-plan.ts:161-165`; generic hint `hints.ts:6`; no policy card |
| Till pass refused with two valid paths | partial | partial | no | Engine refusal `engine/tillage-policy.ts:86-106`; the UI only surfaces a rejected action, with no two-button explainer |
| Record a crop plan separate from the ledger | partial | partial | no | Season plan exists `season-plan.ts`; no plan-versus-actual view anywhere in `components/game` |
| Order cover seed and amendments | partial | yes | no | Amendment application `action-catalog.ts:343-352`; `plant_intercrop`, `graze_cover_crop` and `terminate_intercrop` exist server-side `tools/registry/intercropping.ts:26,49,89` but are absent from the frontend catalog; specialist fallback offers them generically `action-catalog.ts:2656-2691` |
| Apply amendments within caps | yes | yes | partial | Drawer `crop-desk.tsx:477-625`; slot use `crop-desk.tsx:512-531`; caps `input-plan.ts:662-712`; profiles `input-plan.ts:796-870` |
| Tend with cover in mind (competition, windows, labels) | partial | partial | no | Companion ribbon `field-desk.tsx:445-490`; label pre-flight `sprayer-hygiene-card.tsx:161-226`; no cover water/N competition readout |
| Terminate at the right age for credit and residue | partial | partial | no | Cover-mix row shows stage, biomass, service credit and termination window `field-pass-planner.tsx:173-199`; minimum age is engine-only `engine/intercropping.ts:93`; no terminate action in the catalog |
| Harvest and sale with effects attributed | partial | partial | no | Lot passport grade and storage lines `lot-quality.ts:425-460`; attribution covers pest/disease stress only `harvest-attribution.ts:5-9`; no cover or amendment attribution on the lot |
| Second cycle and soil trend | no | no | no | The season recap has no soil trend; no two-cycle comparison surface exists |
| Suggestions tied to the cover | no | n/a | n/a | `suggestions.ts:116-144` only offers generic harvest and plant; no cover, amendment or tillage entry |
| AI soil view with calls and rejection codes | no | no | no | Raw log `AIScreen.tsx:790-806`; domain grouping only `decision-trace-panel.tsx:107-155` |
| Tutorial for cover / tillage / amendment | no | n/a | n/a | Objectives are plant/tend/harvest/sell/chore/release/scout/bees/pond `tutorial.ts:97-173`; no soil objective |
| Journal/inbox result | yes | partial | no | Inbox entity links `journal-panel.tsx:368-464`; soil rejection copy through `language.ts:395-405` |
| Keyboard, units, non-colour, reduced motion | partial | partial | n/a | Native buttons and focus trap `action-dialog.tsx:137`; chips carry words; reduced motion `global.css:216`; soil trend does not exist to tabulate |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- There is no Soil desk. Soil work is scattered across the Field desk (companion ribbon, water), the Crop desk (amendments, rotation, nitrogen planner), the Equipment desk (tillage) and `FieldPassPlanner` (`crop-desk.tsx:968-1001`), so the "field first" loop has no home.
- `plant_intercrop` and `terminate_intercrop` are engine tools (`tools/registry/intercropping.ts:26,89`) with no frontend action; the specialist fallback (`action-catalog.ts:2656-2691`) renders them as generic humanized forms. A player can meet a cover that already exists, but has no cover panel from which to plant or terminate it deliberately.
- The tillage policy is a chip (`crop-plan.ts:161-165`) and a generic hint (`hints.ts:6`). Nothing explains residue, fuel, wear or compaction effects, and `tillageConflictReason` (`engine/tillage-policy.ts:86-106`) surfaces only as a form rejection.
- No card explains what a no-till refusal means or which two paths exist; the prompt's "Change the tillage system, or terminate the cover instead" is absent.
- Cover age and the minimum termination age are not shown; the engine constant is `INTERCROP_MIN_TERMINATION_AGE_DAYS = 30` (`engine/intercropping.ts:93`), while the UI shows only the window start and end (`field-pass-planner.tsx:190-195`).
- The expected nitrogen credit is not shown as a range labelled estimate; the nutrient advisory shows a cover credit in pounds (`crop-desk.tsx:892-894`), but without its uncertainty.
- There is no plan-versus-actual view at all: "your assumptions" and "ledger actual" with a variance line, or the honest "cannot attribute this variance" state, has no component.
- The amendment drawer is strong (caps, duration progress, over-application penalty `crop-desk.tsx:550-568`), but "shows up in N days" is buried as "Day X of Y · N left" (`crop-desk.tsx:557-560`) and no link goes from an amendment to its visible effect.
- Rotation is well served in the Crop desk (`crop-desk.tsx:1889-1925`, `crop-plan.ts:990-1083`), but the penalty is not repeated at the planting form where the decision is made.
- No soil trend or second-cycle comparison exists; `season-recap.ts` has no soil row.
- `glossary.ts:58-66` defines rotation and cover crop, but not termination, inoculant, biochar or no-till.

## Proposed UX

- **Soil desk with five tabs:** Field, Cover, Amendments, Plan, Season. The Field tab opens on the selected field's header - rotation strip, pH, N-P-K, water, tillage chip, cover chip, amendment chips - and one "next enabling action".
- **Tillage policy card (Field or Plan):** three radio cards (No-till / Strip-till / Conventional) each with a short effect list - residue kept, fuel, wear, compaction, planting speed - and a footer: "A till work order will be refused while no-till is set." Confirm previews the change.
- **Refusal card:** on a rejected till order, show "No-till is set on F-12" with two buttons, "Change tillage policy" and "Terminate the cover instead", each opening its preview. The refusal stays in the journal with the same two paths.
- **Cover panel:** species, planting date, age, "minimum termination age 30 days - 12 to go", biomass, the nitrogen-credit range labelled estimate, residue estimate and the termination window from `coverMixCredit`. Plant cover and Terminate cover are the two verbs.
- **Amendments tab:** keep the drawer's table; add a per-product line "effect appears in N days, visible in the nutrient advisory and field mean".
- **Plan versus actual:** two columns with distinct styling - "Your assumptions" from the recorded plan and "Ledger actual" from the record - a variance line, and an explicit "Cannot attribute this variance to the field" when the engine cannot.
- **Season tab:** cover seed, amendments, field work and storage against sale, plus the soil trend across the year with a text summary and table toggle.
- **Primary flow:** map -> field -> Soil desk -> read the header -> set the policy -> plant cover -> terminate in the window -> apply amendment -> harvest -> compare the plan to the ledger.
- **Empty state:** "No cover or amendments yet. Start a cover on the field you just harvested."

## Data and server needs

- Frontend catalog entries for `plant_intercrop` and `terminate_intercrop` (`tools/registry/intercropping.ts:26,89`), with the cover species list from `INTERCROP_PROFILES` (`engine/intercropping.ts:42`).
- Publish the minimum termination age and the nitrogen-credit range on the cover record so the UI is not re-deriving an engine constant (`engine/intercropping.ts:93`).
- Expose the tillage policy's effect fields (residue, fuel, wear, compaction) from `TILLAGE_POLICIES` (`engine/tillage-policy.ts:23`) so the policy card can explain without inventing numbers.
- Add a plan-versus-actual projection on the season/ledger slice, or explicitly return "not attributable" per field; `program-plan.ts:426-446` shows the honest unavailable pattern to copy.
- Surface amendment `elapsedDays/durationDays/remainingDays` (already in the drawer) in the field header so the effect's arrival is visible outside the Crop desk.
- Keep `redactSeeds`; pH, nutrient and credit values must survive redaction.

## Accessibility

- Keyboard path: map -> field -> Soil desk -> tablist (arrow keys as in `animals-desk.tsx:1853-1871`) -> dialog -> confirm; focus is trapped and restored (`action-dialog.tsx:137`, `hooks/use-focus-trap.ts:38-41`).
- Cover, amendment, rotation and tillage each carry an icon and a word, never colour alone (`crop-plan.ts:161-165` is already a word chip).
- Units always with tabular figures: kg/ha, pH, %, mm, $/ac, bu/ac.
- The soil trend and rotation strip need text summaries and table toggles, like the treatment `LineTable` gives other records.
- Reduced motion (`global.css:216`) removes the cover-spread and count-up effects; final numbers remain.
- 8th-grade copy; add termination, inoculant, biochar and no-till to the glossary used at `glossary.ts:58-66`.

## Player mental model and learnability

- **Prerequisites:** cover crops feed nitrogen and hold soil; amendments act slowly; tillage changes residue and compaction; rotation affects crop quality.
- **Likely misconception:** "A cover crop means free nitrogen right now." The credit comes at termination and depends on age and biomass; the cover card must show age, minimum and a range, never a promise.
- **First success:** planting a cover and watching it appear on the field card with its window.
- **Teaching order:** read the field, set the tillage policy, plant a cover, terminate for the credit, apply an amendment, then compare the harvest.
- **Safe practice:** practice mode; termination previews the credit; a policy change previews its effects before confirm; a refused till can be reversed without losing the form.

## Usability risks

- **The cover is terminated too early for the credit** - prevention: age, minimum and credit range on the card; recovery: the window stays open with a countdown and a "wait" path.
- **The plan budget is read as actual money** - prevention: "your assumptions" and "ledger actual" are separate columns with different styling; recovery: the variance line or the honest unavailable state.
- **A tillage refusal reads as a bug** - prevention: the refusal names the policy and offers two valid paths; recovery: change the policy with a preview, or terminate the cover.
- **Trust risk: an amendment's effect is too vague to verify** - prevention: each amendment says when its effect appears and where to see it; recovery: the soil history table.
- **The nitrogen-credit range is read as a promise** - prevention: the range is labelled "(estimate)" and styled apart from settled harvest numbers; recovery: the termination receipt shows the settled credit.
- **The terminate action is disabled with no reason** - prevention: an under-age cover's Terminate button says "18 of 25 days" on its face; recovery: the countdown card waits and offers nothing else.

## Emotional experience and pacing

- **Before:** stewardship and curiosity - the field is something you build, not mine.
- **During:** a patient, observant rhythm with small discoveries in the soil numbers.
- **After:** quiet pride when the soil moves in the right direction; humility when the season does not cooperate.
- **Peak and ending:** the termination credit is the peak; the two-cycle comparison is the ending. Remove the feeling that invisible effects are arbitrary.

## Juice and feedback moments

- **Cover established** (level 2): the cover layer spreads across the field tile; reduced motion: the final tile; sound: a soft rustle, opt-in.
- **Termination credit** (level 2): the credit line settles from its range to a value; reduced motion: final value; sound: none.
- **Amendment applied** (level 1): the chip appears with its "appears in N days" note; reduced motion: static chip; sound: none.
- **Tillage policy change** (level 1): the three cards cross-fade and the chip on the field updates; reduced motion: instant swap; sound: none.
- **Two-cycle comparison** (level 3): the two seasons settle side by side with the soil trend; reduced motion: final table; sound: a warm chime, opt-in.

## Open questions

- How long should an amendment's effect take before a student can feel it in the numbers?
- Should the plan-versus-actual view lead with variance dollars or with yield?
- Is the cover age countdown enough teaching for the nitrogen credit, or does it need a worked example?
- Should a tillage refusal ever be overridable, or always force one of the two named paths?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The tillage policy is visible on the field and persists across operations.
- [ ] A till order on a no-till field is refused with two valid alternatives.
- [ ] A cover shows its age, minimum termination age and a nitrogen-credit range labelled as an estimate.
- [ ] Amendments show cost, cap remaining and when the effect will appear.
- [ ] The plan view separates assumptions from ledger actuals, and a variance that cannot be attributed says so.
- [ ] Rotation history is visible and its quality effect is explained at planting.
- [ ] Harvest effects from cover and amendments are attributed in the lot passport.
- [ ] The season view reconciles cover seed, amendments, field work and sale.
- [ ] No raw species, amendment or tool id is shown on the Soil desk; names are the catalog's player labels.
- [ ] Every amendment rate is bounded by the cap remaining, unit-labelled and defaulted from the species or product.

## Core dependencies (out of scope)

- Nitrogen credit, uptake and slow-release curves are engine models (`engine/intercropping.ts`, `engine/soil-amendments.ts`); the UI displays their results.
- Tillage effects on residue, compaction, fuel and wear are engine rules (`engine/tillage-policy.ts:23-106`).
- Intercrop profiles and amendment caps are catalog truth (`engine/intercropping.ts:42`, `engine/soil-amendments.ts:71`).
- Rotation quality factors are engine authority (`engine/rotation` via the field observation).
- Plan variance attribution may be unavailable; the UI must show an honest unavailable state rather than a wrong number.
