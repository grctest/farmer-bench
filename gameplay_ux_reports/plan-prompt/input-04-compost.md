# Compost - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-04-compost.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current dashboard has a real amendment system: the engine publishes a per-field `amendmentProfile` with records, slot use, uptake factor, water factor, a nitrogen credit and a catalogue of profiles with `bestFor` phrases (`src/_astro/src/game/input-plan.ts:716-932`); the Crop desk renders an `Amendments` drawer with an active/expired badge, a `<progress>` day bar, `Day N of M`, a waste-penalty line and a `Renew` button (`src/_astro/src/components/game/crop-desk.tsx:463-592`). A generic `apply_soil_amendment` action prefills field and `amendmentId` (`:503-506`). What is missing is the *comparison and preview* layer the prompt asks for: no side-by-side compost/biochar/biologicals table with price per acre and duration, no acres stepper or live cost in the apply form, no expiry Inbox note with `Renew` / `Let it lapse`, and no harvest comparison against the field's own history. The drawer also states "no lapse action is offered" (`crop-desk.tsx:584-587`), which is honest but falls short of the requested actionable expiry.

## What the prompt asks for

- Present compost as a soil amendment with a clear profile: what it gives, how long it lasts, what it costs.
- Let the player buy it, apply it, and then see it as an active effect on the field, not a one-off receipt.
- Show the slow-release nature: benefits accrue over the season rather than on the application day.
- Keep stacking honest: the field shows how many amendments are active and how much headroom remains.
- Connect the amendment to the harvest and to the field's long-term quality.
- Guided Farm: an `Amendments` section in the field drawer, a `Compost` card in Shop > Inputs, a `Build organic matter` suggestion and an active-amendment chip.
- Manual: `More tools` -> `Nutrients` -> `Apply soil amendment`; amendment picker with profile and duration; field amendment list.
- AI cockpit: a soil-amendment timeline with product, cost, effect and remaining days.
- Acres as a bounded stepper defaulted to the whole field with `$42/acre`, clamped to field size; field picker shows active amendments and slots left.
- Amendment card with three effect rows, `Lasts 365 days`, price, Apply; active list with duration bar; stacking meter; comparison drawer; history; empty state.
- Before-commit cost/effect/duration/slots/cap; on-apply inventory and journal; during-season bar; expiry note; harvest comparison; in-dialog receipt.
- Tutorials, later layers (multi-field plan, cover-crop-plus-compost, `Soil builder` badge), specific failures, crew/automation and AI reasoning.
- Accessibility: text effect rows, per-acre and total prices, real comparison table, reduced-motion bars, colour-blind chips, 360 px stacking and clean axe.

## Current UX support

