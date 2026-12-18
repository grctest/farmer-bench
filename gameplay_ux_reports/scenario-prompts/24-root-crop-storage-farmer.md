# Root-crop storage specialist (potatoes and sugar beets) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/24-root-crop-storage-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk is genuinely root-aware. It classifies lots as `root` and converts structure capacity between cwt and tonnes (`src/_astro/src/components/game/storage-desk.tsx:65-83`, `:228-231`), renders a lot passport with grade, storage loss, holding days and provenance (`src/_astro/src/game/lot-quality.ts:369-508`), and gives explicit root guidance: cure potatoes at 10-15 °C and 90-95% humidity for 10-14 days, cure sugar beet in clamps for 10-30 days, "Skip grain-style drying", and a warning when holding temperature leaves the root band (`lot-quality.ts:844-891`). The sale wizard applies grade/moisture/dockage factors and gates (`grain-sale-wizard.tsx:124-166`, `sale-estimate.ts:44-140`, `:149-290`). Missing: there is no Root desk with Field/Harvest/Storage/Lots/Sell tabs, no cure countdown, no shrink *range* labelled estimate before commit, no storage-capital/NAV preview on build, and no lot passport that shows grade at harvest beside grade now.

## What the prompt asks for

- A Root card on the farmstead map and a Root desk with Field, Harvest, Storage, Lots and Sell tabs.
- Planning around planting/harvest windows, root price units, rotation pressure and needed storage space.
- Planting with rotation spacing and seedbed prep; scouting/spraying within label and re-entry gates.
- Harvest into graded lots carrying blight, cure outcome, damage, tare, units, grade and storage quality.
- Building root storage in cwt, curing properly, storing by weight with Night shrink and grade change visible.
- Spot or direct sale with grade/storage adjustment, freight, lien and withdrawal gates in view.
- Learning the pile: sell before/after curing, watch a long-stored lot downgrade, compare a second cycle.
- In-dialog receipts for store and sell with capacity before → after, grade now, cash before → after and shrink range as estimate.
- Warnings: blight, frost, storage full, shrink rising, grade slipping, lien, withdrawal.
- Accessibility: keyboard tabs, word-only states, cwt/t/°C units, reduced motion, 8th-grade copy.

## Current UX support

Legend: yes = complete; partial = reachable but missing the root frame, preview or recovery; no = absent; n/a = no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Root card / Root desk with five tabs | no | n/a | partial | Storage desk exists (`storage-desk.tsx:550-681`) but no Root desk in `office-dialog.tsx:76-242`. |
| Plan windows, units, rotation, storage space | partial | yes | partial | Season plan shows soil temp/window (`season-plan.ts:84-194`); rotation timeline (`crop-desk.tsx:1925-2023`); no storage-space plan. |
| Harvest into graded lots with quality attached | partial | yes | partial | Storage lot rows show grade, moisture, quantity (`storage-desk.tsx:525-540`); harvest details are engine records only. |
| Root-specific curing language, no grain drying | yes | yes | partial | `rootGuidance` prints potato/beet cure recipes and "Skip grain-style drying" (`lot-quality.ts:869-877`). |
| Storage capacity in cwt with conversion | yes | yes | partial | `rootCapacityEquivalent` converts cwt↔t↔short ton (`storage-desk.tsx:65-83`) and structure cards show capacity (`:394-398`). |
| Night shrink and grade change visible with cause | partial | partial | partial | Passport shows `storageLossPct` and grade as values (`lot-quality.ts:444-458`); no nightly cause line or shrink range. |
| Storage conditions from the structure, not typed | partial | yes | partial | Guidance reads holding temperature and clamp condition from published fields (`lot-quality.ts:845-877`); no editable condition UI exists (good). |
| Sell with grade/storage adjustment, freight, gates | partial | yes | partial | Sale estimate applies grade discount, moisture, dockage, standing (`sale-estimate.ts:44-140`) and gates (`:197-290`); no storage-adjustment or freight line. |
| Build storage capital / NAV preview | no | partial | partial | `build_root_storage` is a More tools fallback (`action-catalog.ts:2694-2717`); no capital/NAV preview surface. |
| Season view of capital, shrink, freight, sales | no | partial | partial | Season recap exists (`season-recap.ts`), no root breakdown. |
| In-dialog receipt with repeat action | partial | yes | n/a | Shared receipt stage and "Do another" (`action-dialog.tsx:115`, `:1065-1137`). |
| Accessibility: word states, cwt units, reduced motion | partial | partial | n/a | Capacity bar values also printed as text (`storage-desk.tsx:394-398`); no cure countdown to make word-only. |

