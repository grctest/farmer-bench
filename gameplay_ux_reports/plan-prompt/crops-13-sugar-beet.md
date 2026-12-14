# Sugar beets - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-13-sugar-beet.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - sugar beet plants, stresses, harvests and can be delivered through the generic Crop and Market desks, and the engine settles sucrose, tare, grade and value factor plus a clamp-condition decay, but the dashboard never shows sugar, tare or the value factor, has no clamp board or frost protection, no defoliation action, no machine-gate explanation and no next-season plow obligation.

## What the prompt asks for

- Teach the cooperative contract: one buyer, fixed terms, and a grade of sugar versus tare.
- Make the long 1,550 GDD season and late harvest legible.
- Show the clamp as a living store: 10-30 days with frost protection and falling quality.
- Make the crop-scoped `beet_defoliator_lifter` a real requirement and the next-season plow a real obligation.
- Explain the 0.75-1.2 value factor and why a high value factor may not lift cash if the coop price caps settlement.
- Provide a beet guide, contract card, defoliation scheduler, Field card, lift panel, clamp dashboard, delivery ticket, plow card and empty state.
- Keep Guided Farm patient and instructive, Manual exact, and the AI cockpit honest about delivery timing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the beet guide with coop terms, GDD and plow note | partial | partial | no | The Crop guide card shows name, category, maturity, seed rate and stand life only (`crop-desk.tsx:864-913`, `crop-plan.ts:257-285`); the 1,550 GDD long season is in `crops/sugar_beet.json:7` but not explained. |
| Coop contract gate before planting | partial | partial | no | Cooperative terms are generic (`coop_contract`, `markets.json:43-63`) and delivery is a community tool (`schedule_delivery`, `community.ts:600-650`), but the Plant button is offered without a contract (`crop-desk.tsx:186-251`) and no gate card exists. |
| Plant in the Mar 25 - Apr 30 window | partial | partial | no | `plant` is a generic form (`action-catalog.ts:44-52`); the Guided season preview lists field, acres, stage, soil temp and water, never the crop window (`crop-season-wizard.tsx:34-82`, `season-plan.ts:30-109`). |
| Defoliate with a sugar trade-off | no | no | no | There is no defoliate action in `action-catalog.ts`; harvest is one generic verb (`action-catalog.ts:135-143`). |
| Lift with the crop-scoped lifter | partial | partial | no | `beet_defoliator_lifter` is scoped to sugar beet (`equipment.json:891-917`) and enforced in the scheduler (`machine-capability.ts:807-822`), but the equipment desk never explains the scope and the harvest form has no gate text. |
| Clamp with frost protection and quality trend | partial | partial | no | The lot passport shows holding temp, RH and days (`lot-quality.ts:411-433`) from `protocol.ts:848-853`, and root guidance names clamp curing (`lot-quality.ts:736`), but there is no frost-protection action, no sugar/tare trend and no deliver-now recommendation. |
| Delivery ticket with sugar, tare and value factor | partial | partial | no | Delivery can be scheduled through the coop path (`community.ts:600-650`), but the engine's sugar/tare/value factor (`crop-quality.ts:253-347`) are not in `StorageLotView` (`protocol.ts:838-858`) or `ContractTermsView` (`protocol.ts:779-788`), so the ticket shows no beet quality. |
| Next-season plow obligation | partial | partial | no | The engine records the beet plow duty and raises a high-severity alert (`field-history.ts:801-816`, `observe-alerts.ts:1109-1126`), but there is no dedicated plow card or autumn-plan task. |
| Empty state and season review | no | no | no | The catalog empty text is generic (`crop-desk.tsx:845-848`); the recap is money, score and decision counts (`season-recap.ts:295-304`). |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- The "one buyer" premise is contradicted by the catalog: sugar beet is listed at the spot elevator as well as the cooperative (`markets.json:20-32,43-63`), so the guide must either explain the coop as the premium contract or the outlet list must narrow.
- The load's pay is invisible: sugar %, tare %, value factor and grade are settled in `crop-quality.ts:253-347` but never projected, so a student sees a cash number with no explanation.
- The value-factor cap cannot be taught: no ticket line shows sugar × tare × factor beside the coop price, so "high factor, same check" is unexplainable (`crop-quality.ts:297-318`).
- No clamp dashboard: `clampCondition` and its warm/wet/frozen loss multipliers exist in the engine (`crop-quality.ts:266-270,1444-1446,2506-2526`) but not in the wire contract (`protocol.ts:838-858`).
- Frost protection is not an action or a costed choice; frost damage can only be discovered after delivery.
- No defoliation step or sugar-build trade-off, so the timing lesson is absent from the verb set.
- The lifter gate is silent until refusal; nothing in the equipment desk names the beet machine or offers a hire option.
- No plow card: the duty exists only as an alert line (`observe-alerts.ts:1109-1126`), with no scheduled task or escalation in the autumn plan.
- The coop delivery capacity is summed as bushels for every lot (`community.ts:625-650`), even though beet lots settle in tonnes (`crops/sugar_beet.json:59-67`), so the delivery screen's units are not trustworthy.

