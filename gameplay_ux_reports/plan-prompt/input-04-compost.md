# Compost - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-04-compost.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Crop desk's `Amendments` drawer already shows active records with a duration bar, slot and uptake-cap use, and a per-field product comparison with price per acre, duration and a best-for phrase, and `Apply soil amendment` works with a dry-run preview; but the application is whole-field only, there is no slots-after or cash-versus-inventory preview, no expiry notice or `expiring` chip, no amendment-specific receipt, and "compost" is split across two unrelated surfaces: a paid amendment SKU and the manure windrow pile.

## What the prompt asks for

- Present compost as a soil amendment with a clear profile: what it gives, how long it lasts and what it costs.
- Let the player buy it, apply it, and then see it as an active effect on the field, not a one-off receipt.
- Show the slow-release nature: benefits accrue over the season rather than on the application day.
- Keep stacking honest: the field shows how many amendments are active and how much headroom remains.
- Connect the amendment to the harvest and to the field's long-term quality.
- Guided Farm: an `Amendments` section in the field drawer, a `Compost` card in Shop > Inputs, a `Build organic matter` suggestion before cover crops or planting and an active-amendment chip on the field card.
- Manual: `More tools` -> `Nutrients` -> `Apply soil amendment`, an amendment picker with profile and duration, and a field amendment list.
- AI cockpit: a soil-amendment timeline with product, cost, effect and remaining days.
- A bounded acres stepper defaulted to the whole field with a `$42/acre` readout, and a field picker showing active amendments and slots left.
- An amendment card with name, source line, three effect rows, `Lasts 365 days`, `$42/acre` and `Apply`.
- An active list with a duration bar, `Day 20 of 365`, effect summary and an `Expires before next planting` chip; a stacking meter (`3 of 6 slots - uptake factor 1.06 of 1.20`); a comparison drawer; history; an empty state.
- Before/after feedback, an Inbox note 14 days before expiry with `Renew` / `Let it lapse`, and a harvest comparison with the field's own history.
- An in-dialog receipt and the full preview (acres, cost, effect rows, duration, slots after, cap status) before commitment, with effect sizes labelled estimates.
- Tutorials, later layers (multi-field plan, rotation, `Soil builder` badge), specific failures, crew/automation and the AI's amendment choice with the slots it expected.
- Accessibility: text effect rows, per-acre and total prices with units, a real comparison table, static duration bars, colour-blind-safe chips, 360 px stacking, clean axe and the duration bar announced as `Day N of 365`.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy compost | yes | yes | no | Shop Inputs tab includes `soil_amendment` products (`shop-dialog.tsx:81-100`); `order-input` shows price, stock, cost and cash after (`action-summary.ts:75-195`) |
| Apply compost | yes | yes | partial | `Apply soil amendment` with `amendmentId` (field target) (`action-catalog.ts:344-352`); engine `apply_soil_amendment` charges or consumes inventory (`soil-amendments.ts:220-330`, `41-80`); `apply_soil_amendment` is grouped under crops in the trace (`decision-trace.ts:72`) |
| Profile: what it gives, duration, cost | yes | yes | no | Comparison table with uptake, water, N, lasts, $/ac and best-for (`crop-desk.tsx:596-691`); profiles from the engine (`observe-alerts.ts:3711-3719`; `input-plan.ts:742-930`) |
| Active effect on the field | yes | yes | no | Records with effect line, progress and remaining days (`crop-desk.tsx:534-590`); a crop row chip counts active amendments (`crop-plan.ts:353-359`) |
| Slow release visible | partial | partial | no | Duration bar `Day X of Y · Z left` (`crop-desk.tsx:551-562`); no season accrual view and no effect-per-day line |
| Stacking meter with cap | yes | yes | no | `X of Y slots · uptake F of C` plus water and N badges (`crop-desk.tsx:511-533`); caps from the engine (`soil-amendments.ts:71-74`; `observe-alerts.ts:3700-3708`) |
| Acres bounded and defaulted | no | no | no | The engine prices the whole field (`field.acres * catalogPrice`, `soil-amendments.ts:276-278`) and has no acres argument; the form has no acres stepper (`soil-amendments.ts:33-39`) |
| Slots after applying in the preview | no | no | no | The drawer shows current slots only (`crop-desk.tsx:513-523`); the action dialog has no amendment-specific deal block (`action-summary.ts:470-487`) |
| Cash vs inventory before commit | no | no | no | The engine consumes `acre` inventory if present, else charges cash, plus a stacking penalty (`soil-amendments.ts:276-299`); the dialog shows no cash or inventory line |
| Over-application penalty preview | no | no | no | Penalty is only narrated after the fact (`crop-desk.tsx:563-569`; `observe-alerts.ts:3692-3697`) |
| Expiry notice with actions | no | no | no | No `expiring` chip and no Inbox note; the drawer says "no lapse action is offered" (`crop-desk.tsx:582-585`) |
| Renew prefill | partial | partial | no | `Renew` opens the amend action with field and amendment id (`crop-desk.tsx:571-581`, `501-504`); the exact inventory lot is not selectable though the engine accepts one (`soil-amendments.ts:229`, `279-289`) |
| Harvest comparison with own history | partial | partial | no | Season recap amendment row joins the field's average yield over recent seasons and labels the share of change `not published` (`season-recap.ts:465-511`); no side-by-side harvest card |
| Out-of-window refusal | partial | partial | no | Engine refuses `OUT_OF_WINDOW` in flowering/grain-fill/mature (`soil-amendments.ts:102-111`, `235-237`); the copy exists (`language.ts:216`); the dialog does not warn before Review |
| Empty state | partial | partial | no | Drawer says `Not published - no field reports an amendment profile` (`crop-desk.tsx:491-499`); no `No amendments on this field yet` with a compare button |
| In-dialog receipt | partial | partial | no | Generic receipt (`action-dialog.tsx:883-981`); no acres, cost, slots after or expiry date |
| AI choice with slots and reason | no | no | partial | Trace groups calls by domain (`decision-trace.ts:173-248`); timeline is log text (`AIScreen.tsx:235-289`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- **Whole-field only.** `applySoilAmendment` scales cost and inventory by `field.acres` (`soil-amendments.ts:276-284`) and the tool exposes no `acres`; the prompt's acres stepper cannot be honest until the engine accepts a partial field.
- **Two composts.** The amendments drawer's `Finished compost` is a paid SKU (`soil-amendments.ts:28-37`), while the Manure desk's `Compost` tab manages windrows and its `Apply compost` opens `manage_manure` with `action: apply` (`manure-desk.tsx:469-620`, `589-606`); nothing explains how a windrow relates to the SKU or which one credits the field nutrient card.
- **No preview of the decision.** The dialog does not show slots after, uptake factor after, the cap, cash versus inventory, or the penalty (`action-summary.ts:470-487`; `action-dialog.tsx:457-539`).
- **The cap is only discovered by refusal.** `RECORD_CAP_EXCEEDED` is explained generically (`language.ts:56`) but the drawer's `6 of 6` state offers no active list and next-expiry date before the attempt.
- **Expiry is a silent disappearance.** Records show active/expired (`crop-desk.tsx:544-546`) and remaining days, but no date chip appears 14 days out and no Inbox note offers `Renew` / `Let it lapse` (`journal-panel.tsx:368-478` has an inbox but no amendment notice).
- **The comparison table repeats per field.** The full 7-column product table renders inside every field block (`crop-desk.tsx:596-691`), so six fields produce six identical tables - a hierarchy problem, not a data problem.
- **Effect rows are unlabelled fractions.** `+8% water`, `18 kg/ha N`, `+4% uptake` (`crop-desk.tsx:461-476`) have no one-line gloss and no `estimate` label, although `bestFor` is generated from maxima only (`input-plan.ts:756-793`).
- **The product picker is not inventory-aware for amendments.** Options come from every `soil_amendment` product (`entity-options.ts:299-322`), while the engine consumes `acre`-unit lots or cash; a player cannot see which path will be taken.
- **No suggestion.** `suggestions.ts` has no `Build organic matter` rule (`suggestions.ts:100-451`).
- **AI cockpit cannot show the choice.** Trace rows carry the tool name only (`decision-trace.ts:72`, `192-217`).

## Proposed UX

- **`Amendments` card per field (Crop desk):** compact active rows (`Finished compost · Day 20 of 365 · uptake +4% · water +8% · N 18 kg/ha`) with an `expiring day 385` chip when within 14 days; a stacking line `3 of 6 slots - uptake 1.06 of 1.20 (more amendments stop helping past the cap)`; and one `Compare amendments` button.
- **One comparison drawer (not per field):** a real table with product, uptake, water, N credit, lasts, $/acre, slots used (1 each) and a plain `Best for` phrase; a selected product expands to its three effect rows with one-line glosses and an `estimate from the catalog profile` label.
- **Apply flow:** field picker showing active amendments and slots left -> product -> confirm block with `acres (whole field 40 ac)`, `$42/ac -> $1,680`, `slots 3 -> 4 of 6`, `uptake 1.06 -> 1.10 of 1.20`, `cash $12,400 -> $10,720` or `uses 40 acre-units from inventory`, `expires day 385`, and an out-of-window warning when the crop is flowering, filling or mature.
- **Receipt:** field, amendment, acres, cost, slots after, expiry date, and `Amend another field` / `Done`.
- **Expiry notice:** an Inbox entry `Compost on Field 2 expires in 14 days` with `Renew` (prefilled) and `Let it lapse` (records the lapse).
- **Empty states:** `No amendments on this field yet` with `Compare amendments`; `No compost in the shed` with `Buy`.
- **Manure desk bridge:** a line in the Compost tab that says finished windrow compost is applied through `manage_manure` and credits the field nutrient card, while the amendment drawer's `Finished compost` is a purchased SKU - so a student knows which is which.
- **AI cockpit:** an `Amendments` group listing each apply call, field, product, slots used and cost, with the expected uptake factor and a `why` column when a reason exists.

## Data and server needs

- Add `acres` to `apply_soil_amendment` (engine change) if partial-field application is wanted (`soil-amendments.ts:33-39`, `276-284`).
- Publish per-record `expiresYearIndex` / `expiresDay` and `daysUntilExpiry` (derivable from `appliedDay + durationDays`, `soil-amendments.ts:301-317`) plus a per-field `nextExpiry` for the cap refusal.
- Publish `slotsUsedAfter`, `uptakeFactorAfter`, `penaltyCents` and `cashRequiredCents` in the amendment preview (`soil-amendments.ts:263-299`).
- Expose `lotId` for amendment inventory so a player can pick which `acre` lot is consumed (`soil-amendments.ts:229`, `279-289`).
- Generate an Inbox notice at 14 days before expiry with action refs for renew and lapse.
- Project the amendment catalog once at the desk level, not per field (`observe-alerts.ts:3711-3719`; `input-plan.ts:800-930`).
- Add an amendment summary to the deal block keyed by `action.id === 'amend'` and to the receipt details (`action-summary.ts:470-487`; `action-dialog.tsx:902-934`).
- Label the catalog effect sizes as estimates, or publish a `basis` field beside each profile (`soil-amendments.ts:27` says "provisional efficacy bands").

## Accessibility

- Effect rows are text summaries, not icons alone; duration is days plus a bar announced as `Day N of 365` (`crop-desk.tsx:552-557`).
- Prices show per acre and total with `$` and `ac` units.
- The comparison drawer is a real table with headers and keyboard navigation (`crop-desk.tsx:596-690`).
- Reduced motion keeps duration bars static per tick.
- Chips for `active`, `expiring` and `expired` use text as well as colour.
- At 360 px the amendment card, stacking meter and comparison table stack in one column with no horizontal overflow, and the acres stepper (when it exists) keeps 44 px targets.
- Axe clean with the amendment dialog open; each effect row's text is its accessible name.

## Player mental model and learnability

- **Prerequisites:** the student knows soil can be amended and that organic matter helps water holding and slow-release nutrients (`glossary.ts:594-598`).
- **Likely misconception:** compost is a one-day fertilizer hit. The card must show the three effect rows, the 365-day duration and benefit accruing over the season.
- **First success:** apply compost to one field and find the active chip with its duration bar the same day.
- **Teaching order:** compare amendments, apply compost, find the active effect, read the expiry notice, renew or lapse.
- **Safe practice:** comparing several amendments in the drawer before spending anything.

## Usability risks

- **Ignoring the stacking cap** - prevention: the stacking meter shows slots used and the uptake factor against 1.20 before applying; recovery: the refusal shows the active list and the next expiry date.
- **Forgetting an amendment expires** - prevention: an Inbox note 14 days before expiry with `Renew` and `Let it lapse`; recovery: the active list keeps the expiry date visible.
- **Expecting an instant yield jump** - prevention: the effect rows describe slow nitrogen and water holding, not a one-day boost; recovery: the season report compares the field with its own history.
- **The stacking uplift read as linear** - prevention: `1.06 of 1.20` with the cap marked and a sentence that more amendments stop helping past the cap; recovery: the refusal names which amendment to let lapse first.
- **An expiring amendment silently vanishing** - prevention: an `expiring` chip with the date stays visible 14 days out; recovery: the Inbox note offers `Renew` or `Let it lapse` and history keeps the lapse.
- **Cash charged when the player expected inventory to be used** - prevention: the confirm block names the source (`from inventory 40 acre-units` or `cash $1,680`); recovery: the receipt repeats which moved.
- **Confusing the windrow compost with the SKU** - prevention: one sentence on each surface names its path; recovery: the receipt names the tool that credited the field.

## Emotional experience and pacing

- **Before:** a tired field and a wish to build rather than dose.
- **During:** considered comparison of price, duration and effect.
- **After:** quiet satisfaction as the duration bar and effect readings persist through the season.
- **Peak and ending:** the harvest comparison with the field's own history is the ending; renewal day is a small peak.

## Juice and feedback moments

- **Compost applied** (level 2): the active chip appears and the duration bar begins at `Day 0 of 365`; reduced motion: instant chip; sound: none.
- **Stacking meter update** (level 1): the slots and uptake numbers change with the cap marked; reduced motion: same; sound: none.
- **Expiry notice** (level 1): an Inbox note with the two actions; reduced motion: same; sound: none.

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
- [ ] No raw tool name, JSON or amendment id appears on the compost surface; amendments are compared and chosen by name and profile.
- [ ] Acres and cost are bounded, unit-labelled (`ac`, `$`) and defaulted to the whole field, and effect sizes are labelled estimates.
- [ ] The preview shows acres, cost, effect rows, duration, slots after and the cap status together, and applying ends in a receipt.
- [ ] An expiring amendment shows an `expiring` chip with its date before it lapses; a test names that behaviour.
- [ ] At 360 px the dialog has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- The amendment profiles, effect sizes, duration, stacking caps and nutrient-credit maths are engine-owned (`soil-amendments.ts:28-74`; `crop-nutrients.ts:44-56`).
- Whether compost is a catalog SKU or an engine profile is a catalog decision; the UI must not promise a purchasable item that does not exist (`soil-amendments.ts:81-100`).
- The 365-day duration and its persistence across the year boundary are engine state (`soil-amendments.ts:301-317`).
- Partial-field amendment application and an inventory-lot choice need engine/tool changes (`soil-amendments.ts:33-39`, `229`).
