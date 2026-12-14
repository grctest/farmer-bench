# Beekeeper pollination contract - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-16-beekeeper-pollination-contract.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine generates bloom-timed offers, reserves living colonies, seams rented hives onto a field and settles the fee once, and the Neighbours desk previews contracts, but there is no pollination panel, bloom timeline, hive stepper, accept preview, contract inspector, settlement card or spray bee-hazard gate, and no apiary verb in the guided catalog.

## What the prompt asks for

- Rent living colonies from the Willow Creek Apiary for a bloom window and see pollination improve on the contracted field.
- Make the deal legible before commitment: per-hive fee, living-colony capacity, recommended hive count for the crop and acres, and the one-contract-per-field-per-year rule.
- Be honest about timing: a late accept may pay but not pollinate; the bloom-confidence label ("Crop in bloom", "Projected bloom", "Calendar estimate", "Nectar-season estimate") is always visible and recorded at settlement.
- Teach the trade-off: rented colonies stop contributing to the farm's own honey/pollination pool while the contract runs, and the Holdings apiary card must say why.
- Protect the bees: warn before spraying a blooming field when rented or on-farm hives are nearby, with the expected yield factor and a dusk-spray/cancel choice.
- Settle the fee once and show it in cash and NAV, with cancellation terms and no phantom charge after a cancel or lapse.
- Guided Farm surfaces: neighbour marker with relationship meter, pollination panel, field bloom timeline, hive stepper, contract inspector, settlement card, spray warning.
- Manual surfaces: `manage_bees` actions `offers`, `accept_contract`, `inspect_contracts`, `cancel_contract`, apiary holdings, field bloom data, ledger contract fee.
- AI cockpit: a trace of reading offers, checking bloom and living colonies, accepting one contract, verifying placement and reconciling settlement, with a decision line recording the bloom-confidence string.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or tool index; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Notice a crop nearing bloom with a pollination outlook | no | no | no | `field-desk.tsx:197-212` shows only GDD progress; no pollination or bloom string exists in `_astro` |
| Neighbour apiary identity, distance and standing | partial | no | no | `neighbours-desk.tsx:285-291` reads `desks.apiary`; counterparty list `counterparty-panel.tsx:299-371`; catalogue `neighbours.json:29-38` |
| Browse offers with window, hives and per-hive fee | no | partial | no | Offers built in `registry-apiary-contracts.ts:59-180`; only via `manage_bees action:offers` (`apiary.ts:18-25,46-53`); no apiary verb in `action-catalog.ts:40-946` |
| Bloom timeline and confidence label | no | no | no | Engine produces `settlementRisk` strings (`registry-apiary-contracts.ts:104-116`) and `bloomCalendar` (`observe-views.ts:3800-3815`); no UI |
| Hive-count stepper with capacity and recommendation | no | partial | no | `requiredHives` baked into offers (`registry-apiary-contracts.ts:96-100`); generic number input `action-dialog.tsx:501-534` |
| Accept preview: total fee, placement, on-farm drop, one-per-field | partial | partial | no | Generic dry-run preview `action-dialog.tsx:249-381`; contract checks `registry-apiary-contracts.ts:346-410`; no apiary-specific preview |
| Contract inspector (colonies, window, fee, status, risk) | no | partial | no | Contracts list id, hives, duration, pay in `neighbours-desk.tsx:644-670`; full fields only in tool output |
| Cancellation/lapse returns colonies and states the fee outcome | no | partial | no | `cancel_contract` dispatch `apiary.ts:18-25`; reconcile + refund `bees.ts:990-1060`; no guided card |
| Spray bee-hazard warning before confirming | partial | partial | no | `pest-triage-wizard.tsx:28,194-199` warns during bloom; the normal Spray action `action-catalog.ts:106-115` has no such gate |
| Settlement in cash and NAV, inspectable | no | partial | no | Once-key settlement `apiary-booking-fee.ts:70-95`; NAV panel `finance-desk.tsx:773-806`; no settlement card |
| AI decision line for the contract | no | no | partial | `AIScreen.tsx:754-835` shows raw log/timeline text only |

## Gaps

- `desks.apiary` is projected (`protocol.ts:936`; `observation.ts:628`) with bloom calendar, drift geometry and per-contract `bloomOverlapDays`, `deliveryBasis`, `settlementRisk` (`observe-views.ts:3722-3850`), but the only render is a filtered scalar strip plus a read-only contract list in the Neighbours desk (`neighbours-desk.tsx:285-291,630-676`).
- The guided catalogue has no pollination or beekeeping chore; `manage_bees` is reachable only as a specialist entry through More tools (`action-catalog.ts:1266-1296`, `apiary.ts:46-53`).
- The field card has no bloom window or pollination outlook, so the player never sees step 1 of the core loop ("Pollination: low").
- There is no hive-count stepper, recommended-count display or coverage bar; the generic numeric input cannot say "0.5 hives/acre recommended for canola".
- The accept preview never shows the total fee, the colony placement, or the on-farm contribution given up; the one-contract-per-field check is only an engine refusal.
- No contract inspector or settlement card exists; settlement lands as raw inbox/tool text with no NAV line.
- The spray warning lives inside pest triage only, not on the Spray a field action, the plan tray, or a planned spray order.
- `glossary.ts` has no bee or pollination term and `suggestions.ts:120-341` has no bloom or contract nudge.