Legend: yes = working surface today; partial = reachable but missing the decision-critical piece; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Amendment card with profile | partial | partial | no | Amendment drawer rows use `name ?? titleCase(amendmentId)` and an effect line built from uptake/water/N (`crop-desk.tsx:463-478`, `:540-562`) |
| Buy compost | partial | yes | no | Shop lists `soil_amendment` category with price/unit/stock and `Order` (`shop-dialog.tsx:78-106`, `:260-278`); no compost-labelled shelf |
| Apply amendment | yes | yes | partial | `apply_soil_amendment` action with `extraInputs: ['amendmentId']` (`action-catalog.ts:347-356`); drawer opens it prefilled (`crop-desk.tsx:503-506`) |
| Active effect on the field | yes | partial | partial | Active/expired badge, day bar, remaining-days text (`crop-desk.tsx:546-563`); AI trace groups the tool under `crops` (`decision-trace.ts:74`) |
| Slow-release / duration | yes | partial | partial | `durationDays`, `elapsedDays`, `remainingDays` from profile (`input-plan.ts:716-730`, `:825-856`); day bar (`:554-563`) |
| Stacking slots and uptake cap | yes | partial | no | `amendmentSlots` used/cap + text (`input-plan.ts:657-714`); drawer prints `N of M slots · uptake X of Y` (`crop-desk.tsx:515-524`) |
| Comparison drawer (compost/biochar/biologicals) | no | no | no | `profiles` catalogue has names, cost/acre, effect numbers, persistence and `bestFor` (`input-plan.ts:732-795`, `:862-928`) but no rendered comparison table |
| Acres stepper / `$42/acre` | no | partial | no | Apply form exposes `amendmentId` only (`action-fields.ts:347-356`, `:1380`); no acres field |
| Price per acre / total preview | partial | partial | no | Catalogue `costCentsPerAcre` exists (`input-plan.ts:735`) but is not shown in the drawer; Shop shows unit price (`shop-dialog.tsx:91-96`) |
| Expiry notice with Renew / Lapse | partial | partial | no | `Renew` button exists (`crop-desk.tsx:572-582`); text says "no lapse action is offered" (`:584-587`); no Inbox note |
| History / harvest comparison | partial | partial | partial | Season recap prints amendment uptake/water/N evidence (`season-recap.ts:503-538`); no per-field harvest comparison |
| Empty state | yes | partial | no | `Not published - no field reports an amendment profile` and `No amendment applied` (`crop-desk.tsx:493-501`, `:536-537`) |
| Over-application warning | yes | partial | no | `Over-applied: $X waste penalty charged` (`crop-desk.tsx:565-571`) from `overApplicationPenaltyCents` (`input-plan.ts:729`, `:843`) |
| Titles/names not ids | partial | partial | no | Drawer uses `name ?? titleCase(amendmentId)` (`crop-desk.tsx:544`); picker label appends `(${id})` (`entity-options.ts:301-324`) |
| In-dialog receipt | partial | partial | no | Generic `ReceiptStage` (`action-dialog.tsx:1043`); no acres/cost/expiry-specific lines |
| Units / accessibility | partial | partial | no | `progress` has an `aria-label` with elapsed/duration (`crop-desk.tsx:554-559`); effect rows are text (`crop-desk.tsx:466-477`) |

## Gaps

- **No comparison surface.** The engine publishes a full profile catalogue with `costCentsPerAcre`, `persistenceDays`, uptake/water/N and a `bestFor` phrase (`input-plan.ts:732-795`, `:862-928`), but the Crop desk never renders it as a comparison table; players cannot weigh compost against biochar or biologicals.
- **Apply form has no acres or cost.** `apply_soil_amendment` declares only `extraInputs: ['amendmentId']` (`action-catalog.ts:347-356`); there is no acres stepper, no clamp to field size and no live cost.
- **No expiry Inbox note.** The drawer's Renew button is present (`crop-desk.tsx:572-582`) but the "Let it lapse" copy explicitly says no lapse action exists (`:584-587`), and `inbox-card.tsx:36` is not wired to amendment expiry.
- **Duration is a bar, not a season plan.** The prompt's `365 days` / `Day 20 of 365` is available as raw numbers (`input-plan.ts:825-856`) but there is no "expires before next planting" warning chip.
- **Slot cap is display-only.** `amendmentSlots` (`input-plan.ts:657-714`) and the drawer text (`crop-desk.tsx:515-524`) show headroom, but the apply form does not refuse or warn when the cap would be exceeded.
- **Names still carry ids.** Amendment picker labels are `${name} (${id})` (`entity-options.ts:301-324`) and the drawer falls back to `titleCase(amendmentId)` (`crop-desk.tsx:544`), so a raw id can reach the surface.
- **Cost per acre is published but hidden.** `costCentsPerAcre` is parsed (`input-plan.ts:735`, `:868`) but not placed in the drawer card.
- **No harvest comparison.** Season recap shows amendment evidence (`season-recap.ts:503-538`) but not a treated-field-vs-own-history comparison.
- **AI trace is a tool-name group.** `decision-trace.ts:74` cannot show product, cost, effect or remaining days.

## Proposed UX

