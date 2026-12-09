# Beekeeper pollination contract - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-16-beekeeper-pollination-contract.md` against the current FarmBench dashboard.

## Verdict

Partially supported. The apiary engine already lists offers, accepts contracts and inspects them through `manage_bees`, but the dashboard has no pollination panel, bloom timeline, hive stepper or spray bee-hazard warning, so the contract is only reachable as another generic tool form.

## What the prompt asks for

- Rent living colonies from a neighbour apiary for a bloom window and see pollination improve.
- Make the deal legible: per-hive fee, living-colony capacity, hive count for the crop, one contract per field per year.
- Be honest about timing: a contract accepted outside the bloom may pay but not pollinate; a bloom-confidence label says which case applies.
- Teach the trade-off: rented colonies stop contributing on-farm.
- Protect the bees: warn before spraying a blooming field near rented hives.
- Settle the fee once and show it in cash and NAV.
- Provide an apiary card, offers board, bloom timeline, hive stepper, accept preview, contract inspector and settlement card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See bloom status and pollination need | no | no | no | Field tiles show crop/stage/acres only; no bloom window or confidence |
| Browse pollination offers | no | partial | partial | `manage_bees` actions `offers`/`inspect_contracts` are generic tools; Guided only via "More tools" |
| Estimate and choose hive count | no | no | no | No stepper or recommended hives per acre |
| Accept a contract | partial | partial | partial | `manage_bees` action `accept_contract` through `ActionDialog` or `schema-form.tsx` |
| One-contract-per-field check | partial | partial | no | Enforced by the engine; error shown as a code |
| Bloom-confidence label | no | no | no | Not projected to the UI |
| On-farm contribution trade-off | no | partial | no | Apiary holdings may appear in `HoldingsCard` (Manual) as inventory; no before/after |
| Spray bee-hazard warning | no | no | no | `spray_field` form has no hazard warning |
| Settlement and NAV line | no | no | no | Journal is code-level; ledger not projected |

## Gaps

- `Guided Farm`: no pollination panel, no apiary marker on `farm-board.tsx` and no field-card bloom timeline. `manage_bees` is a specialist action labelled "Manage bees".
- `ActionDialog`: the action field is free text (`offers`, `accept_contract`, `inspect_contracts`); no offer cards, no capacity display and no per-hive total preview.
- No hive-count stepper with capacity and recommended count, and no coverage bar.
- `spray_field`: no bee-hazard warning before confirmation, despite the engine's pollination consequences.
- `InboxCard`: offer/contract data is raw text; no contract inspector with placement status and settlement risk.
- `AIScreen`: no bloom-confidence decision line; transcript lists tool names.

## Proposed UX

Add a **Pollination** panel under the field card and an apiary card in Records.

- **Willow Creek Apiary card:** name, "Beekeeper", 0.6 km west, relationship meter, living colonies, and the note that the apiary is a neighbour, not a hireable specialist - the contract is the service.
- **Offers board:** offer cards with bloom window, days remaining, hives available (of max 30), fee per hive and an "Offer expires" chip.
- **Bloom timeline:** a strip on the field card showing green-up, bloom start/end and the contract window, with a confidence label (Crop in bloom / Projected bloom / Calendar estimate / Nectar-season estimate).
- **Hive-count stepper:** +/- bounded by capacity, recommended count for crop and acres, and a coverage bar ("0.5 hives/acre recommended for canola").
- **Accept preview:** per-hive fee x hives, colonies to be placed, on-farm contribution before/after, one-contract-per-field check and the confidence label.
- **Contract inspector:** contract id, field, colonies assigned, placement status, bloom window, fee and the recorded settlement-risk label.
- **Settlement card:** fee posted, bloom confidence earned, pollination effect and a NAV line.
- **Spray warning:** before spraying a blooming field with hives nearby, show the expected yield factor and a `spray at dusk / cancel` choice.

Primary flow: notice bloom -> check field and own colonies -> browse offers -> estimate hives -> accept preview -> contract -> settlement -> protect from sprays.

## Data and server needs

- Add a `pollination` projection to `TurnContext`: per-field bloom window and confidence, recommended hives, offers (start/end day, hives available, fee per hive), active contracts (colonies, placement, fee, status) and on-farm colony contribution.
- Add apiary holdings and neighbour standing (apiary is a counterparty; standing currently skipped by `records.ts`).
- Add a bee-hazard flag to the spray context or a `sprayWarning` field on the spray preview.
- Add `PollinationView` and `ContractView` to `protocol.ts`; persist settlement so the confidence label is recorded, not recomputed.
- Surface `manage_bees` actions as separate typed verbs rather than one free-text action field.

## Accessibility

- Bloom windows use labels and dates, not colour bands alone; the confidence label is text.
- The hive stepper is a proper spin button with min/max and an announced recommended value.
- Money per hive and total in dollars; acres and hives are integers.
- The bee-hazard warning is announced and included in the confirm summary.
- Reduced motion replaces flying-bee animation with a static icon and a count.
- Contract cards expose all numbers as text for screen readers.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can rent hives for a blooming field and see colonies placed without reading an offer id format.
- [ ] The per-hive fee, hive count and total are shown before accepting.
- [ ] Capacity reflects living colonies and cannot be exceeded.
- [ ] One contract per field per year is enforced with a helpful message.
- [ ] The bloom-confidence label is visible before acceptance and recorded at settlement.
- [ ] On-farm hive contribution visibly drops while colonies are rented.
- [ ] Spraying a blooming field with hives nearby warns before confirmation.

## Core dependencies (out of scope)

- Pollination yield math, colony health, apiary seams and bloom estimation from GDD are engine-owned; the UX makes their state legible.
- The live per-hive fee calibration and hive asset value come from calibrated livestock data; the UI must not hardcode a different price.
- Whether standing with the apiary should change contract terms is a core rule; the UX only reports the relationship honestly.