## Gaps

- **No Root desk or cure countdown.** The prompt's "Curing is 6 of 10 days complete" has no surface; root guidance is static advice text (`lot-quality.ts:869-889`), not a progress state.
- **No shrink range labelled estimate.** `storageLossPct` is a settled value in the passport (`lot-quality.ts:454-458`); no pre-store range is shown, so the estimate/settled lesson is untaught.
- **No grade-at-harvest vs grade-now pair.** The passport shows one grade; the downgrade story needs both values and a cause.
- **No storage-capital/NAV preview.** `build_root_storage` is reachable only as a specialist action (`action-catalog.ts:2694-2717`).
- **No storage-adjustment or freight line on the sale ticket.** `sale-estimate.ts:44-140` names grade, moisture, dockage, standing and haircut but not root storage adjustment or freight.
- **No blight/frost warning strip.** Temperature band guidance exists (`lot-quality.ts:852-861`) but blight score and frost risk are not surfaced as a strip.
- **Raw ids as labels.** Lot and structure ids are `font-mono` primary labels (`storage-desk.tsx:190`, `:527`).
- **Disabled reason hidden.** Storage quick actions use `title={action.reason}` (`storage-desk.tsx:982` area) - invisible on touch.
- **Handbook gap.** No glossary entry for cure, tare, cwt or storability (`glossary.ts` has digestate/seed/MRTN terms only).
- **AI cockpit generic.** No root job/quality-delta/rejection view (`AIScreen.tsx:633-645`).

## Proposed UX

- **Root workspace** inside the existing Storage desk (no new desk): keep the structure cards and lot passport (`storage-desk.tsx:646-777`) and add Harvest, Storage, Lots and Sell tabs; the Field entry stays on the map.
- **Harvest card:** blight score, cure outcome, harvest damage, tare, root units, grade and storage quality, each with its source, reusing the fact-grid pattern (`apiary-desk.tsx:98-195`).
- **Store dialog:** preview capacity before → after in cwt, grade now, cash before → after and an expected shrink range marked `(estimate)`; end on a receipt with bin, occupancy after, grade seal and "Sell another lot" (`action-dialog.tsx:1129`).
- **Cure countdown:** show "Curing 6 of 10 days" and the required band on the lot card; disabled Store says why on its face.
- **Storage card:** bins with condition, a full-width cwt capacity bar, shrink to date with cause, grade trend and a "needs attention" word state; keep the text equivalent already present (`storage-desk.tsx:394-398`).
- **Lot passport:** add grade at harvest above grade now, plus the cwt↔tonne conversion and provenance, using the existing passport component (`storage-desk.tsx:167-226`).
- **Sell ticket:** add grade adjustment, storage adjustment, freight and net lines to the existing estimate (`sale-estimate.ts:44-140`), with lien/withdrawal gates from `sale-gate-banner.tsx`.
- **Build-storage preview:** capital, cwt capacity and NAV effect before confirm.
- **Season reconciliation:** storage capital, shrink, freight and sale proceeds with NAV in the existing season recap.
- **Empty state:** "No root lots yet. Harvest a field and the storage card will show what fits."
- Progressive disclosure: storage status always; lot passport one layer; raw forms in More tools.

## Data and server needs

- Type the root storage slices already projected - `rootLotQuality` and `rootHolding` (`src/_elysia/app/src/sessions/observation.ts:1090-1144`) - including grade at harvest, grade now, shrink to date with cause, cure days and required days, storability, clamp condition and temperature band.
- Publish a shrink *range* with estimate basis before storing, and the settled shrink after each Night.
- Publish storage capital, cwt capacity and NAV effect for a build dry run.
- Publish freight and root storage adjustment lines on the sale quote, with grade at harvest and grade now sourced.
- Publish blight and frost risk as cause-labelled lines; when unavailable, say so.
- Keep RNG-seed redaction (`observation.ts:255-268`); lot, bin and grade identity stay visible with context.
- Any value the engine does not publish keeps "Not published" (`lot-quality.ts:105-116` style), never a guess.

## Accessibility

- Full keyboard path map → Root card → tabs → lot/bin → dialog → confirm, with focus trap and restore (`action-dialog.tsx:264-285`).
- No colour-only state: stored, curing, shrinking, downgraded and lien carry icon and word.
- Units always: cwt, t, %, °C, $/cwt with tabular figures.
- Storage and grade charts get text summaries and table toggles.
- Reduced motion removes fill and countdown animations; settled values remain.
- 8th-grade copy; add handbook entries for cure, tare, cwt and storability.
- 360 px: one bin card at a time with full-width capacity bar, passport stacks harvest grade above grade now, 44 px tabs, axe-clean, names by lot and grade matching visible text.