- **`Amendments` drawer on the Crop desk (reuse `AmendmentDrawer`):** keep the active/expired badge, day bar and over-application line; add a `Compare amendments` action that opens a real `<table>` (`components/ui/table.tsx`) of compost/biochar/biologicals with columns product, price/acre, duration, three effect rows and `bestFor`.
- **Apply flow (one shell):** `More tools` -> `Nutrients` -> `Apply soil amendment` opens the shared `ActionDialog` (`action-dialog.tsx:115`) with an `Amendment` picker (`entity-options.ts:301-324`), a bounded `acres` stepper defaulted to the field and clamped to its size, and a live preview: per-acre and total cost, the three effect rows, duration, slots after and cap status, with effect sizes labelled `estimate`.
- **Stacking meter:** reuse the drawer's `N of M slots · uptake X of Y` line (`crop-desk.tsx:515-524`) in the preview; when the cap would be hit, disable Apply with a written reason (`Capped at N slots - let one lapse first`).
- **Active amendment chip:** keep the day bar and remaining-days text; add an `expiring` chip when `remainingDays` is under 14 with the expiry date in words.
- **Expiry Inbox note:** wire `inbox-card.tsx:36` to an engine expiry notice with `Renew` (opens the prefilled apply form) and `Let it lapse` (a confirmed no-op) — the latter is a UI action only if the engine exposes one; otherwise state plainly that lapsing is automatic.
- **History / harvest:** reuse `season-recap.ts:503-538` evidence as a `Compost on Field 2 -> following harvest` row next to the field's own history, not a scripted ideal.
- **Receipt:** acres, cost, slots after and expiry date via `ReceiptStage` (`action-dialog.tsx:1043`), with `Amend another field` beside `Done`.
- **Modes:** Guided Farm gets the comparison drawer and suggestion; Manual gets the schema form (`schema-form.tsx`) and amendment picker; the AI cockpit gets a timeline grouping with product, cost, effect and remaining days (`decision-trace-panel.tsx`).

## Data and server needs

- Project the full `amendmentProfile` slice (records, slots, uptake/water factors, N credit, catalogue, penalties) from `src/_elysia/app/src/sessions/observation.ts:5353-5370`; the frontend already parses all of it (`input-plan.ts:716-932`) but the compare table needs it in one place.
- Publish a real expiry day per active record so an Inbox note can count down (`input-plan.ts:725-727`).
- Publish an amendment cost per acre and a total for the chosen acres; the catalog value exists (`input-plan.ts:735`) but is not surfaced.
- Publish a slot-cap verdict in the action's availability/reason so the form can disable Apply with a visible reason.
- Publish an `expiresBeforeNextPlanting` flag or compute it from a published planting window.
- Keep amendment/seed state visible under the server's redaction policy: only RNG-seed keys are redacted (`src/_elysia/app/src/sessions/observation.ts:255-278`), so amendment records are safe to show.

## Accessibility

- Effect rows are text summaries (`crop-desk.tsx:466-477`), never icons alone; duration is a day count plus a `<progress>` bar with a matching `aria-label` (`:554-563`).
- Prices show per acre and total with `$` units (`input-plan.ts:735`, `lib/format.ts`).
- The comparison table uses `<th scope>` headers and keyboard navigation (`components/ui/table.tsx`).
- Reduced motion keeps duration bars static per tick (`hooks/use-reduced-motion.ts`).
- `active`/`expiring`/`expired` chips pair text with colour (`crop-desk.tsx:546-548`).
- At 360 px card, meter and comparison table stack in one column (table reflows to labelled cards); acres stepper keeps 44 px targets.
- Axe clean with the dialog open; each effect row's text is its accessible name and the bar is announced `Day N of M`.

## Player mental model and learnability

