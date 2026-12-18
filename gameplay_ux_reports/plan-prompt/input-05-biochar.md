# Biochar - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-05-biochar.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Biochar is not a named product on the dashboard; it exists only as one row in the engine's published amendment catalogue, which carries `costCentsPerAcre`, `persistenceDays`, `uptakeFactor`, `waterHoldingUplift`, `nitrogenCreditKgHa` and a `bestFor` phrase (`src/_astro/src/game/input-plan.ts:732-795`, `:862-928`). The Crop desk's `Amendments` drawer shows active records with a day bar, `Day N of M`, an active/expired badge and a `Renew` button (`src/_astro/src/components/game/crop-desk.tsx:463-592`), and the apply form prefills an `amendmentId` (`action-catalog.ts:347-356`). Missing: no two-season strip, no per-acre/total cost preview, no comparison table that would let a player see *why* the expensive char might be worth it, no lease note, and no expiry reminder. The strongest current evidence is the persistent record model (`input-plan.ts:716-730`) — a field amendment survives a year index (`appliedYearIndex`) — but the UI never renders that span as a season story.

## What the prompt asks for

- Present biochar as a premium, long-lived amendment whose value is multi-season.
- Make the price feel real and the commitment deliberate: expensive per acre, slow benefit.
- Show the two-season duration plainly: the effect belongs to the field and survives crop changes.
- Keep stacking honest: slots and the uptake cap visible before purchase.
- Teach the stewardship question: improving leased land is a different bet from improving owned land.
- Guided Farm: a `Biochar` card in Shop > Inputs > Amendments; an `Amendments` section with a two-season timeline; a `Long-term soil investment` suggestion on low-organic ground.
- Manual: `More tools` -> `Nutrients` -> `Apply soil amendment`; biochar profile; active amendment list.
- AI cockpit: an amendment timeline with cost vs multi-season payoff reasoning.
- Acres bounded stepper defaulted to whole field with `$98/acre`, clamped to field size; field picker shows active amendments, slots left and whether it is leased.
- Biochar card with price, two-season duration, effect rows and a note the benefit stays with the field; two-season timeline; active row; stacking meter; lease note; history; empty state.
- Before-commit cost/effect/duration/slots/cap/lease note; on-apply inventory and journal; across-seasons bar; 30-day expiry Inbox note; harvest comparison; in-dialog receipt.
- Tutorials, later layers (long-term soil plan, `Land steward` badge), specific failures, crew/automation and AI reasoning.
- Accessibility: text labels on season segments, per-acre and total costs, keyboard timeline, reduced motion, 360 px stacking and clean axe.

## Current UX support

Legend: yes = working surface today; partial = reachable but missing the decision-critical piece; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Biochar card / profile | partial | partial | no | Amendment catalogue rows include name, cost/acre, effects, persistence and `bestFor` (`input-plan.ts:732-795`, `:862-928`); no dedicated card |
| Buy biochar | partial | yes | no | Shop lists `soil_amendment` products with price/unit/stock (`shop-dialog.tsx:78-106`, `:260-278`); no named biochar shelf |
| Apply biochar | yes | yes | partial | `apply_soil_amendment` with `amendmentId` (`action-catalog.ts:347-356`); drawer opens it (`crop-desk.tsx:503-506`); AI trace groups under `crops` (`decision-trace.ts:74`) |
| Two-season duration | partial | partial | no | `durationDays`, `appliedYearIndex`, `elapsedDays`, `remainingDays` published (`input-plan.ts:716-730`, `:823-856`); rendered only as one day bar (`crop-desk.tsx:554-563`) |
| Persists across year boundary | partial | partial | no | Records carry `appliedYearIndex` and `remainingDays` (`input-plan.ts:723-727`); no season strip or "survived the boundary" state |
| Price per acre / total | partial | partial | no | `costCentsPerAcre` parsed (`input-plan.ts:735`, `:868`) but not shown in drawer; no acres stepper (`action-fields.ts:347-356`) |
| Stacking slots and uptake cap | yes | partial | no | `amendmentSlots` used/cap (`input-plan.ts:657-714`); drawer line `N of M slots · uptake X of Y` (`crop-desk.tsx:515-524`) |
| Comparison with compost | no | no | no | Catalogue has all fields for a comparison (`input-plan.ts:862-928`) but no table is rendered |
| Lease / stewardship note | no | no | no | `parcelRows` publishes `tenure` (`land-plan.ts:9-20`, `:143-164`) but no amendment UI joins it |
| Expiry reminder | partial | partial | no | `Renew` button exists (`crop-desk.tsx:572-582`); no 30-day Inbox note (`inbox-card.tsx:36`) |
| Effect rows / water holding | yes | partial | partial | `amendmentProfileLine` shows `+X% uptake`, `+X% water`, `N kg/ha` (`crop-desk.tsx:463-478`); `water ×` badge (`:526-528`) |
| Harvest / payoff evidence | partial | partial | partial | Season recap lists uptake/water/N evidence (`season-recap.ts:503-538`); no two-season trend |
| Over-application warning | yes | partial | no | Waste penalty line (`crop-desk.tsx:565-571`) from `overApplicationPenaltyCents` (`input-plan.ts:729`) |
| Empty state | yes | partial | no | `Not published - no field reports an amendment profile` (`crop-desk.tsx:493-501`) |
| Names not ids | partial | partial | no | Drawer name vs `titleCase(amendmentId)` (`crop-desk.tsx:544`); picker label appends id (`entity-options.ts:301-324`) |
| In-dialog receipt | partial | partial | no | Generic `ReceiptStage` (`action-dialog.tsx:1043`) |