## Player mental model and learnability

- **Prerequisites:** roots are alive in storage; curing heals them; temperature and condition affect rot; grade can fall; roots are weighed in cwt or tonnes.
- **Likely misconception:** storage is a shelf and grain drying rules apply. The build already says "Skip grain-style drying" (`lot-quality.ts:874-877`) - keep that on the store screen, never ask for bin prep.
- **First success:** storing the first lot and seeing its shrink line the next morning.
- **Teaching order:** plan, plant, tend, harvest, cure/store, sell, compare.
- **Safe practice:** practice mode; sale previewed with grade adjustment; storage cost previewed before build.

## Usability risks

- **Grain drying rules applied to roots** - prevention: root-specific language and no bin-prep field; recovery: one-line explainer with root cure path.
- **Player asked to type storage conditions** - prevention: clamp condition/frost protection shown as structure properties (`storage-desk.tsx:394-398`); recovery: build or upgrade storage.
- **Shrink mistaken for a bug** - prevention: nightly shrink line with cause and rate; recovery: lot history.
- **Trust risk - storage-adjusted price shown without grade** - prevention: ticket shows grade at harvest and grade now before price; recovery: receipt repeats both.
- **Missing shrink value reads as zero** - prevention: "shrink not yet measured", never 0%; recovery: next Night line fills it.
- **Sell dialog traps focus** - prevention: Escape with discard guard and focus return to lot row (`action-dialog.tsx:264-271`); recovery: draft quantity preserved.

## Emotional experience and pacing

- **Before:** custodial pride - the harvest is only half the job.
- **During:** watchful calm over a living pile, with a decision when grade slips.
- **After:** satisfaction when a lot holds; resolve when it must be sold.
- **Peak and ending:** first post-storage sale is the peak; season reconciliation is the ending. Remove the mystery around shrink.

## Juice and feedback moments

- **Lot stored** (level 2): bin fills and passport gets grade seal; reduced motion: final bin; sound: soft pour, opt-in.
- **Night shrink** (level 1): quantity ticks down with cause beside it; reduced motion: static delta; sound: none.
- **Grade downgrade** (level 2): calm amber card with lot and cause; reduced motion: static card; sound: one low note, opt-in.
- **Winter sale** (level 3): ticket settles line by line; reduced motion: final numbers; sound: coin settle, opt-in.

## Open questions

- Should shrink be visible daily or only at sale, to keep storage from feeling like a spreadsheet? The build shows a settled percentage but no cadence.
- How many days should a student store before the grade lesson lands?
- Is cwt or tonnes the better default unit for students? The build converts both (`storage-desk.tsx:65-83`).

## Acceptance criteria

- [ ] No JSON/tool names or raw lot/bin ids on player surfaces; ids only in the passport disclosure.
- [ ] Expensive/irreversible actions have preview and confirmation (`action-dialog.tsx:115`, `:476-506`).
- [ ] Results visible in journal/inbox and inspectable via Records.
- [ ] Harvest shows blight, cure outcome, damage, tare, units, grade and storage quality with sources.
- [ ] Capacity in cwt and occupancy converts correctly (`storage-desk.tsx:65-83`).
- [ ] Grain bin prep/drying never required for root curing (`lot-quality.ts:874-877`).
- [ ] Storage conditions come from the structure, not typed fields.
- [ ] Night shrink and grade change appear with a cause.
- [ ] Sale applies grade/storage adjustment, freight, lien and withdrawal gates and rejects a caller price.
- [ ] Season view reconciles capital, shrink, freight and sales.
- [ ] Quantities bounded, unit-labelled (cwt, t, $/cwt) and defaulted from lot/bin.
- [ ] Store/sell dialogs show capacity and grade state beside the choice, ending in a receipt.
- [ ] Root workspace axe-clean, 360 px no overflow, Escape returns focus to lot row.
- [ ] A test names the behaviour: a bin without a shrink reading renders "not measured", never 0%.

## Core dependencies (out of scope)

- Blight, cure outcome, sugar-beet quality, shrink, grade decay, unit conversion, storage capacity, storage profiles/costs, market pricing, grade discounts, freight and root-lot routing are engine and catalog authority (`src/farmbench/...`), including the rule that root lots never use grain drying or bin prep. The UI displays published quality and price lines only.
