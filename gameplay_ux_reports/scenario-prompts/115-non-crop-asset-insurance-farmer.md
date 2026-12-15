# Non-crop asset insurance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/115-non-crop-asset-insurance-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a Policies table and a guided claim wizard live on the Finance desk, and the engine already owns non-crop enrollment, renewal, coinsurance and notice-window pricing, but there is no Asset insurance screen, no asset list, no coinsurance or inspection state, no notice-deadline card, and the guided claim is crop-shaped (cause buttons plus acres) rather than asset-shaped.

## What the prompt asks for

- An Insurance card on the Finance desk and an Asset insurance screen with Policy, Assets, Claim and History tabs.
- A policy card with coverage limit, premium, deductible, coinsurance requirement, inspection chip and due day, none editable by hand.
- An asset list of buildings and machinery with value, covered status and the policy limit each draws on.
- A loss card naming the peril, damaged asset, damage amount, estimated payout after deductible and coinsurance, and the notice deadline from the recorded loss date.
- One honest claim with an itemized receipt: loss value, deductible, coinsurance share, indemnity and net, each with its source.
- Hard rules made legible: a lapsed year pays nothing, late notice is denied with both dates, and a second claim on the same loss is refused with a link to the settled receipt.
- A worked example at purchase ("if a $40,000 shed is lost, you pay the $4,000 deductible and 20% of the rest").
- Warnings for premium due, inspection outstanding, notice deadline, underinsurance and lapse - never discovered first in a denial.
- History by year separating premiums, indemnities and uncovered losses.
- Guided Farm surfaces plus inbox notices and suggestion cards; Manual policy and asset pickers; an AI-cockpit policy view of state, computation and rejected codes.
- A full keyboard path, icon-plus-word status, tabular money, a text receipt, reduced motion on count-ups, and 8th-grade copy with premium, deductible, coinsurance and indemnity explained on first use.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Insurance header with status, due day, covered value, deductible, open claim | no | partial | no | No header; the Policies table has coverage, premium, deductible, expiry and claim columns (`finance-desk.tsx:1881`), with no due day or open-loss line |
| Policy card with coinsurance and inspection chip | no | partial | no | `policyRows` reads coverage/premium/deductible/expiry/claim only (`finance-plan.ts:480`); the drawer (`:530`) adds APH, indemnity and appeal days but no coinsurance or inspection |
| Asset list with value, covered status, limit | no | no | no | No surface joins structures or machines to a policy |
| Loss card with peril, asset, damage, estimate, deadline | partial | partial | no | The wizard offers eight cause buttons and an acres field plus note (`insurance-claim-wizard.tsx:155`); no asset, damage amount or recorded-loss deadline |
| Claim preview itemizing deductible, coinsurance, net | partial | partial | no | Preview shows policy lines and an indemnity marked estimate (`insurance-plan.ts:208`), with no deductible arithmetic or coinsurance line |
| Claim receipt after settlement | no | partial | no | No insurance receipt is rendered; `coverage-receipt.tsx` is sprayer pass coverage, not an indemnity |
| Notice deadline from the recorded loss date | no | partial | no | The engine derives and checks notice (`non-crop-insurance.ts:100`, `:703`); the form still accepts `lossDay` and `reportedDay` (`action-fields.ts:925`) and the plan only warns on a policy deadline field within 14 days (`insurance-plan.ts:187`) |
| Warnings: lapse, underinsurance, evidence, deadline | partial | partial | no | `insurancePlan` warns on bad status, near/past deadline, claimed acres over insured acres and missing evidence (`insurance-plan.ts:182`) |
| Non-crop enroll and renew | no | yes | no | Engine tools exist (`insurance.ts:1270`, `:1405`) but only the claim is in the catalog (`action-catalog.ts:1341`); no non-crop slice in `TurnContext` |
| Non-crop claim | partial | yes | partial | `noncrop-claim` action (`action-catalog.ts:1341`) with raw policyId/eventId/loss fields (`action-fields.ts:925`); the engine prices it (`insurance.ts:1446`) |
| History separating premiums, indemnities, uncovered losses | no | no | no | No year-by-year insurance history exists |
| Empty state | partial | n/a | n/a | "No insurance policy is on file" (`insurance-claim-wizard.tsx:122`); "No policy records reported" (`finance-desk.tsx:1883`) |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- There is no Insurance card, no Asset insurance screen and no Policy/Assets/Claim/History tabs; the entry points are a "Guided claim" button (`finance-desk.tsx:1015`) and the generic Policies table (`:1881`).
- The guided claim is crop-shaped: hail/frost/drought buttons and an acres input (`insurance-claim-wizard.tsx:155`, `:168`) against a prompt about buildings and machinery.
- Coinsurance is nowhere in the UI: it exists in `non-crop-insurance.ts:35` and is summarized at `:907`, but it is absent from `policyRows`, `policyDetail`, the preview, the receipt and the glossary.
- The notice deadline is not shown on a loss card, and the form still lets the caller type `lossDay`/`reportedDay` even though the engine derives the loss from records (`non-crop-insurance.ts:703`, `action-fields.ts:925`).
- Non-crop policy state is not projected: `get_non_crop_insurance`, `enroll_non_crop_policy` and `renew_non_crop_policy` are tools with no `TurnContext` slice and no guided action (`insurance.ts:1113`, `:1270`, `:1405`).
- There is no asset-to-policy join, no underinsurance preview beyond claimed acres versus insured acres, no inspection state and no lapse countdown (`insurance-plan.ts:196`).
- The premium due day is absent; only an expiry day is shown (`finance-plan.ts:480`).
- There is no claim receipt, no "will settle tonight" state and no second-claim refusal card linking to the settled receipt.
- No damage-event inbox card or suggestion card exists for an uninsured or underinsured asset.
- The indemnity line says "estimate at adjuster review" (`insurance-plan.ts:209`) but never shows the deductible-plus-coinsurance arithmetic behind it.