## Proposed UX

- **Willow Creek Apiary card** (Farm Office -> Neighbours, above the apiary channel): "Willow Creek Apiary · Beekeeper · 0.6 km west", a five-pip relationship meter starting at 50, living colonies "12 of 30", and one line that the contract is the service, not a hireable specialist.
- **Pollination panel** (same tab, "Pollination" section): empty state "No blooming crop needs hives yet. A pollination-sensitive crop will appear here as it flowers." With a bloom, it lists offers as cards: crop and field, bloom window as dates, "Offer expires" chip, hives available out of 30, fee per hive in dollars, and a primary "Rent hives" action.
- **Field bloom strip** (top of the field card in Fields desk and of the pollination panel): a horizontal day strip with green-up, bloom start/end and the contract window; the confidence label sits above it as text, mapped from the recorded risk strings, with the risk factor ("0.9x settlement") shown on hover/focus.
- **Accept wizard** (three steps: Field, Hives, Review): field picker defaults to the flowering field; the hive stepper is a proper spin button capped at living unreserved colonies, with "Recommended for 40 ac canola: 20 hives" and a coverage bar; the review shows per-hive fee x hives = total, colonies to place, on-farm contribution before -> after, the one-contract-per-field check, cancellation terms and the settlement-confidence label.
- **Late-accept confirm**: when the window has started or the projection is uncertain, the review shows a warning panel "The bloom may be over; colonies may not pollinate" and requires an explicit second confirm, never a pre-checked box.
- **Contract inspector** (contract card in the panel and in Records): id, field, colonies assigned, placement status per colony, bloom window, fee, deposit posted, settlement-risk label actually recorded, and "Cancel contract" with a confirmation that states the refund/lapse outcome.
- **Settlement card** (journal/inbox): one fee line, the earned confidence string, the pollination result and a NAV line; it stays inspectable after the year rolls.
- **Spray bee-hazard warning** (Spray form, before confirmation): "Hives nearby: 14 colonies within 0.6 km. Spraying in bloom can kill foragers and damage the apiary relationship. Expected yield factor 0.85." with "Spray at dusk" and "Cancel" choices; the same warning appears in a plan preview if a spray is queued.
- Primary flow: field card shows bloom -> open pollination panel -> pick offer -> stepper -> review -> accept -> placement progress -> inspect contract -> settlement.
- Progressive disclosure: the panel shows one sentence and one primary action per offer; hive math, drift geometry and settlement basis live in the inspector drawer, not on the board.

## Data and server needs

- Type and render `desks.apiary` (`protocol.ts:936`, `observation.ts:628`) instead of treating it as `unknown`; the frontend `DeskViews` already carries the key by protocol re-export.
- Surface offer fields `offerId`, `yearIndex`, `startDay`, `endDay`, `feeCentsPerHive`, `maxHives`, `fieldId`, `cropId`, `acres`, `requiredHives`, `observationOnly`, `settlementRisk` from `registry-apiary-contracts.ts:59-180` as a typed view-model.
- Per-colony contract facts are already projected: `bloomOverlapDays`, `deliveryBasis`, `settlementRisk` (`observe-views.ts:3836-3850`); expose reserved/available colony counts rather than only the per-colony list.
- Add a field bloom projection that reuses `gddAccrued`/`gddTarget` (`field-desk.tsx:197-212`) plus `pollinationSensitivity(cropId)` (`registry-apiary-contracts.ts:77`) and the crop's bloom window, labelled estimate vs settled.
- Settlement cents already post through the ledger once-key (`apiary-booking-fee.ts:25-95`); emit an inbox entry with `feeCents`, `settlementCents`, `settlementKind` and `pollinationDelivered`.
- Spray hazard is already computed (`apiary-quality.ts:1009-1030`; `bees.ts:1246-1254`); project a pre-spray warning block (hives, distance, yield factor) into the spray preview.
- Standing and distance exist in the neighbour catalogue (`neighbours.json:29-38`); read them through the counterparty row rather than a new route.

## Accessibility

- Keyboard path: Neighbours tab -> Pollination panel -> offer card -> stepper -> review -> accept; the wizard traps focus and returns it to the offer card.
- Bloom windows use text dates and the confidence label, never a colour band alone; the label is the recorded string, not an icon.
- The hive stepper is a spin button with min/max, an announced recommended value, and arrow-key increments of 1.
- Money per hive and totals are dollars; hives and acres are integers; all figures use tabular numerals.
- The bee-hazard warning is announced (`role="alert"`) and repeated in the confirm summary; it is never colour-only.
- Reduced motion replaces colony placement animation with a static hive icon and a count; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student has a blooming pollination-sensitive crop and either owns hives or sees the apiary on the map.
- **Likely misconception:** "paying for colonies guarantees pollination." The confidence label and its settlement factor must sit on the same card as the fee, and the late-accept warning must appear before the second confirm.
- **First success:** accept one contract for one field at the recommended hive count, then read the settlement card.
- **Teaching order:** bloom timing -> hive capacity and fee -> the on-farm contribution trade-off -> spray protection.
- **Safe practice:** the review step shows fee, colonies placed and on-farm contribution before anything is reserved; cancelling returns colonies with the fee outcome stated.