- **Prerequisites:** the student knows soil can be amended and that organic matter helps water holding and slow-release nutrients (`glossary.ts:595-599`).
- **Likely misconception:** compost is a one-day fertilizer hit. The drawer's day bar and three effect rows must show the 365-day, accruing benefit (`crop-desk.tsx:463-478`, `:554-563`).
- **First success:** apply compost to one field and find the active chip with its day bar the same day.
- **Teaching order:** compare amendments, apply compost, find the active effect, read the expiry notice, renew or lapse.
- **Safe practice:** compare several profiles in the drawer before spending; the profile catalogue is read-only (`input-plan.ts:862-928`).

## Usability risks

- **Ignoring the stacking cap** - prevention: meter shows slots and uptake against the cap in the preview (`crop-desk.tsx:515-524`); recovery: refusal shows the active list and next expiry.
- **Forgetting an amendment expires** - prevention: an Inbox note 14 days out with `Renew` / `Let it lapse`; recovery: the active list keeps the expiry date visible.
- **Expecting an instant yield jump** - prevention: effect rows describe slow nitrogen and water holding (`crop-desk.tsx:466-477`); recovery: harvest evidence compares the field with its own history (`season-recap.ts:503-538`).
- **Stacking uplift read as linear** - prevention: show `uptake X of Y` with the cap marked (`:520-524`); recovery: refusal names which amendment to let lapse first.
- **Missing value read as zero** - prevention: `Not published` copy for absent profiles and slot capacity (`crop-desk.tsx:497-499`, `:515-516`); recovery: the effect line reads `Profile not published` (`:477`).

## Emotional experience and pacing

- **Before:** a tired field and a wish to build rather than dose.
- **During:** considered comparison of price, duration and effect.
- **After:** quiet satisfaction as the day bar and effect readings persist through the season.
- **Peak and ending:** the harvest comparison with the field's own history is the ending; renewal day is a small peak.
- **Feeling to remove:** the anxiety of an amendment silently vanishing.

## Juice and feedback moments

- **Compost applied** (level 2): the active chip appears and the day bar starts; reduced motion: instant chip; sound: none.
- **Stacking meter update** (level 1): slots and uptake factor change with the cap marked; reduced motion: same; sound: none.
- **Expiry notice** (level 1): an Inbox note with two actions; reduced motion: same; sound: none.

## Open questions

- Are three effect rows understandable without a legend, or should each get a one-line gloss?
- Should the 365-day clock pause in winter, or run straight through the year (`input-plan.ts:725-727`)?
- Would a seasonal soil-improvement summary teach the slow benefit better than the harvest report alone?

## Acceptance criteria

- [ ] A student can explain what compost does, how long it lasts and what it costs.
- [ ] An applied amendment appears on the field with a running duration and can be found again (`crop-desk.tsx:546-563`).
- [ ] The stacking meter shows slots and the uptake cap before the player commits (`crop-desk.tsx:515-524`).
- [ ] Expiry produces an actionable notice, not a silent disappearance.
- [ ] The harvest report compares the treated field with its own history (`season-recap.ts:503-538`).
- [ ] Rejections are specific and non-destructive.
- [ ] No raw tool name, JSON or amendment id appears; amendments are chosen by name and profile.
- [ ] Acres and cost are bounded, unit-labelled and defaulted to the whole field; effect sizes are labelled estimates.
- [ ] The preview shows acres, cost, effect rows, duration, slots after and cap status together, and applying ends in a receipt (`action-dialog.tsx:1043`).
- [ ] An expiring amendment shows an `expiring` chip with its date before it lapses.
- [ ] At 360 px the dialog has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- Amendment profiles, effect sizes, duration, stacking caps and nutrient-credit maths are engine-owned; the UI publishes `amendmentProfile` only.
- Whether compost is a catalog SKU or an engine profile is a catalog decision — the Shop must not promise a purchasable item that does not exist.
- Whether "let it lapse" is an action or an automatic expiry is an engine rule; the drawer already states no lapse action is offered (`crop-desk.tsx:584-587`).
- Whether the 365-day duration persists across the year boundary is engine state.
