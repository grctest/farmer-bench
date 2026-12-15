# Biochar - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-05-biochar.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the amendment engine and the crop desk's Amendments drawer already publish biochar's real $98/acre profile, the 6-slot and 1.20 uptake caps, a running duration bar and a 30-day expiry alert, but the two-season story survives only as a day count, and there is no acres/cost preview, lease note, long-term-investment suggestion or harvest comparison to make the slow payoff legible.

## What the prompt asks for

- Present biochar as a premium, multi-season amendment: $98/acre, 730 days, better water holding than compost, and a benefit that belongs to the field, not the crop.
- Make the commitment deliberate: per-acre and total cost, effect rows, slots after applying and uptake-cap headroom all visible before purchase.
- Show the two-season duration plainly as a Season 1 / Season 2 strip that survives the year boundary and crop changes.
- Teach the stewardship question: a leased field keeps the improvement with the land, so the lease note is part of the decision.
- Guided Farm surfaces: a `Biochar` card in Shop > Inputs > Amendments, an `Amendments` section in the field drawer with a two-season timeline, and a `Long-term soil investment` suggestion on low-organic ground.
- Manual surfaces: `More tools` -> `Nutrients` -> `Apply soil amendment`, a biochar profile, and the active amendment list.
- AI cockpit: an amendment timeline with the model's cost-versus-multi-season reasoning.
- Feedback: a pre-commit deal block, a receipt with acres/cost/slots-after/expiry, an expiry reminder with `Renew` or `Lapse`, a 30-day warning, and a harvest comparison against the field's own history.
- Honest warnings: "this purchase is larger than this season's expected return", over-application waste, and a stale slot/cap figure.
- Failure states: no slots, no inventory, not enough cash, frozen field - each specific, non-destructive and form-preserving.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Biochar profile with effects, duration, price | yes | yes | no | `AMENDMENT_PROFILES.biochar` is $98/ac, uptake 1.07, water +12%, 730 d (`soil-amendments.ts:38-46`); the drawer table prints uptake, water, N, lasts, $/ac and `Best for` (`crop-desk.tsx:592-686`) |
| Active amendment list with duration bar | yes | no | no | `<progress>` labelled `amendmentId elapsed of duration days` plus `Day X of Y - N left` (`crop-desk.tsx:551-562`) |
| Two-season timeline / season strip | no | no | no | Only a linear day bar (`crop-desk.tsx:551-562`); no Season 1 / Season 2 segments anywhere |
| Stacking meter (slots and uptake cap) | yes | no | no | `used of cap slots - uptake X of Y` (`crop-desk.tsx:512-524`) from the engine slice (`observe-alerts.ts:3702-3708`) |
| Over-application penalty visible | yes | no | no | Warning line with the waste penalty (`crop-desk.tsx:563-568`); the engine charges $9/ac past two active records of one id (`soil-amendments.ts:215-218, 263-275`) |
| Four-season history by field | partial | no | no | Season recap amendment evidence with average yield from field history (`season-recap.ts:465-509`) |
| Harvest comparison beside the amendment | no | no | no | The recap shows factors and an average, and states the share of yield change they caused is not published (`season-recap.ts:508`) |
| Expiry reminder with Renew / Lapse | partial | no | no | Engine emits a 30-day expiry alert (`soil-amendments.ts:379-430`, wired at `observe-views.ts:5102`); the drawer offers `Renew` but says no lapse action exists (`crop-desk.tsx:570-585`); the alert renders as a Journal row, not an actionable Inbox card (`journal-panel.tsx:488-540`) |
| Apply with acres choice and live total | no | no | no | The tool always applies the whole field (`soil-amendments.ts:276-278`) and has no acres arg (`soil-amendments.ts:221-230`); the form prefills field + amendment only (`crop-desk.tsx:501-504`, `action-catalog.ts:344-353`) |
| Pre-commit deal block (cost, slots after, cap) | partial | partial | no | The generic Review stage dry-runs and lists changed sections (`action-dialog.tsx:457-510`); it does not compute slots-after, cap status or a total |
| Lease note on the field | no | no | no | Lease files exist in the land desk (`land-plan.ts:171`) but the amendment drawer and apply form never join ownership |
| Long-term investment suggestion | no | no | no | `buildSuggestions` has harvest, plant, feed, pest, weather, sprayer and seed rules only (`suggestions.ts:100-462`) |
| Amendment tutorial | no | no | no | Objectives are plant, tend, harvest, sell, chore, bees, scout, release, pond, day7 (`tutorial.ts:100-172`) |
| AI amendment timeline / reasoning | no | no | partial | The AI screen is a job runner (`AIScreen.tsx:895`); the decision trace names tool calls and error codes (`decision-trace-panel.tsx:40-160`) but publishes no amendment cost, slots or multi-season reasoning |

