# Sugar beets - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-13-sugar-beet.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The coop delivery path and clamp language exist: there is a `deliver_to_coop` action with required lot and quantity (`src/_astro/src/game/action-catalog.ts:1185-1189`; `src/_astro/src/game/action-fields.ts:421`), a "Protect a clamp" option (`:195`), a clamp-condition field on storage lots (`src/_astro/src/components/game/storage-desk.tsx:264,291`), a plain-language clamp-days validation message (`src/_astro/src/game/language.ts:680`) and root guidance that says "Cure sugar beet in clamps or a ventilated shed with forced-air cooling for 10-30 days, protected from frost" (`src/_astro/src/game/lot-quality.ts:866-873`). But the identity of the crop is missing on the surface: there is no cooperative-contract hero, no 1,550 GDD long-season strip, no defoliation scheduler, no value-factor/tare/sugar ticket, no crop-scoped lifter gate and no next-season plow obligation. The value-factor cap — the defining economic lesson — is not published anywhere in the frontend.

## What the prompt asks for

- Teach the cooperative contract: one buyer, fixed terms, grade is sugar versus tare.
- Make the 1,550 GDD long season and late harvest legible.
- Show the clamp as a living store: 10-30 days, frost protection, quality falling.
- Make the beet defoliator-lifter a real requirement and the next-season plow a real obligation.
- Explain the 0.75-1.2 value factor and why a high factor may not lift cash under the coop cap.
- Guided Farm: plan board, defoliation schedule, frost alert, clamp dashboard, coop delivery screen.
- Manual: guide, machine picker, clamp panel, field drawer, plant/irrigate/weed/defoliate/lift/clamp/deliver actions.
- AI cockpit: job card with sugar/tare estimates, clamp life and delivery timing.
- Coop sign action with volume bounded to expected tonnes and a delivery-window picker.
- Lifter picker with incompatible machines grouped and explained plus a hire option.
- Defoliation date picker bounded to the harvest window with a frost overlay and sugar-build trade-off.
- Accessibility: text-plus-bar clamp countdown, named value factor, table alternatives, 360 px, 44 px, axe-clean.

## Current UX support

Legend: yes = surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sugar-beet guide with coop / 1,550 GDD / clamp / plow notes | no | no | no | Crop guide is generic (`crop-desk.tsx:1690-1744`); no crop-specific card |
| Coop contract as one buyer with fixed terms | partial | partial | no | Coop delivery action exists (`action-catalog.ts:1185-1189`); contract book lists contracts with price, delivery and shortfall (`contract-book.tsx:131-229`) but no fixed coop terms |
| Volume bounded to expected tonnes | no | no | no | `coop-deliver` requires lot/quantity (`action-fields.ts:421`); no bound to field tonnes |
| Defoliation scheduler with frost overlay | no | no | no | No defoliate action or date picker on the crop surface; work-window utility mentions clamp, not defoliation (`work-window.ts:3`) |
| Crop-scoped lifter gate with hire option | no | no | no | Machine options are name/id pairs (`entity-options.ts:171-200`); generic scope refusal (`language.ts:524`) |
| Root bulking / sugar / tare field card | no | no | no | Field risk chips cover moisture, pest and weed (`crop-plan.ts:194-260`); no sugar or tare |
| Clamp guidance and frost protection | partial | partial | no | Root guidance names clamp storage 10-30 days, frost protection (`lot-quality.ts:866-873`); clamp condition shown in storage hints (`storage-desk.tsx:264,291`) |
| Clamp-days validation | partial | partial | no | Plain-language clamp band message (`language.ts:680`) |
| Value factor and coop cap | no | no | no | No `value factor`, `sugar` or `tare` field is read by the frontend; sale estimate is grade/moisture/dockage only (`sale-estimate.ts:28-44`) |
| Delivery ticket with grade and net | partial | partial | no | Lot-quality ticket lists grade, moisture, dockage, base/net quote (`lot-quality.ts:39-218`); no sugar/tare lines |
| Next-season plow obligation | no | no | no | No standing-obligation surface |
| AI job card with delivery timing | no | no | no | Generic job list/log/timeline (`AIScreen.tsx:62-90`, `:243-297`) |

## Gaps

- **The coop identity is invisible.** The only coop surface is a delivery action (`action-catalog.ts:1185-1189`) and a capital-call concept in finance (`finance-plan.ts:634-661`); no "one buyer, fixed terms" card.
- **No sugar/tare/value factor.** The frontend never reads sugar or tare; the sale estimate is built from base price, grade rate, standing, moisture and dockage (`sale-estimate.ts:28-44`). The cap that defines the lesson cannot be shown.
- **No defoliation scheduler.** No date picker, frost overlay or sugar-build trade-off exists.
- **The lifter gate is a late refusal.** No incompatible-machine list or hire button; `language.ts:524` fires only after submission.
- **Clamp is a string field** (`storage-desk.tsx:264,291`), not a dashboard with days, cover, frost status and quality decline.
- **No next-season plow obligation.**

## Proposed UX

