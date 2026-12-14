# Compost - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-04-compost.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - compost is a modelled 365-day amendment with a real per-acre price, three slow effects, six-slot stacking and expiry alerts, and the dashboard lists active amendment records, but the profile, duration bar, stacking cap and cap-aware application are not surfaced and the amendment id is hidden behind Expert JSON.

## What the prompt asks for

- Present compost as a soil amendment with a clear profile: what it gives, how long it lasts and what it costs.
- Let the player buy it, apply it, and then see it as an active effect on the field, not a one-off receipt.
- Show the slow-release nature: benefits accrue over the season rather than on the application day.
- Keep stacking honest: the field shows how many amendments are active and how much headroom remains.
- Connect the amendment to the harvest and to the field's long-term quality.
- Guided Farm: an `Amendments` section in the field drawer, a `Compost` card in Shop > Inputs, a `Build organic matter` suggestion before cover crops or planting, and an active-amendment chip on the field card.
- Manual: More tools -> Nutrients -> `Apply soil amendment`, an amendment picker with profile and duration, and a field amendment list.
- AI cockpit: a soil-amendment timeline with product, cost, effect and remaining days.
- Core loop: notice a tired field -> compare amendments -> preview acres, cost, effect and slots -> apply -> see the active chip and the effect readings through the season.
- Actions: buy compost, apply, compare amendments, view active amendments, plan next season.
- Screens: amendment card with source line, three effect rows, `Lasts 365 days` and `$42/acre`; active list with a duration bar and `Day 20 of 365`; stacking meter; comparison drawer; history; empty state.
- Feedback: cost per acre and total, effect summary, duration, slots after, cap status before commitment; inventory and cash down once; duration bar shrinks; expiry Inbox note with `Renew` or `Let it lapse`; harvest comparison against the field's own history.
- Progression: unlock with the first soil test, three tutorials, then a multi-field plan, a cover-crop-plus-compost rotation and a soil-builder badge.
- Failure: no slots, no inventory, not enough cash, frozen field - each specific and non-destructive.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Apply compost | partial | partial | no | `Apply soil amendment` -> `apply_soil_amendment` (`action-catalog.ts:180-188`, `registry/soil-amendments.ts:46-82`); the action shows only the field target and the amendment id is behind Expert JSON (`action-dialog.tsx:200-210`) |
| Buy compost / see its price | partial | partial | no | `compost` catalog SKU at $42/acre (`soil_amendment.json:18-27`); the shop shows name and category only, no price or stock (`shop-dialog.tsx:53-73`) |
| Effect profile (uptake, water, N) | no | partial | no | profile constants (`soil-amendments.ts:28-40`); only `get_amendment_status` returns the factors (`registry/soil-amendments.ts:83-110`), as tool text |
| Duration and remaining days | no | partial | no | records carry `appliedDay`, `untilDay` and `durationDays` (`soil-amendments.ts:301-315`); the Crop inputs list shows `until day N` only (`crop-desk.tsx:414-438`); no bar or `Day 20 of 365` |
| Stacking meter and uptake cap | no | no | no | six slots and a 1.2 uptake cap exist (`soil-amendments.ts:71-75`); `amendmentSlots` can only render text when a cap is reported (`input-plan.ts:347-404`) and no projection reports one |
| Active chip on the field card | no | no | no | no field-card chip; `amendmentCount` exists in the field observation (`observe-views.ts:2838-2840`) but is not rendered |
| Expiry notice with actions | partial | partial | no | `amendmentAlerts` produce Inbox alerts 30 days out (`soil-amendments.ts:379-438`, `observe-views.ts:4428`) and `suggestions.ts:291-305` can surface `Handle apply_soil_amendment`; there is no `Renew` or `Let it lapse` action |
| Window and over-application guards | no | partial | no | `OUT_OF_WINDOW` at flowering/grain-fill/mature (`soil-amendments.ts:102-110`, `:235-237`), `RECORD_CAP_EXCEEDED` at 6 (`:246-249`), and a 900¢/acre stacking penalty (`:215-219`, `:275-283`); none is explained in the UI |
| Harvest comparison with field history | no | no | no | season recap has no amendment or soil line (`season-recap.ts:295-303`); field history exists only in the Crop desk rotation hint |
| AI amendment timeline | no | no | no | the AI cockpit is a log stream (`AIScreen.tsx:160-213`); `apply_soil_amendment` is grouped only in the RunDetail trace (`decision-trace.ts:65`, `RunDetail.tsx:553`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The Guided application form asks for nothing but the field: `amendmentId` is not a required key, so it lands in Expert JSON (`action-catalog.ts:180-188`, `action-dialog.tsx:189-210`). The player cannot pick compost from the form.
- The amendment selector has no profile. `AMENDMENT_PROFILES` carries name, cost, uptake, water uplift, N credit and persistence (`soil-amendments.ts:28-40`), but nothing projects them; the record list shows only an id and `until day N` (`crop-desk.tsx:414-438`).
- The stacking meter is dead. The 6-slot cap and 1.2 uptake cap exist (`soil-amendments.ts:71-75`), but `amendmentSlots` needs a cap field that no record reports, so the card says `Amendment slot capacity not reported` even with active amendments (`input-plan.ts:347-404`).
- No duration bar or season span: `appliedDay` and `untilDay` are present, yet the UI has no `Day 20 of 365` bar and no year-boundary marker.
- No active chip on the field card and no effect readings: `amendmentCount` is in the observation (`observe-views.ts:2838-2840`) but the field card shows only crop/stage/acres (`selected-entity.tsx:13-42`).
- Expiry is an alert, not a decision: the Inbox can show `Field 2 compost expires in N days` (`soil-amendments.ts:379-438`) but offers no `Renew` or `Let it lapse`, and the suggestion only reopens the same blind form (`suggestions.ts:291-305`).
- The guards are invisible: an out-of-window application, the 6-record cap and the 900¢/acre stacking penalty (`soil-amendments.ts:102-110`, `:215-219`, `:235-283`) all arrive as bare codes with no prevention copy, and `language.ts` has no plain copy for them (`language.ts:3-30`).
- Price, stock and unit are missing from the shop (`shop-dialog.tsx:53-73`), and `Order` opens a form with no quantity input while a zero quantity is rejected (`input-market.ts:616-622`).
- No comparison drawer exists: compost, biochar, mycorrhizal inoculant and seed treatment differ by price and duration (`soil-amendments.ts:28-70`) but there is no side-by-side intent picker.
- No harvest comparison against the field's own history (`season-recap.ts:295-303`).
- The compost windrow status in the Manure desk (`manure-desk.tsx:279-283`, `manure-plan.ts:126-140`) is never linked to the compost amendment, so two compost concepts coexist without explanation.

## Proposed UX

- **Field drawer > Amendments section:** a compact list of active amendments, each row `Compost · Day 20 of 365` with a thin duration bar, `+4% uptake · +8% water holding · 18 kg/ha N`, `Expires Day 385` and a `Renew` link near expiry. Below it, the stacking meter `3 of 6 slots · uptake 1.06 of 1.20`.
- **Amendment picker (one layer down):** a small comparison table - `Compost $42/ac · 365 d`, `Biochar $98/ac · 730 d`, `Mycorrhizal $26/ac · 120 d`, `Seed treatment $15/ac · 60 d` - with the three effect rows and a one-line `best for` per row, so choice is by intent.
- **Apply sheet:** field, amendment select (defaulted from the picker), acres with `80 ac = $3,360`, effect summary, `Lasts 365 days`, `Slots after: 4 of 6`, `Uptake after: 1.06 of 1.20`, and a cap warning when the same amendment is already active twice (`Stacking compost again adds a 900¢/acre penalty`).
- **Out-of-window state:** when the stand is flowering, grain-filling or mature, the sheet explains `Compost is best before planting or after harvest - this crop is too far along`, with a `Choose another field` link, instead of a post-submit code.
- **Active chip on the field card:** `Amended · 3 active` opening the amendments section, plus a `Soil improving` note rather than a one-day boost.
- **Expiry notice:** an Inbox card `Compost on Field 2 expires in 14 days` with `Renew`, `Let it lapse` and `Why?` (`slow N release ends; water holding returns to baseline`).
- **Harvest comparison:** in the lot report, `Composted field: yield 182 bu/ac vs its 5-season average 170`, labelled as the field's own history, never a scripted ideal.
- **Empty state:** `No amendments on this field yet` with `Compare amendments`.
- **Manual:** keep the full form; add the profile table and active list above it so the amendment id has meaning.
- **AI cockpit:** an `Amendments` row per field in the run summary with product, cost, effect and remaining days, grouped from transcript entries.

## Data and server needs

- Project the amendment profiles (id, name, cost/acre, uptake, water, N credit, duration) and the caps (`MAX_AMENDMENTS_PER_FIELD`, `MAX_AMENDMENT_UPTAKE_FACTOR`) into `TurnContext` (`soil-amendments.ts:28-75`).
- Include `appliedDay`, `untilDay`, `durationDays`, `untilYearIndex` and the over-application penalty in the amendment record projection (`soil-amendments.ts:301-315`).
- Expose `uptakeFactor`, `waterFactor` and `nitrogenCreditKgHa` per field through `get_amendment_status`; they are already computed (`registry/soil-amendments.ts:83-110`, `soil-amendments.ts:478-519`).
- Add an `amendment` preview slice to the dry run: cost, slots after, uptake after, window status and penalty; `field_work` accepts `dry_run` (`input-schema-fallbacks.ts:333-345`).
- Include amendment price, unit and stock in the product projection (`observation.ts:1168-1177`, `soil_amendment.json:18-27`).
- Carry an amendment effect summary into the harvest report and season recap (`season-recap.ts:295-303`).
- Add catalog actions `buy-compost` and `apply-compost` with `amendmentId` and acres as visible inputs (`action-catalog.ts:180-188`).

## Accessibility

- Effect rows are text summaries, not icons alone: `+4% nutrient uptake`, `+8% water holding`, `18 kg/ha slow nitrogen`.
- Duration is shown in days and as a bar; prices show per acre and total with units.
- The comparison drawer is a real table with headers, a caption and keyboard navigation.
- The apply sheet is keyboard-complete, the amendment select is a labelled listbox, and focus returns to the field card.
- Reduced motion keeps the duration bars static per tick; colour-blind-safe chips for `active`, `expiring` and `expired` carry words as well as colour.

## Player mental model and learnability

- **Prerequisites:** the student knows soil can be amended and that organic matter helps water holding and slow-release nutrients.
- **Likely misconception:** compost is a one-day fertilizer hit. The card must show the three effect rows, the 365-day duration and the benefit accruing over the season.
- **First success:** apply compost to one field and find the active chip with its duration bar on the field card the same day.
- **Teaching order:** compare amendments -> apply compost -> find the active effect -> read the expiry notice -> renew or lapse.
- **Safe practice:** the comparison drawer lets several amendments be read before anything is spent.

## Usability risks

- **Ignoring the stacking cap** - prevention: the stacking meter shows slots used and the uptake factor against 1.20 before applying; recovery: the refusal shows the active list and the next expiry date.
- **Forgetting an amendment expires** - prevention: an Inbox note 14 days before expiry with `Renew` and `Let it lapse`; recovery: the active list keeps the expiry date visible.
- **Trust risk: expecting an instant yield jump** - prevention: the effect rows describe slow nitrogen and water holding, not a one-day boost; recovery: the season report compares the field with its own history.

## Emotional experience and pacing

- **Before:** a tired field and a wish to build rather than dose.
- **During:** considered comparison of price, duration and effect.
- **After:** quiet satisfaction as the duration bar and effect readings persist through the season.
- **Peak and ending:** the harvest comparison with the field's own history is the ending; renewal day is a small peak. Remove the feeling that compost is a receipt that disappears.

## Juice and feedback moments

- **Compost applied** (level 2): the active chip appears and the duration bar begins at `Day 1 of 365`; reduced motion: instant chip; sound: none.
- **Stacking meter update** (level 1, decision surface): the slot count and uptake factor change with the cap marked; reduced motion: same; sound: none.
- **Expiry notice** (level 1): an Inbox card with the two actions; reduced motion: same; sound: none.

## Open questions

- Are three effect rows understandable without a legend, or should each have a one-line gloss?
- Should the 365-day clock pause in winter, or run straight through the year?
- Would a seasonal soil-improvement summary teach the slow benefit better than the harvest report alone?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain what compost does, how long it lasts and what it costs.
- [ ] An applied amendment appears on the field with a running duration and can be found again later.
- [ ] The stacking meter shows slots and the uptake cap before the player commits.
- [ ] Expiry produces an actionable notice, not a silent disappearance.
- [ ] The harvest report compares the treated field with its own history.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- The amendment profiles, effect sizes, duration, stacking caps and nutrient-credit maths are engine-owned (`soil-amendments.ts:28-75`, `:478-519`).
- Whether compost is a catalog SKU or an engine profile is a catalog decision; the UI must not promise a purchasable item that does not exist (`soil_amendment.json:18-27`).
- The 365-day duration and its persistence across the year boundary are engine state (`soil-amendments.ts:179-204`).
- The amendment slot cap is enforced in the engine but is not projected today; exposing it is a server change (`observe-views.ts` amendment slice).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - amendment profile drawer/picker
- **Still open** (this report's own Gaps):
  - The Guided application form asks for nothing but the field: `amendmentId` is not a required key, so it lands in Expert JSON (`action-catalog.ts:180-188`, `action-dialog.tsx:189-210`). The player cannot pick compost from the form. - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - The amendment selector has no profile. `AMENDMENT_PROFILES` carries name, cost, uptake, water uplift, N credit and persistence (`soil-amendments.ts:28-40`), but nothing projects them; the record list shows only an id and `until day N` (`crop-desk.tsx:414-438`). - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - The stacking meter is dead. The 6-slot cap and 1.2 uptake cap exist (`soil-amendments.ts:71-75`), but `amendmentSlots` needs a cap field that no record reports, so the card says `Amendment slot capacity not reported` even with active amendments (`input-plan.ts:347-404`). - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - No duration bar or season span: `appliedDay` and `untilDay` are present, yet the UI has no `Day 20 of 365` bar and no year-boundary marker. - still open
  - No active chip on the field card and no effect readings: `amendmentCount` is in the observation (`observe-views.ts:2838-2840`) but the field card shows only crop/stage/acres (`selected-entity.tsx:13-42`). - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - Expiry is an alert, not a decision: the Inbox can show `Field 2 compost expires in N days` (`soil-amendments.ts:379-438`) but offers no `Renew` or `Let it lapse`, and the suggestion only reopens the same blind form (`suggestions.ts:291-305`). - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - The guards are invisible: an out-of-window application, the 6-record cap and the 900¢/acre stacking penalty (`soil-amendments.ts:102-110`, `:215-219`, `:235-283`) all arrive as bare codes with no prevention copy, and `language.ts` has no plain copy for them (`language.ts:3-30`). - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - Price, stock and unit are missing from the shop (`shop-dialog.tsx:53-73`), and `Order` opens a form with no quantity input while a zero quantity is rejected (`input-market.ts:616-622`). - still open
  - No comparison drawer exists: compost, biochar, mycorrhizal inoculant and seed treatment differ by price and duration (`soil-amendments.ts:28-70`) but there is no side-by-side intent picker. - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - No harvest comparison against the field's own history (`season-recap.ts:295-303`). - still open
  - The compost windrow status in the Manure desk (`manure-desk.tsx:279-283`, `manure-plan.ts:126-140`) is never linked to the compost amendment, so two compost concepts coexist without explanation. - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