Legend: yes = the flow exists end to end in that mode; partial = some evidence or a generic form exists but the flow is incomplete; no = not present.

## Gaps

- The two-season duration is a 730-day number in a table and a shrinking bar; nothing groups it into Season 1 and Season 2 or shows the second-season segment lighting at the year boundary (`crop-desk.tsx:551-562`).
- Acres are not a player choice: the engine multiplies the whole field (`soil-amendments.ts:276-278`), so the prompt's bounded stepper, `$98/acre` live total and clamp-to-field-size have no surface.
- Biochar is bought through the generic product list (name, category, `$/acre`, stock at `shop-dialog.tsx:541-575`); there is no card with uptake/water rows or the "benefit stays with the field" note.
- The amendment picker labels the product `${name} (${id})` (`entity-options.ts:299-324`), so `Biochar (biochar)` exposes the raw id the acceptance criteria forbid.
- The lease note is absent from both the drawer and the apply form even though the land desk already knows leases (`land-plan.ts:171`), so a player can improve rented ground unknowingly.
- The expiry alert is a Journal row with the enabling tool name; it has no `Renew` or `Lapse` buttons and no field/expiry context beyond the message (`journal-panel.tsx:488-540`, `soil-amendments.ts:418-426`).
- There is no `Long-term soil investment` suggestion, no `Invest in the land` objective, and no `Land steward` badge hook (`suggestions.ts:100-462`, `tutorial.ts:100-172`).
- The apply dialog has no cost summary, cap status or slots-after line; the player must leave the form and read the drawer table behind it (`action-dialog.tsx:457-510`).
- The harvest comparison is a farm-wide recap row, not a per-field "did the water-holding show up in a dry year" answer; the recap itself says the causal share is not published (`season-recap.ts:508`).
- The glossary defines compost (`glossary.ts:598`) but has no biochar entry, so the premium product has no in-game explanation.

## Proposed UX

- Keep the Amendments drawer as the single home. Split each record row into a two-season strip: two labelled segments (`Season 1 - 365 d`, `Season 2 - 365 d`) with the current segment filled by elapsed days and a caption `Day 120 of 730 - expires Day 850`. The day bar stays underneath for precision.
- Add an intent header above the product table: `Hold water`, `Feed slowly`, `Last longest`, each a one-line gloss; selecting one reorders the same rows and marks the winner with a text badge, never colour alone.
- Turn the Apply button into a two-step form inside the existing action dialog: step one is field + amendment (prefilled); step two adds `Acres` (default whole field, clamped), `Cost` (`$98/ac x N ac = $X`), `Slots after` (`4 of 6`), `Uptake after` (`1.08 of 1.20`) and the lease line when the field is leased. The Review stage then dry-runs the exact call.
- Put a compact chip on the field card: `Biochar - 610 d left` with a two-segment mini-bar; clicking opens the drawer scrolled to that record (`crop-plan.ts:353-364` is the current generic `Amended N active` chip).
- Make the expiry Journal row actionable through the existing `enablingTool: apply_soil_amendment`: `Biochar on Field 2 expires in 30 days` with `Renew` (prefilled apply) and `Let it lapse` (acknowledge; the chip stays until expiry). Do not invent a cancel tool.
- Add a `Long-term soil investment` suggestion when a field has free slots and low water holding or a falling organic-matter trend; its action opens the drawer, not the raw form.
- Add a lease line to the deal block, borrowed from the land desk: `This field is leased. Soil improvements stay with the land.` with a `Learn more` glossary link - neutral text, not a warning colour.
- Surface the harvest trend inside the drawer: for the selected field, last seasons' yield beside each amendment's cost and remaining days, with the honest caption that the causal share is not published.
- Give biochar a glossary entry beside compost with the "for the land, not the crop" sentence.
- In the AI cockpit, extend amendment trace rows with the product, acres, cost and slots the model committed, read from the tool-call arguments.

## Data and server needs

- `amendmentProfile` already carries records, slots, caps, uptake, water, N and the product catalog (`observe-alerts.ts:3664-3726`); the two-season strip needs only `appliedYearIndex`, `durationDays` and `elapsedDays`, all already present (`observe-alerts.ts:3670-3692`).
- A preview path for `apply_soil_amendment` returning cost, slots after, uptake after and cap status before commit; today the dialog relies on the generic dry run (`action-dialog.tsx:457-510`).
- An `acres` argument on the tool and a per-acre inventory lot if the prompt's separate buy/apply loop is wanted - engine work (below).
- Field ownership (owned/leased) in the field slice the drawer reads, or a frontend join to the land desk lease rows (`land-plan.ts:171`).
- A per-field, per-season yield series beside amendment cost for the harvest trend; the season recap already reads field history (`season-recap.ts:465-509`).

## Accessibility