## Proposed UX

- **Sugar-beet guide:** a coop-only hero card ("One buyer, one contract"), a long-season strip with the 1,550 GDD and late-harvest note, a clamp profile card and a plow obligation note.
- **Contract card:** fixed terms, volume and delivery window, with a gate that explains a beet planting needs a coop buyer and links to the Market desk.
- **Defoliation scheduler:** a date picker with the sugar-build trade-off, machine or hire choice and a frost-risk overlay, previewed before commitment.
- **Field card:** stage timeline (planted → emergence → vegetative → root bulking → mature), water/nitrogen stress, sugar estimate, tare estimate and frost risk.
- **Lift panel:** expected tonnes, root breakage, tare, and a scope check that names the defoliator-lifter or a hire option.
- **Clamp dashboard:** days held, temperature and cover, frost-protection status and cost, projected sugar and tare change, and a deliver-now recommendation with the dollar stake.
- **Delivery ticket:** sugar %, tare %, value factor, grade US No.1/No.2/sample and the settled check, with a "why this value factor" expander that shows the cap.
- **Plow card:** the next-season plow as a scheduled autumn obligation that escalates before planting.
- **Empty state:** "No sugar beets yet - a coop season" with a plant link.
- Primary flow: plan board → coop contract → plant → summer stress → defoliation date → lift with the beet lifter → clamp dashboard → deliver → ticket.

## Data and server needs

- Extend `StorageLotView` (`protocol.ts:838-858`) with `sugarContentPct`, `tarePct`, `valueFactor`, `grade` and `clampCondition`; the engine already keeps them (`crop-quality.ts:253-347,2506-2526`).
- Extend `ContractTermsView` (`protocol.ts:779-788`) with the coop volume, delivery window, fixed price and any settlement cap.
- Project clamp alerts and the sugar/tare trend into the storage desk instead of leaving them engine-only (`crop-quality.ts:1444-1446,1540-1570`).
- Add a defoliate action and a frost-protection storage action, or fold them into `manage_storage`; neither exists in `action-catalog.ts`.
- Expose the lifter crop scope on the equipment desk projection (`protocol.ts:994-1009`) so a refusal can name the machine and a hire option.
- Surface the existing plow duty (`field-history.ts:801-816`) as a scheduled autumn task instead of a single alert (`observe-alerts.ts:1109-1126`).
- Fix the coop delivery capacity unit: it sums `item.quantity` as bushels (`community.ts:625-650`) while beet lots are tonnes (`crops/sugar_beet.json:59-67`).

## Accessibility

- Sugar and tare are shown with units and explained in plain language, never colour alone.
- The clamp countdown is text plus bar, with the frost status written out.
- Machine gates explain themselves in plain language, with a focusable reason and a hire button.
- Charts have table alternatives and respect reduced motion; the delivery ticket keeps exact numbers when motion is off.
- The date picker and dialogs keep a keyboard path, inline validation and preserved input on error.

## Player mental model and learnability