## Gaps

- **No two-season strip.** The engine publishes `persistenceDays` and `appliedYearIndex` (`input-plan.ts:723-739`), but the drawer reduces duration to a single bar (`crop-desk.tsx:554-563`); a 730-day investment reads like any other amendment.
- **No comparison that justifies the premium.** The catalogue is fully modelled (`input-plan.ts:862-928`) but not rendered, so a player cannot weigh `$98/acre` and two seasons against cheaper compost.
- **No price preview.** `costCentsPerAcre` is parsed (`input-plan.ts:735`) but absent from the apply surface; there is no acres input to multiply it (`action-fields.ts:347-356`).
- **No lease note.** Tenure is available from `parcelRows` (`land-plan.ts:143-164`) but never joined to the amendment decision; the stewardship question is invisible.
- **No expiry reminder or lapse choice.** Renew exists (`crop-desk.tsx:572-582`) but the "Let it lapse" copy says no lapse action is offered (`:584-587`); no Inbox countdown.
- **Uptake cap is display-only.** `amendmentSlots` (`input-plan.ts:657-714`) shows headroom but the form cannot warn or refuse before committing.
- **No "survived the year boundary" state.** Records carry year indices (`input-plan.ts:723`) but nothing marks the second-season segment.
- **Ids on the surface.** Amendment picker `${name} (${id})` (`entity-options.ts:301-324`) and drawer id fallback (`crop-desk.tsx:544`).
- **AI trace cannot reason about cost/payoff.** `decision-trace.ts:74` exposes only a tool group.

## Proposed UX

- **`Biochar` compare card (reuse `AmendmentDrawer` + a `<table>`):** show `$X/acre`, `Lasts N days - two seasons`, the effect rows from `amendmentProfileLine` (`crop-desk.tsx:463-478`) and a plain `The benefit stays with the field` line; a `Compare amendments` table with compost/biochar/biologicals price, duration and effects (`input-plan.ts:862-928`).
- **Two-season timeline:** render `Season 1` and `Season 2` segments from `durationDays` and `appliedYearIndex` (`input-plan.ts:723-739`) using the `Timeline` primitive (`game-ui.tsx:824`), with text labels `Season 1: 100%` and remaining days; mark the segment that survives the year boundary.
- **Apply flow (one shell):** `More tools` -> `Nutrients` -> `Apply soil amendment` in `ActionDialog` (`action-dialog.tsx:115`) with `Amendment` picker (`entity-options.ts:301-324`), a bounded acres stepper defaulted to the field, and a deal block: per-acre and total cost, effect rows, duration, slots after, cap status and lease note, all labelled `estimate`.
- **Lease note:** join `parcelRows(...).tenure` (`land-plan.ts:143-164`); when `tenure === 'leased'`, show `This field is leased. Soil improvements stay with the land.` with `Learn more` (glossary), as plain text not a warning colour.
- **Stacking meter:** reuse `N of M slots · uptake X of Y` (`crop-desk.tsx:515-524`); disable Apply with a written reason at the cap.
- **Expiry Inbox note:** 30-day countdown with `Renew` / `Let it lapse` via `inbox-card.tsx:36`; the second-season chip keeps showing remaining days.
- **Harvest:** use `season-recap.ts:503-538` to show a two-season water-holding trend and whether the effect appeared in a dry year.
- **Receipt:** acres, total cost, slots after, expiry day and the two-season strip via `ReceiptStage` (`action-dialog.tsx:1043`), with `Amend another field` beside `Done`.
- **Modes:** Guided Farm gets the compare card, suggestion and season strip; Manual gets the schema form (`schema-form.tsx`) and timeline; AI cockpit gets a trace group with product, cost, multi-season reasoning and slots (`decision-trace-panel.tsx`).

## Data and server needs