- The product table keeps real `<th scope>` headers (`crop-desk.tsx:598-640`); intent buttons must reorder it, never replace it.
- The duration bar is a native `<progress>` whose aria-label carries amendment, elapsed and total (`crop-desk.tsx:552-554`); the two-season strip needs the same text equivalent (`Season 1: complete, Season 2: 245 of 365 days`).
- `active` and `expired` are text badges (`crop-desk.tsx:544-546`); an `expiring` state must stay a word.
- Units stay on every number: `d`, `%`, `kg/ha`, `$` and `$/ac`; the acres stepper keeps a 44 px target at 360 px and the deal block stacks in one column.
- The lease note is a sentence with a link, never colour alone; the expiry card is reachable by keyboard, traps focus, and returns it to the alert row.
- Reduced motion: the season segments are static per tick; the value is legible with animation off.

## Player mental model and learnability

- **Prerequisites:** the student has seen one amendment, knows amendments occupy field slots, and has met compost's 365-day bar.
- **Likely misconception:** biochar is just expensive compost. The compare table must keep the 730 d versus 365 d and `$98` versus `$42` columns adjacent, and the chip must survive a crop change to prove the field owns it.
- **First success:** apply biochar to one field and find `Biochar - 730 d` on the field card the same day, then still there after replanting.
- **Teaching order:** compare compost and biochar, read the two-season strip, apply, check the chip after the year boundary, renew from the expiry note.
- **Safe practice:** the comparison table and the intent buttons change nothing; the Review stage is a dry run before any cash moves.

## Usability risks

- **Buying past the cap** - prevention: the deal block shows slots after and the uptake factor against 1.20; recovery: the refusal names the active list and next expiry.
- **Regretting the spend in season one** - prevention: the warning "the value is in the second season" plus the two-season strip; recovery: the drawer's harvest trend keeps the payoff visible later.
- **Improving leased land unknowingly** - prevention: the neutral lease line in the deal block; recovery: the decision is made before applying, since no compensation is modelled.
- **Reading the season strip as guaranteed returns** - prevention: the strip is labelled duration, not dollars, and the warning separates multi-season value from this season's return; recovery: the harvest trend judges it on evidence.
- **Trust risk: a stale slot or cap figure** - prevention: the preview recomputes slots and cap when the dialog opens and says the field changed since the card was drawn; recovery: the refusal shows the current active list and next expiry.

## Emotional experience and pacing

- **Before:** the tension of a large, slow purchase on a field that looks fine today.
- **During:** deliberate commitment - acres, cost, slots, duration, lease - with nothing hidden.
- **After:** patience rewarded when the dry spell comes and the chip is still there.
- **Peak and ending:** the second-season segment lighting at the year boundary is the ending; the dry-spell water reading is the quiet peak.
- **Feeling to remove:** the suspicion that the money vanished into a table.

## Juice and feedback moments

- **Biochar applied** (level 2): the season strip fills its first segment and the field chip appears with the day count; reduced motion: instant segment and numbers; sound: none.
- **Year boundary survived** (level 3, milestone): the chip keeps its remaining days and the second segment lights; reduced motion: static segment highlight; sound: none.
- **Cap reached** (level 1): the uptake factor sits flat at 1.20 with the cap label; reduced motion: same; sound: none.

## Open questions

- Should the game model any compensation for soil improvements on leased land, or only state them?
- Is a two-season strip clear enough, or does the player need a dollar-per-season comparison?
- What harvest evidence would convince a student that biochar helped in a dry year?

## Acceptance criteria

- [ ] A student can explain why biochar costs more than compost and why it might still be worth it.
- [ ] The two-season duration is visible before purchase and after application, as days and as labelled segments.
- [ ] The stacking cap (slots and uptake) is shown before the player commits.
- [ ] The effect persists across the year boundary and the chip still shows the remaining days.
- [ ] An expiry reminder appears before it lapses and offers a real next step.
- [ ] Rejections are specific and non-destructive, and the form keeps its values.
- [ ] No raw amendment id appears on the biochar surface; products are chosen by name with their profile.
- [ ] Acres and cost are bounded, unit-labelled and defaulted to the whole field, and the strip is labelled duration, not a dollar guarantee.
- [ ] The deal block shows acres, per-acre and total cost, duration, slots after, cap status and the lease note together, and applying ends in a receipt.
- [ ] At 360 px the dialog has no horizontal overflow, targets are 44 px, and axe is clean with it open.

## Core dependencies (out of scope)

- The biochar profile, effect sizes, 730-day duration, stacking caps and uptake maths are engine-owned (`soil-amendments.ts`).
- Whether biochar is a catalog SKU or an engine profile is a catalog decision.
- An `acres` argument and a separate amendment inventory lot need an engine tool change.
- Lease compensation for soil improvements is not modelled; the UI only states that improvements attach to the field.