## Usability risks

- **Renting more hives than exist** - prevention: the stepper caps at living unreserved colonies and shows "12 available"; recovery: "There are only N colonies available. Reduce the hive count or wait for a new offer."
- **Accepting late and paying for no pollination** - prevention: the review shows the confidence label and a late-accept warning; recovery: the inspector records the confidence actually earned and the settlement card repeats it.
- **Forgetting the one-contract-per-field rule** - prevention: the review checks it before the accept button enables; recovery: the duplicate message links to the existing contract.
- **Spraying a blooming field near rented hives** - prevention: the spray form shows hive proximity and the yield factor before confirm; recovery: dusk-spray or cancel is offered and the fallout is shown honestly.

## Emotional experience and pacing

- **Before:** hope - the pumpkins are flowering and the farm's own bees are not enough.
- **During:** a careful negotiation over timing, hive count and what the farm gives up.
- **After:** satisfaction when fruit set improves at settlement, or an honest lesson when the bloom was missed.
- **Peak and ending:** colonies appearing on the field is the peak; the settlement card with the earned confidence is the ending. Remove any feeling that a paid contract is guaranteed pollination, and never let a fee post without a visible result line.

## Juice and feedback moments

- **Colonies placed** (level 2): hive icons settle onto the field strip and "Rented colonies: N" updates; reduced motion: static count; sound: soft buzz, opt-in.
- **Settlement** (level 3): the fee line posts once and the pollination result resolves with the confidence string; reduced motion: final values; sound: none.
- **Spray bee-hazard warning** (level 1): the warning slides in before confirmation with the yield factor; reduced motion: same, no slide; sound: none.
- **On-farm contribution drop** (level 1): the Holdings apiary count steps down with a why-note; reduced motion: instant value; sound: none.

## Open questions

- Do students understand that rented colonies stop working their own farm, or does the drop feel like a bug?
- Is the confidence label enough to communicate risk, or does it need a probability or dollar range beside the fee?
- Should the recommended hives per acre be adjustable, and does a coverage bar teach it better than a sentence?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can rent hives for a blooming field and see colonies placed without reading an offer ID format.
- [ ] The per-hive fee, hive count and total are shown before accepting.
- [ ] Capacity reflects living colonies and cannot be exceeded.
- [ ] One contract per field per year is enforced with a helpful message.
- [ ] The bloom-confidence label is visible before acceptance and recorded at settlement.
- [ ] On-farm hive contribution visibly drops while colonies are rented.
- [ ] Spraying a blooming field with hives nearby warns before confirmation.
- [ ] The fee posts once, is inspectable in the contract and journal, and counts in NAV.
- [ ] A cancelled contract returns colonies and leaves no phantom charge.

## Core dependencies (out of scope)

- Pollination yield math, colony health, apiary seams and bloom estimation from GDD are engine-owned; the UX only makes their state legible.
- Live per-hive fee calibration and hive asset value come from calibrated livestock data; the UI must not hardcode a different price.
- Whether apiary standing changes contract terms is a core rule; the UX reports the relationship honestly and does not invent terms.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - `desks.apiary` is projected (`protocol.ts:936`; `observation.ts:628`) with bloom calendar, drift geometry and per-contract `bloomOverlapDays`, `deliveryBasis`, `settlementRisk` (`observe-views.ts:3722-3850`), but the only render is a filtered scalar strip plus a read-only contract list in the Neighbours desk (`neighbours-desk.tsx:285-291,630-676`). - still open
  - The guided catalogue has no pollination or beekeeping chore; `manage_bees` is reachable only as a specialist entry through More tools (`action-catalog.ts:1266-1296`, `apiary.ts:46-53`). - still open
  - The field card has no bloom window or pollination outlook, so the player never sees step 1 of the core loop ("Pollination: low"). - still open
  - There is no hive-count stepper, recommended-count display or coverage bar; the generic numeric input cannot say "0.5 hives/acre recommended for canola". - still open
  - The accept preview never shows the total fee, the colony placement, or the on-farm contribution given up; the one-contract-per-field check is only an engine refusal. - still open
  - No contract inspector or settlement card exists; settlement lands as raw inbox/tool text with no NAV line. - still open
  - The spray warning lives inside pest triage only, not on the Spray a field action, the plan tray, or a planned spray order. - still open
  - `glossary.ts` has no bee or pollination term and `suggestions.ts:120-341` has no bloom or contract nudge. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
