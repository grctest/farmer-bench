# Biological seed treatments and inoculants - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-06-biologicals.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — weakest of the amendment family.** The dashboard has a generic amendment system: the engine publishes per-field `amendmentProfile` records with `amendmentId`, effects, `durationDays`, `elapsedDays`, `remainingDays`, an active flag and an over-application penalty (`src/_astro/src/game/input-plan.ts:716-932`), and the Crop desk renders them with a day bar, active/expired badge and `Renew` (`src/_astro/src/components/game/crop-desk.tsx:463-592`). But there is **no distinction between a seed treatment and a mycorrhizal inoculant**: both would be opaque `amendmentId` rows, with no product cards, no 60-day vs 120-day timing, no purpose text, no `Treat seed` step in the planting wizard (the planting action only offers an optional `seedLotId`, `src/_astro/src/game/action-fields.ts:540-548`), and no reapplication suggestion. The two products are not even named in the current tree — a search finds no `mycorrhiz`, `inoculant` or `seed treatment` product surface. The strongest grounded support is the duration/expiry record model; the product-identity layer the prompt centres on is absent.

## What the prompt asks for

- Present biologicals as two distinct products with distinct purposes, durations and prices.
- Let the player apply them at the right moment - at planting for seed treatment, around establishment for inoculant - and see the effect as a temporary boost.
- Make stacking honest: active amendments, slots left and uptake factor against its cap.
- Teach that biologicals expire: plan reapplication rather than expecting a permanent fix.
- Connect the boost to observable crop health and the harvest report.
- Guided Farm: a `Treat seed` step in the planting wizard; a `Biologicals` row in the field Amendments section; a `Root boost active` chip; a `Plan reapplication` suggestion.
- Manual: `More tools` -> `Nutrients` -> `Apply soil amendment`; product picker with the two named products; stacking panel.
- AI cockpit: an amendment timeline with timing choice and headroom.
- Product picker showing name, price, duration and purpose (never an id); bounded quantity stepper; reapplication date picker bounded to the season.
- Product cards with price/acre, duration, purpose; stacking meter; active boosts list; planting step with price in the order summary and an irreversible note; expiry suggestion; history.
- Before-commit cost/duration/uptake now and after/slots/planting-date fit; on-apply inventory and journal; expiry chip; harvest comparison; in-dialog receipt.
- Tutorials, later layers (cover-crop pairing, weather timing, `Root health` badge), specific failures, crew/automation and AI reasoning.
- Accessibility: named/purpose text products, days plus bar, keyboard planting step, reduced motion, 360 px stacking and clean axe.

## Current UX support

Legend: yes = working surface today; partial = reachable but missing the decision-critical piece; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two distinct named products | no | no | no | No `mycorrhiz`/`inoculant`/`seed treatment` surface; amendment rows use `name ?? titleCase(amendmentId)` (`crop-desk.tsx:540-545`) |
| Purpose / price / duration card | partial | partial | no | Catalogue has cost/acre, effects, persistence and `bestFor` (`input-plan.ts:732-795`, `:862-928`) but no product card |
| Apply via amendment tool | yes | yes | partial | `apply_soil_amendment` with `amendmentId` (`action-catalog.ts:347-356`); drawer opens it (`crop-desk.tsx:503-506`); AI groups under `crops` (`decision-trace.ts:74`) |
| `Treat seed` in planting wizard | no | no | no | `plant_field` optional inputs are `variety`, `seedLotId`, `populationFactor`, `planterDepthIn` (`action-fields.ts:540-548`) |
| Effect as temporary boost | partial | partial | no | Active flag, day bar, remaining days (`crop-desk.tsx:546-563`; `input-plan.ts:825-856`) |
| Stacking meter / uptake cap | yes | partial | no | `amendmentSlots` used/cap (`input-plan.ts:657-714`); drawer `N of M slots · uptake X of Y` (`crop-desk.tsx:515-524`) |
| Expiry / reapplication suggestion | partial | partial | no | `Renew` button (`crop-desk.tsx:572-582`); "no lapse action is offered" (`:584-587`); no suggestion wired (`suggestions-panel.tsx:16`) |
| Effect rows / health | partial | partial | partial | `amendmentProfileLine` uptake/water/N (`crop-desk.tsx:463-478`); season recap evidence (`season-recap.ts:503-538`) |
| Harvest comparison | partial | partial | partial | Season recap lists amendment evidence, no treated-vs-history comparison (`season-recap.ts:503-538`) |
| Over-application warning | yes | partial | no | Waste penalty line (`crop-desk.tsx:565-571`) |
| Empty state | yes | partial | no | `Not published - no field reports an amendment profile` (`crop-desk.tsx:493-501`) |
| Product picker no ids | partial | partial | no | Amendment picker label appends `(${id})` (`entity-options.ts:301-324`); drawer id fallback (`crop-desk.tsx:544`) |
| In-dialog receipt | partial | partial | no | Generic `ReceiptStage` (`action-dialog.tsx:1043`) |
| Seed-lot identity at planting | partial | partial | partial | `seedLotId` optional on `plant_field` (`action-fields.ts:546-548`) and picker lists `${productId} (${lotId})` (`entity-options.ts:331-339`) |