## Proposed UX

- Add an **Insurance card** to the Finance header: policy status word plus icon, premium due in days, covered value, deductible and an open-loss chip. It is the only always-visible summary.
- Open an **Asset insurance** dialog with four tabs - Policy, Assets, Claim, History - one at a time, each with a text summary above its table.
- **Policy tab:** a policy seal, a sourced terms table (coverage, premium, deductible, coinsurance %, inspection, due day), a due-day countdown, a lapse warning and two verbs: Renew and Adjust coverage (preview only where the catalog offers options).
- **Assets tab:** one row per building or machine with icon, value, covered yes/no, the limit it draws on, and an "underinsured by $X" marker when value exceeds remaining limit; retiring an asset previews its effect on insured value.
- **Claim tab:** a loss card per recorded loss (peril, asset, damage amount, estimated payout, notice deadline from the recorded loss date) and one claim verb. The preview itemizes loss, deductible, coinsurance share, indemnity and net in that order; the receipt repeats the order after Night settlement.
- **History tab:** a year column with premium paid, indemnity received and uncovered loss, plus a plain sentence comparing two years.
- Denials are cards, not dead ends: lapse → Renew; late notice → both dates plus the policy rule; already claimed → Open receipt; uninsured asset → Add coverage or accept the loss.
- Purchase shows a **worked example** with the player's real numbers before confirm and states that the premium is certain while the payout is not.
- Empty state: "No policy yet. Insure the buildings and machinery you could not afford to replace." with a link to the policy catalog.
- Progressive disclosure: header always; tabs in the dialog; raw policy fields and tool forms stay in Manual.

## Data and server needs

- Add an `insurance` slice to `DeskViews` in `protocol.ts`, projected from the persisted non-crop policies: policyId, status, sumInsuredCents, premiumCents, deductibleCents, coinsurancePct, renewalDay, inspection state and lapsed year.
- Project the recorded loss and notice clock (lossDay, noticeDays, noticeDeadlineDay, noticeMet) from `resolveNonCropLoss` rather than letting the client infer a deadline (`non-crop-insurance.ts:703`).
- Project the settled receipt lines (loss, deductible, coinsurance share, indemnity, net) from the claim result so preview and receipt share one source.
- Expose `get_non_crop_insurance`, `enroll_non_crop_policy` and `renew_non_crop_policy` as catalog actions, or state on the card that they are Manual-only (`insurance.ts:1113`, `:1270`, `:1405`).
- Join insured assets from structure and machinery records to the policy limit in the server projection; the client must not guess coverage.
- Add a `policy` entity reference to `InboxEntryView` so a denial links back to the policy and receipt.
- Keep `redactSeeds` in force: policy terms and loss amounts are player-facing and survive redaction; peril draws stay sealed.

## Accessibility

