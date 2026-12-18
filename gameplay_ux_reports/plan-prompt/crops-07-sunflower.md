# Sunflowers - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/crops-07-sunflower.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - sunflowers plant, grow, store and sell in pounds; the engine applies a stricter oilseed heating gate, settles shared Sclerotinia with dry beans and converts pounds to bushels through the catalog test weight; and the Apiary desk has a Pollination tab. But the guide never shows ¢/lb (the produce-only specialty card returns null for an oilseed), hive cost and expected pounds are never priced together, and the pollination chip's authority is still `settled` with no estimate band. Nothing moved materially since the previous report; the only new finding is that the seed-set boost has no stated test-weight basis on the lot card even though the engine converts pounds at a published profile midpoint.

## What the prompt asks for

- Teach that sunflowers are sold in pounds, not bushels, and keep the unit honest from yield estimate to settlement.
- Make pollination a real, visible decision: hives cost money and change seed set.
- Show the two-year rotation and the shared Sclerotinia risk with dry beans.
- Make oilseed storage feel different: damp sunflower self-heats fast.
- Cover the full loop from planting through a specialty oil contract.
- Guided Farm: a frost-free-field plan suggestion, a flowering pollination card, a Harvest banner and the oil contract at the Market desk.
- Manual: crop guide, hive arrangement action, Field drawer and plant/arrange-hive/scout/spray/harvest/store/sell.
- An AI cockpit Sunflower job card with pollination status, pounds-based yield and hive/harvest decisions.
- A hive receipt and a deal line that price hive count against expected extra pounds at the current ¢/lb, with the boost marked as an estimate until the season review settles it.
- A bounded hive stepper and a dryer temperature slider with a safe band, a hard ceiling and a default.
- Accessibility: pound and cent units always spoken, text alternatives for the pollination card, bee warnings with icon+text+color, and an escapable hive stepper.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sunflower guide with pound-based unit card, pollination and rotation notes | partial | partial | no | `CropCard` shows name, category, seed rate, maturity and stand life (`crop-desk.tsx:387-452`); the produce specialty card returns null for oilseed handling (`crop-desk.tsx:286-385`, null at `:299`); the crop projection carries no base price or unit (`observation.ts:5877-5904`) |
| Hive arrangement with cost and expected seed-set boost | partial | partial | no | The Apiary desk has a Pollination tab (`apiary-desk.tsx:660-733`) and contract offers exist (`registry-apiary-contracts.ts:39`, `:172-175`); the field carries only a pollination chip (`crop-plan.ts:286-309`); `manage_bees` is a catalog action (`action-catalog.ts:1098-1103`) whose form curates only action and colony (`action-fields.ts:876-882`) |
| Boost shown as an estimate, settled in review | partial | partial | no | The chip prints a factor and labels its authority `settled` (`crop-plan.ts:292-303`); no range, no cost, and the season review has no pollination row (`season-recap.ts:455-468`, `:562-567`) |
| Bee-hazard spray warning | partial | partial | no | `bloomSprayHiveRisk` is modeled (`bees.ts:657-667`) from a completed bloom spray (`observability.ts:789-802`) and appears as a chip once the risk exists (`crop-plan.ts:288-308`) and in the pest desk (`pest-desk.tsx:1591-1595`); the spray form is generic, so nothing warns before confirmation |
| Pounds, not bushels, from estimate to settlement | partial | partial | no | Price board carries the market unit (`market-desk.tsx:632-664`); lot and channel rows carry units (`grain-sale-wizard.tsx:188-213`); the engine converts oilseed lb to bu with the catalog test weight (`crop-quality.ts:2603-2625`) and the spot sale handles it (`markets-tool-sell-spot.ts:489-505`, `:577-590`); the guide teaches none of this |
| Two-year rotation and shared Sclerotinia with dry beans | partial | partial | no | Rotation verdict and reasons (`crop-desk.tsx:1885-1911`, `:1985-2024`); the harvest settles Sclerotinia for sunflower and dry bean (`crop-completion-harvest.ts:290-345`, applied `:1214-1223`); the reference tool's shared-pathogen note exists only on dry bean (`observability.ts:1859`) |
| Damp oilseed self-heating | partial | partial | no | The heating gate is modeled with an oilseed branch (`drying.ts`); storage badges and hints show heating risk and "Oilseed lot: the engine applies its stricter heating gate" (`storage-desk.tsx:296-314`); the bin strip shows a heating badge (`crop-desk.tsx:2220-2225`) |
| Dryer temperature safe band and ceiling | partial | partial | no | A dry action exists (`action-catalog.ts:834-840`); the storage form exposes structure, lot, action and a target-moisture field (`action-fields.ts:751-764`); the engine publishes `maxDryingAirTempC` in result details (`storage.ts:1466-1467`, `:2304-2306`); a slider renders only when the schema declares min/max (`action-inputs.tsx:785-798`), and no safe band is stated before commit |
| Specialty oil contract with gates and premium | partial | partial | no | Contract book and buyer board (`market-desk.tsx:1174`, `:1288-1303`); the sale gate names contract requirements (`sale-estimate.ts`); no sunflower-specific quality-gate card |
| Harvest pounds and moisture | partial | partial | no | Handling bands 8-10% safe, 15% severe (`grain-handling.json:233-243`) are read by the readiness card (`crop-plan.ts:780-936`); pounds come from the oilseed conversion (`crop-completion-harvest.ts:682-688`, `:1680-1682`) |
| Season review: did the boost pay for itself? | no | no | no | The recap reports input evidence and explicitly not variety performance (`season-recap.ts:455-468`, `:562-567`) |
| AI job card with hive and harvest decisions | no | no | partial | The cockpit is a generic season launcher plus log/timeline (`AIScreen.tsx:331-388`, `live-output.tsx:71-170`) |
| Accessible hive stepper and pound units | partial | partial | no | Number control supports min/max/step and a slider (`action-inputs.tsx:676-682`, `:731-780`); no hive-specific stepper or live region exists |