- Publish the full amendment catalogue and per-field profiles from the engine observation desk (`src/_elysia/app/src/sessions/observation.ts:5353-5370`); the UI already parses them (`input-plan.ts:716-932`).
- Publish `costCentsPerAcre` and a per-field `tenure` join so the lease note can be shown.
- Publish an expiry day per record for the 30-day Inbox countdown (`input-plan.ts:725-727`).
- Publish a slot-cap verdict in the action's availability so Apply can be disabled with a visible reason.
- Publish a dry-year / water-holding harvest attribution if the payoff line is to be evidence-based.
- Keep amendment state visible: only RNG-seed keys are redacted (`src/_elysia/app/src/sessions/observation.ts:255-278`).

## Accessibility

- Duration is days plus a season strip with text labels on each segment (`game-ui.tsx:824`), never colour alone.
- Costs show per acre and total with `$` units (`lib/format.ts`).
- The timeline is keyboard-readable and the comparison table has `<th scope>` headers (`components/ui/table.tsx`).
- Reduced motion keeps bars static per tick (`hooks/use-reduced-motion.ts`).
- The lease note is a sentence with a link, not a warning colour.
- At 360 px card, strip and meter stack in one column; acres stepper keeps 44 px targets.
- Axe clean with the dialog open; season segments are announced as text and the effect rows' text is their accessible name (`crop-desk.tsx:466-477`).

## Player mental model and learnability

- **Prerequisites:** the student has seen at least one amendment and knows amendments occupy slots (`input-plan.ts:657-714`).
- **Likely misconception:** biochar is just expensive compost. The comparison must show it lasts two seasons while compost is shorter, and that the benefit attaches to the field (`input-plan.ts:739`).
- **First success:** apply biochar and find the two-season timeline with remaining days persisting after a crop change.
- **Teaching order:** compare compost and biochar, read the season strip, apply, check the chip after the year boundary.
- **Safe practice:** the comparison table, where `$/acre` can be weighed against compost's profile without buying (`input-plan.ts:862-928`).

## Usability risks

- **Buying more than the cap allows** - prevention: meter shows slots and uptake before purchase (`crop-desk.tsx:515-524`); recovery: refusal shows the active list and next expiry.
- **Regretting the spend in season one** - prevention: a warning says the value is in the second season and the strip shows both; recovery: history keeps the two-season trend (`season-recap.ts:503-538`).
- **Improving leased land unknowingly** - prevention: neutral lease note from `parcelRows` tenure (`land-plan.ts:143-164`); recovery: the decision is made before applying.
- **Season strip read as guaranteed dollars** - prevention: strip is duration with remaining days, labelled `estimate`; recovery: history shows actual harvest evidence.
- **Slot figure read from stale state** - prevention: recompute slots when the dialog opens; recovery: refusal shows current active list and next expiry.

## Emotional experience and pacing

- **Before:** the tension of a large, slow purchase.
- **During:** deliberate commitment - acres, cost, slots, duration.
- **After:** patience rewarded across the dry spell and into the second season.
- **Peak and ending:** the second-season chip still showing remaining days is the ending; the dry-spell water holding is the quiet peak.
- **Feeling to remove:** the fear of buying an invisible, one-season benefit.

## Juice and feedback moments

- **Biochar applied** (level 2): the season strip fills its first segment and the chip appears; reduced motion: instant strip; sound: none.
- **Year boundary survived** (level 3): the chip keeps remaining days and the second segment lights; reduced motion: static segment highlight; sound: none.
- **Cap reached warning** (level 1): preview shows uptake flat at the cap; reduced motion: same; sound: none.

## Open questions

- Should the game model compensation for soil improvements on leased land, or only state them?
- Is a two-season strip clear enough, or is a dollar-per-season comparison needed?
- What harvest evidence would convince a student that biochar helped in a dry year (`season-recap.ts:503-538`)?

## Acceptance criteria

- [ ] A student can explain why biochar costs more than compost and why it might still be worth it.
- [ ] The two-season duration is visible before purchase and after application (`input-plan.ts:739`).
- [ ] The stacking cap is shown before the player commits (`crop-desk.tsx:515-524`).
- [ ] The effect persists across the year boundary and the chip still shows remaining days.
- [ ] An expiry reminder appears before it lapses.
- [ ] Rejections are specific and non-destructive.
- [ ] No raw tool name, JSON or amendment id appears; the lease note is plain text.
- [ ] Acres and cost are bounded, unit-labelled and defaulted; the season strip is duration, not a dollar guarantee.
- [ ] The preview shows acres, per-acre and total cost, duration, slots after, cap status and lease note together, and applying ends in a receipt (`action-dialog.tsx:1043`).
- [ ] The chip survives the year boundary with remaining days and the expiry reminder fires before lapse.
- [ ] At 360 px the dialog has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- The biochar profile, effect sizes, 730-day duration, stacking caps and nutrient effects are engine-owned.
- Whether biochar is a catalog SKU or an engine profile is a catalog decision.
- Lease compensation for soil improvements is not modelled; the UI only states that improvements attach to the field.
- Whether the duration persists through the year boundary is engine state (`input-plan.ts:723`).