## Gaps

- **The two products do not exist as distinct surfaces.** A full-tree search finds no named seed-treatment or inoculant product card; both collapse into generic `amendmentId` rows (`input-plan.ts:820-856`, `crop-desk.tsx:544`).
- **No `Treat seed` wizard step.** `plant_field` exposes only four optional keys, none a treatment (`action-fields.ts:540-548`); the prompt's "irreversible, noted in the order summary" behaviour cannot be shown.
- **No timing distinction.** The engine publishes `appliedDay` and `appliedYearIndex` (`input-plan.ts:723-724`) but the drawer never separates "at planting" from "around establishment".
- **No reapplication planner.** There is no date picker or suggestion that prefills a renewal; `Renew` opens the generic apply form (`crop-desk.tsx:572-582`), and `SuggestionsPanel` shows only four generic tips (`suggestions-panel.tsx:14`, `:50-51`).
- **No uptake-factor "before -> after" preview.** `uptakeFactor`/`uptakeCap` are displayed as a static line (`crop-desk.tsx:520-524`), not projected for a new application.
- **No price card or quantity stepper.** Catalogue cost/acre is parsed (`input-plan.ts:735`) but not shown; `apply_soil_amendment` has no amount input (`action-fields.ts:347-356`).
- **Ids on the surface.** Amendment picker `${name} (${id})` (`entity-options.ts:301-324`) and seed-lot picker `${productId} (${lotId})` (`:331-339`).
- **AI trace cannot show timing/headroom.** `decision-trace.ts:74` gives only a tool group.

## Proposed UX

- **Product cards (Guided Farm + Manual):** render two named cards - `Mycorrhizal inoculant - $X/acre - 120 d - root uptake boost` and `Seed treatment - $Y/acre - 60 d - early-season protect and boost` - sourced from the catalogue (`input-plan.ts:862-928`), each with a one-line purpose and a `Compare` toggle capped at three with `Compare (3 of 3)` text.
- **`Treat seed` step in the planting wizard:** add a checkbox to the `plant_field` form (`action-fields.ts:540-548`) whose price is added to the seed cost summary and which states `Treated seed cannot be untreated later`; the whole order remains cancellable before it runs (shared `ActionDialog`, `action-dialog.tsx:115`).
- **Apply flow (one shell):** `More tools` -> `Nutrients` -> `Apply soil amendment` with a product picker by name/purpose (`entity-options.ts:301-324`), a bounded amount stepper defaulted to the acres' need, and a deal block: cost, duration, uptake factor now -> after, slots after and planting-date fit, with the uptake factor labelled an `estimate`, not a yield promise.
- **Stacking meter:** reuse `N of M slots · uptake X of Y` (`crop-desk.tsx:515-524`); when the cap is reached, disable Apply with `Slots are added but uptake is capped`.
- **Active boosts list:** keep the badge, day bar and `Day N of M` (`crop-desk.tsx:546-563`); add a `Expiring before tasseling` note from `remainingDays`.
- **Expiry suggestion:** a `Plan reapplication` row in `SuggestionsPanel` (`suggestions-panel.tsx:16`) that opens a pre-filled order bounded to the season; a `none applied` vs `expired` distinction in the crop card, backed by history (`season-recap.ts:503-538`).
- **Receipt:** product, cost, slots after, uptake before -> after and expiry day via `ReceiptStage` (`action-dialog.tsx:1043`), with `Treat another field` beside `Done`.
- **Modes:** Guided Farm gets product cards and the wizard step; Manual gets the schema form (`schema-form.tsx`) and stacking panel; AI cockpit gets a timeline with timing choice and expected headroom (`decision-trace-panel.tsx`).

## Data and server needs

- Publish the two biological products as distinct catalogue entries with name, price, purpose, duration and timing from the engine observation desk (`src/_elysia/app/src/sessions/observation.ts:5353-5370`); today the UI only has generic amendment rows (`input-plan.ts:862-928`).
- Publish a `treatSeed` argument on the planting tool and a projected price line; if the engine does not charge it separately, show the same number it charges.
- Publish `uptakeFactor` now and after a permitted application, plus `uptakeCap`, for the deal block (`input-plan.ts:749-750`).
- Publish an expiry day per record for the reapplication suggestion (`input-plan.ts:725-727`).
- Publish harvest attribution if the boost is to be tied to crop health (`season-recap.ts:503-538`).
- Keep player seed/amendment state visible; only RNG-seed keys are redacted (`src/_elysia/app/src/sessions/observation.ts:255-278`).