Legend: yes = the surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists; every evidence cell names the component, module or tool.

## Gaps

- The unit story is missing from the guide: no sunflower surface in the Crop desk shows ¢/lb or lb/ac; the only pound price is a row on the Market desk price board (`market-desk.tsx:632-664`), and the crop projection has no base price (`observation.ts:5877-5904`).
- Hive cost and expected pounds are never shown together: pollination contracts live in the Apiary desk (`apiary-desk.tsx:660-733`) while the sunflower field shows only a factor chip (`crop-plan.ts:286-309`), so the trade the prompt calls central cannot be seen. The per-hive fee is computed server-side (`registry-apiary-contracts.ts:172-175`) and never rendered.
- The boost is presented as settled: the chip's authority is `settled` (`crop-plan.ts:303`) with no range and no "estimated" word, even though the season review is where it should become a real number.
- Shared Sclerotinia is invisible from the sunflower side: the engine settles it for both crops (`crop-completion-harvest.ts:1214-1223`), but the reference note is dry-bean-only (`observability.ts:1859`) and the field panel shows a generic rotation reason (`crop-desk.tsx:1985-2024`).
- The bee hazard is post-hoc: it appears as a chip after a completed bloom spray (`crop-plan.ts:288-308`, `observability.ts:789-802`), not as a warning before confirmation.
- The dryer's safe band and hard ceiling are only in the result details (`storage.ts:1466-1467`, `:2304-2306`); the form has no labeled band, ceiling or default before the player commits (`action-fields.ts:751-764`).
- Sunflowers have no variety rows in `varieties.json`, so the varieties table is empty for them and there is no seed comparison (`varieties.json:115-127` lists only ornamental cut-stem rows).
- Damp-oilseed danger is scattered across a storage hint and a bin strip (`storage-desk.tsx:296-314`, `crop-desk.tsx:2220-2225`) instead of one bin card that leads with self-heating.
- The season review cannot say whether hives paid for themselves (`season-recap.ts:455-468`, `:562-567`).
- (new) The pound-to-bushel basis is unnamed on the lot: the engine converts at the handling-profile midpoint (`crop-quality.ts:2603-2625`, profile 28-32 lb/bu at `grain-handling.json:243`), but the lot card and sale wizard show pounds and a per-unit quote without saying which test weight underlies the conversion.