- **Sugar-beet guide.** "One buyer, one contract" hero card; 1,550 GDD long-season strip; clamp profile; plow obligation note. Use the existing root clamp guidance (`lot-quality.ts:866-873`) as the clamp text.
- **Coop contract card.** Fixed terms, volume bounded to expected tonnes and a delivery-window picker. Reuse the **contract book** (`contract-book.tsx:131-229`) and the coop-deliver action (`action-catalog.ts:1185-1189`) with the gate explained before planting.
- **Field card.** Stage timeline (planted → emergence → vegetative → root bulking → mature), water/N stress, sugar estimate, tare estimate and frost risk; missing values read "not published".
- **Defoliation scheduler.** Date picker bounded to the harvest window with a frost overlay, machine/hire choice and a live sugar-build trade-off and expected lift date; reuse the "Protect a clamp" action option (`action-fields.ts:195`).
- **Lift panel.** Expected tonnes, root breakage, tare and a machine-scope list: incompatible lifters focusable with reasons, hire button visible; the refusal copy (`language.ts:524`) stays as the fallback.
- **Clamp dashboard.** Days held, temperature, cover on/off with cost, frost-protection status, projected sugar and tare change, "deliver now" recommendation; countdown is text plus bar. Reuse the storage lot fields (`lot-quality.ts:378-405`).
- **Delivery ticket.** Sugar %, tare %, value factor, grade, settled check and a "why this value factor" expander; expected check marked an **estimate** until settled. Show the coop cap beside the factor so a high factor is not read as a higher cheque (`sale-estimate.ts:28-44` supplies the estimate pattern). Receipt stays in the dialog (`action-dialog.tsx:1043-1082`).
- **Next-season plow card.** Standing obligation in the autumn plan. Reuse **Records/Crop guide**, **farm map**, **field card**, **action dialog**, **equipment desk**, **storage desk**, **contract book**, **market desk**, **suggestions** and the **AI cockpit**; no new desk.

## Data and server needs

- Publish sugar %, tare % and value factor on saleable lots, and publish the coop price cap; none is read by the frontend today (`sale-estimate.ts:28-44`, `lot-quality.ts:39-218`).
- Publish the coop contract's fixed terms and a bounded expected-tonnes figure for the sign action.
- Publish defoliation window, frost overlay and machine scope (crop compatibility) on machine records.
- Publish clamp days, cover cost, frost-protection status and projected sugar/tare trend on storage lots.
- Publish the next-season plow obligation.
- Redaction: missing sugar/tare samples read "not published" and hold delivery, never zero.

## Accessibility

- Sugar and tare carry units and plain-language explanations; clamp countdown is text plus bar.
- The delivery ticket's sugar, tare and value factor are announced as one sentence with units; "why this value factor" is keyboard reachable and returns focus on close (`action-dialog.tsx:264`).
- Machine gates explain themselves in words; charts have table alternatives and respect reduced motion.
- At 360 px clamp dashboard and ticket stack as labelled rows with no horizontal overflow, lifter targets 44 px, axe clean.

## Player mental model and learnability

- **Prerequisites:** completed a contract crop and a storage lesson; can read a delivery ticket.
- **Likely misconception:** a high value factor means a high cheque. The ticket shows the factor beside the coop cap.
- **First success:** plant under coop contract, defoliate on time, lift with the beet lifter, clamp with frost cover, deliver a clean explained ticket.
- **Teaching order:** one buyer and fixed terms, 1,550 GDD season, defoliation, lifting and tare, clamp life and frost, value factor and settlement, plow.
- **Safe practice:** the scheduler previews the sugar trade-off; the clamp dashboard projects sugar and tare before delivery.

## Usability risks

- **Defoliating on the wrong date** - prevention: scheduler shows trade-off and frost overlay; recovery: clamp projection shows the cost.
- **Frost in the clamp** - prevention: cover is a visible costed choice; recovery: damage and salvage delivery shown.
- **High value factor read as payout** - prevention: factor beside the coop cap and "estimate" tag; recovery: settlement shows the capped price with the expander.
- **Booking the wrong lifter** - prevention: lift panel lists scoped machines with reasons and hire; recovery: refusal names the right machine.
- **Missing sugar or tare sample read as zero** - prevention: "not published" holds delivery; recovery: explain how to sample and what it costs.

## Emotional experience and pacing

- **Before:** seriousness of a coop season — one buyer, one long commitment.
- **During:** patient summer work, then a compressed frost-aware harvest and clamp watch.
- **After:** a clean ticket, or a clear account of sugar lost in the clamp.
- **Peak and ending:** first lift into the clamp is the peak; the ticket with sugar, tare and factor is the ending. Remove the adversary feeling.

## Juice and feedback moments

- **Defoliation committed** (level 1): sugar curve settles on the chosen date; reduced motion: date and estimate; sound: none.
- **Delivery ticket** (level 3): sugar, tare and factor count up to the settled check; reduced motion: final numbers; sound: opt-in paper tear.
- **Clamp frost watch** (level 2): cover flips to protected; reduced motion: static status; sound: none. Policy from `juice.ts:4-34`.

## Open questions

- Is one buyer understandable as a cooperative rather than a monopoly?
- Does the value-factor cap feel fair on first sight?
- How many clamp days teach decline without making delivery a panic?

## Acceptance criteria

- [ ] Before planting, the player understands beets are sold only through the coop.
- [ ] Sugar and tare are visible and explained before delivery.
- [ ] The clamp shows days, frost protection and quality decline.
- [ ] The value factor is explained on the ticket beside the cap.
- [ ] The crop-scoped lifter is enforced with a reason and hire option.
- [ ] The next-season plow is a real obligation.
- [ ] Every irreversible action has a preview and confirmation.
- [ ] No raw tool name, JSON or machine id appears on a player surface.
- [ ] Contract volume is bounded to expected tonnes; sugar, tare and factor are unit-labelled; check is an estimate until settled.
- [ ] Delivery shows days in clamp and sugar/tare now and projected beside the choice, and ends in a receipt.
- [ ] Missing sample reads "not published" and holds delivery; dashboard and ticket fit 360 px with 44 px targets.

## Core dependencies (out of scope)

- Sugar/tare quality model and clamp storability.
- Cooperative settlement and the value-factor cap.
- Crop-scoped machine enforcement and the mandatory next-season plow rule.
- Publishing sugar, tare, value factor and the coop cap to the information projection.