## Accessibility

- Products are distinguished by name and purpose text, not colour or icon (`crop-desk.tsx:544-551`).
- Durations are days plus a bar with an `aria-label` (`crop-desk.tsx:554-563`); the meter has a numeric value and cap label (`:520-524`).
- The planting step is keyboard-reachable and included in the order summary (`action-dialog.tsx:115`, `:284`).
- Reduced motion keeps bars static (`hooks/use-reduced-motion.ts`).
- Long amendment lists are sortable by expiry; table headers via `components/ui/table.tsx`.
- At 360 px product cards, meter and wizard step stack in one column; quantity stepper keeps 44 px targets.
- Axe clean with the dialog open; uptake bar announced `X of Y` and each product card's purpose sentence is its accessible description.

## Player mental model and learnability

- **Prerequisites:** the student is at the planting step and knows amendments have durations and costs (`input-plan.ts:716-730`).
- **Likely misconception:** the two products are interchangeable. Cards must separate the 60-day early-season seed treatment from the 120-day root inoculant by timing and purpose.
- **First success:** treat one seed lot at planting and see the boost on the crop card with remaining days.
- **Teaching order:** read both product cards, check headroom, treat seed, watch duration, reapply from the expiry suggestion.
- **Safe practice:** the optional wizard step can be skipped; the comparison table prices both products before spending.

## Usability risks

- **Treating seed after the order is submitted** - prevention: treatment is a pre-submission wizard step with an irreversible note; recovery: the error returns to that step with the lot intact (`action-fields.ts:540-548`).
- **Not noticing the uptake cap** - prevention: meter marks the cap and preview shows factor after (`crop-desk.tsx:520-524`); recovery: warning says slots are added but uptake is not.
- **Expiry slipping past a stress period** - prevention: expiry suggestion names the field and coming dry spell; recovery: `Plan reapplication` prefills the order in one action.
- **Seed-treatment checkbox read as reversible** - prevention: step says treated seed cannot be untreated and adds the price before submission; recovery: the planting order can be cancelled whole before it runs.
- **Empty boost list read as "none applied"** - prevention: crop card distinguishes `none applied` from `expired` with last product and day (`crop-desk.tsx:584-587`); recovery: history shows what was applied (`season-recap.ts:503-538`).

## Emotional experience and pacing

- **Before:** a small, hopeful choice before planting.
- **During:** quick comparison and a one-click treatment.
- **After:** reassurance as the boost stays visible on the crop card.
- **Peak and ending:** the harvest comparison with the field's history is the ending; watching the first stand emerge is the peak.
- **Feeling to remove:** the confusion of two unnamed, interchangeable buckets.

## Juice and feedback moments

- **Seed treated** (level 2): the chip appears on the crop card and the planting summary adds the price; reduced motion: instant chip; sound: none.
- **Boost expires** (level 1): the chip turns `Expired` and the suggestion appears; reduced motion: same; sound: none.
- **Reapplied** (level 2): the duration bar refills and the factor updates; reduced motion: instant bar; sound: none.

## Open questions

- Should seed treatment be a separate line in the planting summary or folded into seed cost (`action-fields.ts:540-548`)?
- Do students understand "uptake factor" better as a percentage or as a yield hint (`crop-desk.tsx:520-524`)?
- Which product should the wizard recommend first, and should it recommend at all?

## Acceptance criteria

- [ ] A student can explain the difference between the seed treatment and the inoculant.
- [ ] The stacking meter shows slots and the uptake cap before applying (`crop-desk.tsx:515-524`).
- [ ] Active boosts are visible on the field and expire with a notice (`crop-desk.tsx:546-563`).
- [ ] Reapplication is one action from the expiry suggestion.
- [ ] Cash and inventory move exactly once.
- [ ] Rejections are specific and non-destructive.
- [ ] No raw tool name, JSON or product id appears; products are chosen by name with price, duration and purpose.
- [ ] Quantity is bounded, unit-labelled and defaulted, and the uptake factor is labelled an estimate.
- [ ] The preview shows cost, duration, uptake now and after, slots after and planting-date fit together, and applying ends in a receipt (`action-dialog.tsx:1043`).
- [ ] The seed-treatment step states it is irreversible and the price appears in the order summary before submission.
- [ ] At 360 px the dialog has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- Amendment profiles, effect sizes, durations, stacking caps and uptake-factor maths are engine-owned.
- Whether seed treatment is priced with the seed order or as its own ledger line is an engine decision; the UI must show the number the engine charges.
- The 120-day and 60-day durations and their persistence are engine state.
- Whether the engine permits a seed-treatment argument at all is a tool/catalog decision; if not, the wizard step cannot be designed around it silently.