## Proposed UX

- **Guide unit card.** "Yield is measured in lb/ac; price in ¢/lb." A worked example with units - `2,200 lb/ac x 25¢/lb = $550/ac gross (estimate)` - and a note that an approximate bushel figure is a settings-only display, never the settlement unit (`sunflower.json:59-68` carries the ceiling and base price).
- **Pollination card at flowering.** On the Field card: hives needed per acre (0.5 for sunflower, `bees.ts:621`), provider picker with names and availability reasons, a hive-count stepper, cost per hive x count, expected extra pounds as a range, and that range valued at the current ¢/lb - all on one line, with the boost marked "estimated until harvest". Buttons: "Book hives" and "Not this year".
- **Hive receipt.** Hives booked, provider, placement, cost, expected seed-set boost, and "Hire hives elsewhere" beside "Done". The booking result already carries `requiredHives` and `coverageShortfall` (`registry-apiary-contracts.ts:496-502`); repeat them.
- **Bloom-spray warning.** A pre-confirmation bee-hazard note on any insecticide at bloom when hives are present, with the pollination-loss explanation available afterwards.
- **Rotation card.** Sunflower after sunflower or after dry beans shows shared Sclerotinia pressure with the cause and a suggested break crop, using the same wording as the field rotation chip.
- **Bin card.** Oilseed self-heating warning first, then moisture, temperature, days held and aeration status; a dryer temperature slider with a safe band, a hard ceiling and a default below it, updating drying time, fuel cost and heating risk live (`storage.ts:1466-1467`).
- **Lot card.** Pounds, the named test-weight basis, moisture, grade and a "price is per pound" line, with a bushel equivalent only behind the settings toggle.
- **Market desk.** The oil contract card lists its quality gates and premium, beside the spot channel and the feed fallback with the reason for each.
- **Season review.** A hive card: hive cost, extra pounds settled, value at the settled price, and one line saying whether it paid for itself.
- **AI cockpit card.** Read-only: pollination status, pounds-based yield, and each hive/harvest call with a tool name and one-sentence reason.

## Data and server needs

- Project hive requirement and sensitivity per crop onto the field, and hive provider offers with availability reasons, instead of only inside the Apiary desk (`bees.ts:617-649`, `registry-apiary-contracts.ts:172-207`).
- Publish the expected pollination boost as a range with its basis, and keep the settled factor a separate field so the chip cannot imply certainty (`crop-plan.ts:303`).
- Publish the shared-pathogen note for both members of a pair, not only dry bean (`observability.ts:1859`).
- Publish the max drying air temperature and safe band as action-input metadata before commit (`storage.ts:1466-1467`).
- Add sunflower's reference price and unit to the crop projection, which currently carries none (`observation.ts:5877-5904`; the catalog has `sunflower.json:64-68`).
- Carry hive booking details (fee, required hives, coverage shortfall) into the turn receipt and the field's pollination record (`registry-apiary-contracts.ts:468`, `:496-502`).
- Name the test-weight basis used for pound-to-bushel conversion on the lot (`crop-quality.ts:2603-2625`).

## Accessibility

- The hive stepper is keyboard operable with arrow keys, cost and boost are a live region, and Escape returns focus to the Pollination card without booking.
- Every price keeps `¢/lb` next to it at 360 px instead of wrapping it away, and the card stacks with no horizontal overflow.
- The pollination card has a text alternative, and bee warnings pair icon, text and color.
- Tables sort by net dollars and announce units.

## Player mental model and learnability