- **Prerequisites:** the student has completed a contract crop and a storage lesson, and can read a delivery ticket.
- **Likely misconception:** a high value factor means a high check. The delivery ticket must show the value factor beside the coop price cap.
- **First success:** plant under the coop contract, defoliate on time, lift with the beet lifter, clamp with frost cover, and deliver a clean ticket with sugar and tare explained.
- **Teaching order:** one buyer and fixed terms, the long 1,550 GDD season, defoliation timing, lifting and tare, clamp life and frost, the value factor and settlement, then the next-season plow.
- **Safe practice:** the defoliation scheduler previews the sugar trade-off and the clamp dashboard projects sugar and tare before delivery.

## Usability risks

- **Defoliating on the wrong date** - prevention: the scheduler shows the sugar-build trade-off and frost overlay before commitment; recovery: the clamp projection shows what the choice cost.
- **Frost in the clamp** - prevention: frost protection is a visible, costed choice; recovery: the dashboard shows damage and offers a salvage delivery with the discounted ticket.
- **Assuming a high value factor lifts cash** - prevention: the ticket's "why this value factor" expander shows the cap; recovery: the settlement line shows the capped price honestly.
- **Booking the wrong lifter** - prevention: the lift panel checks for `beet_defoliator_lifter`; recovery: the order is refused with the correct machine and a hire option.

## Emotional experience and pacing

- **Before:** the seriousness of a coop season - one buyer, one long commitment.
- **During:** patient summer work, then a compressed, frost-aware harvest and clamp watch.
- **After:** a clean delivery ticket, or a clear account of sugar lost in the clamp.
- **Peak and ending:** the first lift into the clamp is the peak; the delivery ticket with sugar, tare and value factor is the ending. Remove the sense that the coop is an adversary.

## Juice and feedback moments

- **Defoliation committed** (level 1): the sugar-build curve settles on the chosen date; reduced motion: the date and estimate; sound: none.
- **Delivery ticket** (level 3, milestone): sugar %, tare % and value factor count up to the settled check; reduced motion: final numbers highlighted; sound: opt-in paper tear.
- **Clamp frost watch** (level 2): the cover status flips to protected and the temperature line steadies; reduced motion: static status; sound: none.

## Open questions

- Is one buyer understandable as a cooperative rather than as a monopoly?
- Does the value-factor cap feel fair when a student sees it for the first time?
- How many clamp days are enough to teach quality decline without making delivery a panic?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands before planting that sugar beets are sold only through the cooperative.
- [ ] Sugar and tare are visible and explained before delivery.
- [ ] The clamp shows holding days, frost protection and quality decline.
- [ ] The value factor is explained on the delivery ticket.
- [ ] The crop-scoped lifter is enforced with a clear reason and a hire option.
- [ ] The next-season plow is a real obligation.

## Core dependencies (out of scope)

- The sugar/tare quality model and clamp storability.
- Cooperative contract settlement and the value-factor cap.
- Crop-scoped machine enforcement.
- The mandatory next-season plow rule.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - The "one buyer" premise is contradicted by the catalog: sugar beet is listed at the spot elevator as well as the cooperative (`markets.json:20-32,43-63`), so the guide must either explain the coop as the premium contract or the outlet list must narrow. - still open
  - The load's pay is invisible: sugar %, tare %, value factor and grade are settled in `crop-quality.ts:253-347` but never projected, so a student sees a cash number with no explanation. - still open
  - The value-factor cap cannot be taught: no ticket line shows sugar × tare × factor beside the coop price, so "high factor, same check" is unexplainable (`crop-quality.ts:297-318`). - still open
  - No clamp dashboard: `clampCondition` and its warm/wet/frozen loss multipliers exist in the engine (`crop-quality.ts:266-270,1444-1446,2506-2526`) but not in the wire contract (`protocol.ts:838-858`). - still open
  - Frost protection is not an action or a costed choice; frost damage can only be discovered after delivery. - still open
  - No defoliation step or sugar-build trade-off, so the timing lesson is absent from the verb set. - still open
  - The lifter gate is silent until refusal; nothing in the equipment desk names the beet machine or offers a hire option. - still open
  - No plow card: the duty exists only as an alert line (`observe-alerts.ts:1109-1126`), with no scheduled task or escalation in the autumn plan. - still open
  - The coop delivery capacity is summed as bushels for every lot (`community.ts:625-650`), even though beet lots settle in tonnes (`crops/sugar_beet.json:59-67`), so the delivery screen's units are not trustworthy. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