- Keyboard path: Finance desk → Insurance card → tab → row → dialog → confirm, with focus trapped and restored; the dialog shell already does this (`action-dialog.tsx:217`).
- Status is icon plus word for active, pending inspection, lapsed, denied and settled; no colour-only state.
- Money is tabular with a currency symbol; percentages carry `%`; acres and units are labelled.
- The payout preview and the receipt use the same line order and labels so they can be compared line by line; the receipt is available as plain text as well as a table.
- Reduced motion removes the indemnity count-up; the final value is always shown.
- Copy is 8th-grade; premium, deductible, coinsurance, underinsurance and indemnity get glossary entries on first use.

## Player mental model and learnability

- **Prerequisites:** insurance trades a certain premium for an uncertain payout; a deductible is the first loss you carry; underinsuring reduces the payout; a policy can lapse.
- **Likely misconception:** "Insured means fully covered." The loss preview must show the gap between damage and indemnity, with deductible and coinsurance as separate lines.
- **First success:** buying the first policy and seeing covered value, deductible and due day appear on the header.
- **Teaching order:** policy, inspection, a damage event, one claim, then the denial paths (late notice and lapse).
- **Safe practice:** practice mode; a claim is previewed before it is submitted; a purchase shows the worked example before confirm.

## Usability risks

- **The payout is assumed to equal the loss** - prevention: deductible and coinsurance appear as separate debits in the preview; recovery: the receipt repeats them beside the settled indemnity.
- **A lapse is discovered only at claim time** - prevention: a due-day countdown and an inbox notice before it happens; recovery: renew from the denial card.
- **Trust risk: a typed date is used as the notice deadline** - prevention: the deadline is always shown from the recorded loss date and the form never asks for one; recovery: the denial cites both dates and the policy rule.

## Emotional experience and pacing

- **Before:** prudence - the quiet satisfaction of having thought ahead.
- **During:** sober arithmetic made calm by clear lines, with the loss card keeping damage and deadline in one place.
- **After:** relief when the indemnity posts; resolve when the gap is real and understood.
- **Peak and ending:** the claim receipt is the peak; the multi-year history is the ending. Remove surprise - no exclusion or lapse should be discovered for the first time in a denial.

## Juice and feedback moments

- **Policy issued** (level 2): the policy seal stamps once and the due-day chip appears; reduced motion: static seal; sound: one paper sound, opt-in.
- **Claim settles** (level 3, milestone): the receipt lines settle in order and the indemnity counts to its final value; reduced motion: final numbers; sound: a low settle tone, opt-in.
- **Lapse warning** (level 1): an amber badge with days remaining; reduced motion: static badge; sound: one low note, opt-in.
- **Asset damage event** (level 2): a calm amber card naming the asset and peril; reduced motion: static card; sound: none.
- The claim preview and purchase confirm stay at level 1: no animation on a number the player is deciding against.

## Open questions

- Should underinsurance be taught with a payout-curve slider or with one worked example at purchase?
- Is the loss preview or the claim receipt the better place to teach coinsurance?
- How much policy fine print can be visible at purchase before it becomes noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A policy shows coverage, premium, deductible, coinsurance, due day and inspection status.
- [ ] The loss preview itemizes deductible, coinsurance and net payout before a claim is filed.
- [ ] The notice deadline is shown from the recorded loss date, and a late claim is denied with both dates.
- [ ] A lapsed year denies the claim and explains how to renew.
- [ ] A second claim on the same loss is refused and links to the settled receipt.
- [ ] The indemnity appears exactly once in cash and NAV, with a receipt.
- [ ] The history separates premiums, indemnities and uncovered losses.
- [ ] No raw tool name, JSON or policy/asset id appears on a player surface; pickers show human names with values.
- [ ] Coverage limit and deductible are bounded, unit-labelled ($) and defaulted from the current policy; the evidence date is a date picker defaulted to the recorded loss date.
- [ ] The loss preview and the receipt share one line order, and every payout figure is labelled estimate until Night settlement posts.
- [ ] The claim dialog ends in an in-dialog receipt, and the Asset insurance screen is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: deductible-plus-coinsurance itemisation in preview and receipt, and the late-claim denial citing both dates.

## Core dependencies (out of scope)

- Premium, deductible, coinsurance and payout math are engine authority; the UI never recomputes a rate.
- Peril damage to assets and the Night settlement of an indemnity are engine events.
- The policy catalog and asset values are catalog truth.
- Inspection gating is engine-owned; where no inspection action is exposed, the policy card must show a pending state rather than imply coverage.
- Whether a non-crop policy is visible as an entity record at all depends on the server projection, not on this report.