- **Prerequisites:** the student has grown an oilseed or a pollinated crop and knows a lot is sold by grade and moisture.
- **Likely misconception:** sunflowers sell like grain by the bushel. The lot card and market desk keep "pounds x ¢/lb" visible from estimate to settlement.
- **First success:** rent one hive at flowering, see the expected boost priced against the hive cost, then sell a lot by the pound.
- **Teaching order:** pounds not bushels, pollination and hives, the two-year break and shared Sclerotinia with dry beans, drying and storage, the oil contract.
- **Safe practice:** the hive preview shows cost and expected pounds before commitment, and the season review checks whether the boost paid.

## Usability risks

- **Spraying during bloom beside hives** - prevention: the bee warning appears before confirmation; recovery: a pollination-impact journal line explains the loss.
- **Storing damp sunflower like grain** - prevention: the bin card leads with the oilseed self-heating warning; recovery: it recommends drying, aeration or immediate sale with discounts.
- **Assuming the oil premium is banked** - prevention: the contract card lists its quality gates; recovery: a rejection shows the reason and the spot fallback together.
- **Reading a bushel number that is not there** - prevention: every quantity is in pounds, with the bushel equivalent settings-only; recovery: the lot card repeats "price is per pound".
- **A hive provider shown as available but disabled at booking** - prevention: unavailable providers stay in the picker grouped with the reason and the default skips them; recovery: the card offers the next provider or a later date.
- **The boost read as guaranteed pounds** - prevention: it is labeled an estimate with its range; recovery: the review says plainly whether it paid.
- **A pound price silently converted at an unnamed test weight** - prevention: the lot card names the 28-32 lb/bu basis; recovery: the settlement ticket repeats the basis with the pounds and the per-pound quote (`crop-quality.ts:2603-2625`).

## Emotional experience and pacing

- **Before:** the visual pleasure of a flowering field.
- **During:** busy, hands-on decisions - hives, bloom spray timing, harvest settings.
- **After:** satisfaction at a heavy lot, or a sharp lesson about a damp bin.
- **Peak and ending:** the pollination card at full bloom is the peak; the oil-contract settlement is the ending. Remove the feeling that hives are a decorative purchase.

## Juice and feedback moments

- **Hives arrive** (level 2): bees drift across the head sprites and the expected seed-set number rises to its band; reduced motion: a hive icon and the number; sound: opt-in soft buzz.
- **Harvest pounds count** (level 3, milestone): the lot counter rolls up in pounds and the moisture settles on the exact values; reduced motion: final values highlighted; sound: opt-in rustle.
- **Bin self-heating** (level 2): the temperature line climbs in amber; reduced motion: static number; sound: none.

## Open questions

- Is "¢/lb" legible to a student who has only sold in bushels, or does it need a worked example?
- How strong should the pollination boost feel before hives become a no-brainer purchase?
- Does the shared Sclerotinia risk with dry beans actually change a plan decision, or is it trivia?

## Acceptance criteria

Status: none met in full; pounds settlement, the oilseed heating gate and the Apiary pollination tab are partial.

- [ ] A student can explain why sunflowers are priced by weight and not by bushel.
- [ ] Hive cost and pollination boost appear together before commitment and in the season review.
- [ ] A bloom-time spray beside hives produces a clear warning and a consequence.
- [ ] The shared Sclerotinia risk with dry beans appears in the rotation decision.
- [ ] A damp sunflower lot visibly self-heats and loses value.
- [ ] Specialty oil settlement pays the premium only when its quality gates are met.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or provider id appears on a player surface; hive providers are chosen by name.
- [ ] Hive count is bounded and defaulted, and every price carries its unit in pounds and ¢/lb from preview to settlement.
- [ ] Hive cost and the estimated boost are shown together before commitment, with the boost marked as an estimate.
- [ ] Hive booking ends in a receipt, and a missing moisture or test-weight value reads "not published", never zero.
- [ ] The pollination and lot cards are keyboard complete and overflow-free at 360 px.
- [ ] A test names the behavior: the hive preview prices the expected boost against the hive cost and the receipt repeats both.

## Core dependencies (out of scope)

- The pollination boost model and hive-density response.
- The pound-based oilseed profile and self-heating storage model.
- The shared pathogen pressure between sunflower and dry bean.
- Specialty oil contract terms and market pricing.
